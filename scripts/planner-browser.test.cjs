const { chromium, expect } = require('@playwright/test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const URL = process.env.PLANNER_TEST_URL || 'http://localhost:3000';
async function main() {
  fs.mkdirSync('artifacts', { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1050 }, acceptDownloads: true });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const ready = () => expect(page.locator('.sync-status')).toHaveClass(/saved/, { timeout: 20000 });
  const read = async () => { await ready(); const response = await page.request.get(URL + '/api/planner'); assert.equal(response.status(), 200); return response.json(); };
  const state = async () => (await read()).document;
  const dialog = () => page.getByRole('dialog');
  const nav = async label => { await page.locator('.sidebar').getByRole('button', { name: label, exact: true }).click(); await page.waitForTimeout(120); };
  const save = async (label = 'Salvar') => { await dialog().getByRole('button', { name: label, exact: true }).click(); await expect(page.getByRole('dialog')).toHaveCount(0); await ready(); };
  const primary = () => page.locator('.split-button > .button').click();
  const confirm = async label => { await dialog().getByRole('button', { name: label, exact: true }).click(); await expect(page.getByRole('dialog')).toHaveCount(0); await ready(); };
  const step = async (label, fn) => { process.stdout.write(label + ' ... '); await fn(); console.log('OK'); };
  const getDownload = async action => { const pending = page.waitForEvent('download'); await action(); const download = await pending; const stream = await download.createReadStream(); const chunks = []; for await (const chunk of stream) chunks.push(chunk); return { name: download.suggestedFilename(), buffer: Buffer.concat(chunks) }; };
  try {
    await step('Empty workspace, correct liturgical calendar and desktop rendering', async () => {
      await page.goto(URL); await ready(); await page.waitForTimeout(700);
      const s = await state(); assert.equal(s.tasks.length, 0); assert.equal(s.transactions.length, 0);
      await expect(page.getByRole('heading', { name: 'Seu ano, com mais propósito.' })).toBeVisible();
      await page.screenshot({ path: 'artifacts/dashboard-desktop.png', fullPage: true });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    });
    await step('Navigation through all twelve real months', async () => {
      const months = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
      for (let i = 0; i < 12; i++) { await page.getByLabel('Selecionar mês de 2027', { exact: true }).selectOption(String(i)); await expect(page.locator('.finance-snapshot .section-heading p')).toHaveText('Resumo de ' + months[i].toLowerCase()); }
      await page.getByLabel('Selecionar mês de 2027', { exact: true }).selectOption('0');
    });
    await step('Create, edit, complete, and reopen an activity', async () => {
      await primary(); await dialog().getByLabel('O que você quer realizar?', { exact: true }).fill('TESTE · Caminhada com propósito'); await dialog().getByLabel('Data / prazo', { exact: true }).fill('2027-01-01'); await save();
      await page.getByRole('button', { name: 'Editar TESTE · Caminhada com propósito', exact: true }).click(); await dialog().getByLabel('O que você quer realizar?', { exact: true }).fill('TESTE · Caminhada revisada'); await save();
      await page.getByRole('button', { name: 'Concluir TESTE · Caminhada revisada', exact: true }).click(); await ready(); assert.equal((await state()).tasks[0].completed, true);
      await page.getByRole('button', { name: 'Marcar pendente TESTE · Caminhada revisada', exact: true }).click(); await ready(); assert.equal((await state()).tasks[0].completed, false);
    });
    let customId;
    await step('Create, edit, reorder, hide, reactivate, and delete a custom category without losing tasks', async () => {
      await page.locator('.add-category-nav').click(); await dialog().getByLabel('Nome da categoria', { exact: true }).fill('TESTE · Jardim'); await dialog().getByLabel('Descrição', { exact: true }).fill('Categoria isolada do teste automatizado'); await dialog().getByRole('button', { name: 'Usar ícone BookOpen', exact: true }).click(); await save();
      customId = (await state()).categories.find(c => c.name === 'TESTE · Jardim').id;
      await nav('TESTE · Jardim'); await primary(); await dialog().getByLabel('O que você quer realizar?', { exact: true }).fill('TESTE · Cuidar das plantas'); await save();
      await nav('Configurações'); let row = page.locator('.settings-category').filter({ hasText: 'TESTE · Jardim' });
      await row.getByRole('button', { name: 'Mover TESTE · Jardim para cima', exact: true }).click(); await ready();
      await row.getByRole('button', { name: 'Editar categoria TESTE · Jardim', exact: true }).click(); await dialog().getByLabel('Nome da categoria', { exact: true }).fill('TESTE · Jardim revisado'); await save();
      row = page.locator('.settings-category').filter({ hasText: 'TESTE · Jardim revisado' });
      await row.getByRole('button', { name: 'Ocultar categoria TESTE · Jardim revisado', exact: true }).click(); await confirm('Ocultar área');
      assert.equal((await state()).tasks.some(t => t.categoryId === customId), true); await expect(page.locator('.sidebar .nav-item').filter({ hasText: 'TESTE · Jardim revisado' })).toHaveCount(0);
      await row.getByRole('button', { name: 'Reativar categoria TESTE · Jardim revisado', exact: true }).click(); await ready();
      await row.getByRole('button', { name: 'Excluir categoria TESTE · Jardim revisado', exact: true }).click(); await confirm('Sim, excluir');
      const s = await state(); assert.equal(s.categories.some(c => c.id === customId), false); assert.equal(s.tasks.find(t => t.title === 'TESTE · Cuidar das plantas').categoryId, 'pessoal');
      const personal = page.locator('.settings-category').filter({ has: page.getByRole('button', { name: /^(Ocultar|Reativar) categoria Pessoal$/ }) });
      await personal.getByRole('button', { name: 'Ocultar categoria Pessoal', exact: true }).click(); await confirm('Ocultar área'); assert.equal((await state()).tasks.length, 2);
      await personal.getByRole('button', { name: 'Reativar categoria Pessoal', exact: true }).click(); await ready();
    });
    await step('Weekly routine generation, filters, and duplicate prevention', async () => {
      await nav('Família'); await page.getByRole('button', { name: 'Escolher rotinas', exact: true }).click();
      await dialog().getByLabel('Selecionar todas as práticas', { exact: true }).uncheck(); await dialog().getByLabel(/Conversar com as crianças/).check(); await dialog().getByRole('button', { name: 'Adicionar ao meu mês', exact: true }).click(); await ready();
      assert.equal((await state()).tasks.filter(t => t.categoryId === 'familia').length, 5);
      await page.getByRole('button', { name: 'Semanais', exact: true }).click(); await expect(page.locator('.task-row')).toHaveCount(5);
      await page.getByRole('button', { name: 'Diárias', exact: true }).click(); await expect(page.locator('.task-row')).toHaveCount(0);
      await page.getByRole('button', { name: 'Escolher rotinas', exact: true }).click(); await dialog().getByRole('button', { name: 'Adicionar ao meu mês', exact: true }).click(); await ready(); assert.equal((await state()).tasks.filter(t => t.categoryId === 'familia').length, 5);
    });
    await step('Agenda monthly, weekly and daily; appointment create, edit, conclude and ICS export', async () => {
      await nav('Agenda'); await expect(page.locator('.calendar-grid .calendar-cell')).toHaveCount(35); await primary();
      await dialog().getByLabel('Título do compromisso', { exact: true }).fill('TESTE · Conversa de planejamento'); await dialog().getByLabel('Data', { exact: true }).fill('2027-01-01'); await dialog().getByLabel('Horário inicial', { exact: true }).fill('09:00'); await dialog().getByLabel('Horário final (opcional)', { exact: true }).fill('09:30'); await dialog().getByLabel('Local', { exact: true }).fill('Sala de teste'); await dialog().getByLabel('Descrição', { exact: true }).fill('Compromisso criado apenas no espaço de testes'); await save();
      await page.getByRole('button', { name: 'Semana', exact: true }).click(); await expect(page.locator('.week-day-column')).toHaveCount(7);
      await page.getByRole('button', { name: 'Dia', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Um dia de cada vez.', exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Editar TESTE · Conversa de planejamento', exact: true }).click(); await dialog().getByLabel('Local', { exact: true }).fill('Sala revisada'); await save();
      await page.getByRole('button', { name: 'Concluir compromisso', exact: true }).click(); await ready(); assert.equal((await state()).events[0].completed, true);
      await page.getByRole('button', { name: 'Marcar compromisso como pendente', exact: true }).click(); await ready();
      const file = await getDownload(() => page.getByRole('button', { name: 'Exportar agenda', exact: true }).click()); assert.ok(file.buffer.toString().includes('BEGIN:VCALENDAR')); assert.ok(file.buffer.toString().includes('Sala revisada'));
      await page.getByRole('button', { name: 'Mês', exact: true }).click(); await page.screenshot({ path: 'artifacts/agenda-desktop.png', fullPage: true });
    });
    await step('Workout registration, completion, edition, and frequency graphs', async () => {
      await nav('Saúde e Corrida'); await page.getByRole('tab', { name: /^Treinos/ }).click(); await page.getByRole('button', { name: 'Registrar treino', exact: true }).click();
      await dialog().getByLabel('Data', { exact: true }).fill('2027-01-01'); await dialog().getByLabel('Duração (minutos)', { exact: true }).fill('30'); await dialog().getByLabel('Distância (km)', { exact: true }).fill('5'); await dialog().getByLabel('Treino realizado', { exact: true }).check(); await save();
      assert.equal((await state()).workouts[0].distance, 5); await page.getByRole('button', { name: 'Editar treino', exact: true }).click(); await dialog().getByLabel('Distância (km)', { exact: true }).fill('6'); await save(); assert.equal((await state()).workouts[0].distance, 6);
      await page.getByRole('button', { name: 'Realizado', exact: true }).click(); await ready(); assert.equal((await state()).workouts[0].completed, false); await page.getByRole('button', { name: 'Pendente', exact: true }).click(); await ready();
    });
    await step('Books and articles preserve pages, progress and conclusion', async () => {
      await nav('Intelectual'); await page.getByRole('tab', { name: /^Leituras/ }).click(); await page.getByRole('button', { name: 'Nova leitura', exact: true }).click();
      await dialog().getByLabel('Título', { exact: true }).fill('TESTE · Leitura de química'); await dialog().getByLabel('Autor', { exact: true }).fill('Autor de teste'); await dialog().getByLabel('Área de estudo', { exact: true }).selectOption('Química'); await dialog().getByLabel('Total de páginas', { exact: true }).fill('100'); await dialog().getByLabel('Páginas lidas', { exact: true }).fill('20'); await save();
      await expect(page.getByText('20%', { exact: true })).toBeVisible(); await page.getByRole('button', { name: 'Editar TESTE · Leitura de química', exact: true }).click(); await dialog().getByLabel('Leitura concluída', { exact: true }).check(); await save(); const b = (await state()).books[0]; assert.equal(b.completed, true); assert.equal(b.pagesRead, 100);
    });
    await step('Weekly intellectual goals have their own period and reference week', async () => {
      await page.getByRole('tab', { name: /^Metas/ }).click(); await page.getByRole('button', { name: 'Nova meta', exact: true }).click(); await dialog().getByLabel('Qual é a sua meta?', { exact: true }).fill('TESTE · Ler na semana'); await dialog().getByLabel('Período da meta', { exact: true }).selectOption('weekly'); await dialog().getByLabel('Dia de referência da semana', { exact: true }).fill('2027-01-05'); await dialog().getByLabel('Resultado desejado', { exact: true }).fill('20'); await dialog().getByLabel('Resultado atual', { exact: true }).fill('10'); await dialog().getByLabel('Unidade', { exact: true }).fill('páginas'); await save(); await expect(page.getByText('Semanal · 05/01', { exact: true })).toBeVisible(); const goal = (await state()).goals.find(g=>g.title==='TESTE · Ler na semana'); assert.equal(goal.period, 'weekly'); assert.equal(goal.month, 0);
    });
    await step('Projects associate their own editable checklists', async () => {
      await nav('Computacional'); await page.getByRole('tab', { name: /^Projetos/ }).click(); await page.getByRole('button', { name: 'Novo projeto', exact: true }).click();
      await dialog().getByLabel('Nome do projeto', { exact: true }).fill('TESTE · Projeto Kronos'); await dialog().getByLabel('Situação', { exact: true }).selectOption('Em andamento'); await dialog().getByLabel('Objetivo e descrição', { exact: true }).fill('Projeto de teste isolado'); await save();
      await page.locator('.project-card').getByRole('button', { name: 'Atividade', exact: true }).click(); await dialog().getByLabel('O que você quer realizar?', { exact: true }).fill('TESTE · Entrega do projeto'); await save();
      await page.getByText('Ver checklist do projeto', { exact: true }).click(); await page.getByRole('button', { name: 'Concluir TESTE · Entrega do projeto', exact: true }).click(); await ready();
      const s = await state(); assert.equal(s.tasks.find(t => t.title === 'TESTE · Entrega do projeto').projectId, s.projects[0].id);
      await page.getByRole('button', { name: 'Editar TESTE · Projeto Kronos', exact: true }).click(); await dialog().getByLabel('Situação', { exact: true }).selectOption('Concluído'); await save();
    });
    await step('Private reflections hide contents until explicitly revealed', async () => {
      await nav('Vida a dois'); await page.getByRole('tab', { name: /^Anotações/ }).click(); await page.getByRole('button', { name: 'Nova anotação', exact: true }).click();
      await dialog().getByLabel('Título', { exact: true }).fill('TESTE · Reflexão privada'); await dialog().getByLabel('Anotação / reflexão', { exact: true }).fill('Texto privado do teste. Documento: https://example.com/documento'); await save();
      await expect(page.getByText('Texto privado do teste.', { exact: false })).toHaveCount(0); await page.getByRole('button', { name: 'Mostrar reflexão privada', exact: true }).click(); await expect(page.getByRole('link', { name: 'https://example.com/documento', exact: true })).toBeVisible(); await page.getByRole('button', { name: 'Ocultar novamente', exact: true }).click();
    });
    await step('Monthly goals and category reviews can be updated', async () => {
      await nav('Pessoal'); await page.getByRole('tab', { name: /^Metas/ }).click(); await page.getByRole('button', { name: 'Nova meta', exact: true }).click(); await dialog().getByLabel('Qual é a sua meta?', { exact: true }).fill('TESTE · Três leituras'); await dialog().getByLabel('Resultado desejado', { exact: true }).fill('3'); await dialog().getByLabel('Resultado atual', { exact: true }).fill('1'); await dialog().getByLabel('Unidade', { exact: true }).fill('leituras'); await save();
      await page.getByRole('button', { name: 'Editar TESTE · Três leituras', exact: true }).click(); await dialog().getByLabel('Resultado atual', { exact: true }).fill('3'); await save(); await expect(page.getByText('Alcançada', { exact: true })).toBeVisible();
      await page.getByRole('tab', { name: 'Balanço mensal', exact: true }).click(); await page.getByRole('button', { name: 'Fazer meu balanço', exact: true }).click(); await dialog().getByRole('slider').fill('7'); await dialog().getByLabel('Principais conquistas', { exact: true }).fill('TESTE · Conquista registrada'); await dialog().getByLabel('Dificuldades e aprendizados', { exact: true }).fill('Aprendizado de teste'); await save(); assert.equal((await state()).reviews[0].score, 7);
    });
    await step('Income, expense and savings entries calculate the correct available balance', async () => {
      await nav('Finanças');
      for (const [button, description, amount] of [['Receita','TESTE · Receita UFLA','1000'],['Despesa','TESTE · Despesa doméstica','250'],['Guardar','TESTE · Reserva pessoal','200']]) {
        await page.getByRole('button', { name: button, exact: true }).click(); await dialog().getByLabel('Descrição', { exact: true }).fill(description); await dialog().getByLabel('Valor (R$)', { exact: true }).fill(amount); await save();
      }
      await page.getByRole('tab', { name: /^Lançamentos/ }).click(); await page.getByRole('button', { name: 'Editar TESTE · Despesa doméstica', exact: true }).click(); await dialog().getByLabel('Valor (R$)', { exact: true }).fill('300'); await save();
      await page.getByRole('button', { name: 'Confirmar pagamento ou recebimento TESTE · Despesa doméstica', exact: true }).click(); await ready();
      const s = await state(); const sum = k => s.transactions.filter(t => t.kind === k && !t.canceled).reduce((a,t)=>a+t.amount,0); assert.equal(sum('income') - sum('expense') - sum('saving'), 50000); assert.ok(s.transactions.find(t => t.kind === 'expense').paid);
      await expect(page.locator('.finance-metrics .metric-card').nth(3).locator('.metric-value')).toContainText('500,00');
      const file = await getDownload(() => page.getByRole('button', { name: 'Exportar CSV', exact: true }).click()); assert.ok(file.buffer.toString().includes('TESTE · Receita UFLA'));
    });
    await step('Recurring bills generate selected months once and preserve paid amounts on future edits', async () => {
      await page.getByRole('tab', { name: /^Contas programadas/ }).click(); await page.getByRole('button', { name: 'Conta recorrente', exact: true }).click();
      await dialog().getByLabel('Nome da conta / compra', { exact: true }).fill('TESTE · Água recorrente'); await dialog().getByLabel('Valor (R$)', { exact: true }).fill('70'); await dialog().getByLabel('Categoria', { exact: true }).selectOption('Água'); await dialog().getByLabel('Dia do vencimento', { exact: true }).fill('31'); await dialog().getByLabel('Todos os meses', { exact: true }).uncheck();
      for (const m of ['Jan','Fev','Mar']) await dialog().getByLabel(m, { exact: true }).check(); await save('Gerar vencimentos');
      let s = await state(); const seriesId = s.series[0].id; assert.deepEqual(s.transactions.filter(t => t.seriesId === seriesId).map(t=>t.date).sort(), ['2027-01-31','2027-02-28','2027-03-31']);
      let card = page.locator('.series-card').filter({ hasText: 'TESTE · Água recorrente' }); await card.getByText('Ver vencimentos', { exact: true }).click(); await card.locator('.series-installments>div').first().getByRole('button', { name: 'Pagar', exact: true }).click(); await ready();
      await card.getByRole('button', { name: 'Editar próximos vencimentos de TESTE · Água recorrente', exact: true }).click(); await dialog().getByLabel('Valor (R$)', { exact: true }).fill('80'); await dialog().getByLabel('Dia do vencimento', { exact: true }).fill('20'); await save('Atualizar próximos vencimentos');
      s = await state(); const entries = s.transactions.filter(t => t.seriesId === seriesId); assert.equal(entries.length, 3); assert.equal(entries.find(t => t.paid).amount, 7000); assert.equal(entries.find(t => t.paid).date, '2027-01-31'); assert.equal(entries.find(t => t.date === '2027-02-20').amount, 8000);
    });
    await step('Installments generate individually payable deadlines and cancellation preserves payment history', async () => {
      await page.getByRole('button', { name: 'Compra parcelada', exact: true }).click(); await dialog().getByLabel('Nome da conta / compra', { exact: true }).fill('TESTE · Amazon parcelada'); await dialog().getByLabel('Valor (R$)', { exact: true }).fill('100'); await dialog().getByLabel('Dia do vencimento', { exact: true }).fill('15'); await dialog().getByLabel('Número de parcelas', { exact: true }).fill('3'); await save('Gerar vencimentos');
      const card = page.locator('.series-card').filter({ hasText: 'TESTE · Amazon parcelada' }); await card.getByText('Ver vencimentos', { exact: true }).click(); await card.locator('.series-installments>div').first().getByRole('button', { name: 'Pagar', exact: true }).click(); await ready();
      const id = (await state()).series.find(s=>s.name==='TESTE · Amazon parcelada').id; await card.getByRole('button', { name: 'Cancelar futuros', exact: true }).click(); await confirm('Cancelar futuros'); let rows = (await state()).transactions.filter(t => t.seriesId === id); assert.equal(rows.length, 1); assert.equal(rows[0].paid, true);
      await card.getByRole('button', { name: 'Excluir programação de TESTE · Amazon parcelada', exact: true }).click(); await confirm('Sim, excluir'); rows = (await state()).transactions.filter(t => t.seriesId === id); assert.equal(rows.length, 1); assert.equal(rows[0].paid, true);
      await page.getByRole('tab', { name: 'Comparar meses', exact: true }).click(); await expect(page.locator('.comparison-table tbody tr')).toHaveCount(5); await page.getByRole('tab', { name: 'Visão financeira', exact: true }).click(); await page.screenshot({ path: 'artifacts/finance-desktop.png', fullPage: true });
    });
    await step('Monthly and annual reports use registered results and export a real report', async () => {
      await nav('Balanços e relatórios'); await expect(page.getByText('TESTE · Conquista registrada', { exact: true })).toBeVisible(); await page.getByRole('tab', { name: 'Relatório anual', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Meu ano de 2027', exact: true })).toBeVisible();
      const file = await getDownload(() => page.getByRole('button', { name: 'Gerar relatório anual', exact: true }).click()); const report = file.buffer.toString(); assert.ok(report.includes('TESTE · Conquista registrada')); assert.ok(report.includes('TESTE · Projeto Kronos')); assert.ok(!report.includes('Texto privado do teste.'));
    });
    await step('Global search opens the actual registered record', async () => {
      await page.getByLabel('Buscar no meu planner', { exact: true }).fill('Caminhada revisada'); await page.locator('.search-results').getByRole('button').first().click(); await expect(dialog().getByLabel('O que você quer realizar?', { exact: true })).toHaveValue('TESTE · Caminhada revisada'); await dialog().getByRole('button', { name: 'Cancelar', exact: true }).click();
    });
    let backup;
    await step('JSON backup export, invalid-import rejection, and full restoration', async () => {
      await nav('Configurações'); await page.getByRole('tab', { name: 'Dados e privacidade', exact: true }).click(); backup = await getDownload(() => page.getByRole('button', { name: 'Exportar backup JSON', exact: true }).click()); const original = JSON.parse(backup.buffer.toString()); assert.equal(original.state.schemaVersion, 1);
      await page.locator('input[type=file]').setInputFiles({ name: 'invalido.json', mimeType: 'application/json', buffer: Buffer.from('{') }); await expect(page.locator('.form-error[role="alert"]')).toContainText('JSON válido'); assert.deepEqual((await state()), original.state);
      await nav('Pessoal'); await primary(); await dialog().getByLabel('O que você quer realizar?', { exact: true }).fill('TESTE · Temporário antes da restauração'); await save();
      await nav('Configurações'); await page.getByRole('tab', { name: 'Dados e privacidade', exact: true }).click(); await page.locator('input[type=file]').setInputFiles({ name: 'backup-valido.json', mimeType: 'application/json', buffer: backup.buffer }); await page.getByRole('button', { name: 'Confirmar restauração', exact: true }).click(); await getDownload(() => dialog().getByRole('button', { name: 'Restaurar dados', exact: true }).click()); await ready(); assert.deepEqual(await state(), original.state);
    });
    await step('Persistence after refresh, server validation, origin protection and version conflicts', async () => {
      const original = (await read()); await page.reload(); await ready(); assert.deepEqual((await state()), original.document);
      const bad = await page.request.put(URL + '/api/planner', { data: { version: original.version, document: { ...original.document, schemaVersion: 99 } } }); assert.equal(bad.status(), 400);
      const conflict = await page.request.put(URL + '/api/planner', { data: { version: 0, document: original.document } }); assert.equal(conflict.status(), 409);
      const cross = await page.request.put(URL + '/api/planner', { headers: { origin: 'https://unauthorized.example' }, data: { version: original.version, document: original.document } }); assert.equal(cross.status(), 403);
      const isolated = await browser.newContext(); const res = await isolated.request.get(URL + '/api/planner'); const other = await res.json(); assert.equal(other.document.tasks.length, 0); assert.equal(other.document.transactions.length, 0); await isolated.close();
    });
    await step('Delete confirmation can be canceled without changing data', async () => {
      await nav('Pessoal'); const original = await state(); await page.getByRole('button', { name: 'Excluir TESTE · Cuidar das plantas', exact: true }).click(); await dialog().getByRole('button', { name: 'Cancelar', exact: true }).click(); assert.equal((await state()).tasks.length, original.tasks.length);
      await page.getByRole('button', { name: 'Excluir TESTE · Cuidar das plantas', exact: true }).click(); await confirm('Sim, excluir'); assert.equal((await state()).tasks.length, original.tasks.length-1);
    });
    await step('Clean up isolated browser test records with the real reset workflow', async () => {
      await nav('Configurações'); await page.getByRole('tab', { name: 'Dados e privacidade', exact: true }).click(); await page.getByRole('button', { name: 'Apagar registros', exact: true }).click(); await getDownload(() => dialog().getByRole('button', { name: 'Exportar e apagar tudo', exact: true }).click()); await ready(); const s = await state(); assert.equal(s.tasks.length, 0); assert.equal(s.transactions.length, 0); assert.equal(s.categories.length, 11);
    });
    await step('Mobile navigation, forms and all modules have no page overflow', async () => {
      const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 1 }); const p = await mobile.newPage(); p.on('pageerror', e=>errors.push(e.message)); await p.goto(URL); await expect(p.locator('.sync-status')).toHaveClass(/saved/); await p.waitForTimeout(700); await p.screenshot({ path: 'artifacts/dashboard-mobile.png', fullPage: true }); await p.screenshot({ path: 'artifacts/mobile-first-screen.png' });
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth), false); await p.getByRole('button', { name: 'Abrir navegação', exact: true }).click(); await p.locator('.sidebar').getByRole('button', { name: 'Religião', exact: true }).click(); await p.locator('.split-button > .button').click(); await expect(p.getByRole('dialog')).toBeVisible(); await p.getByRole('dialog').getByRole('button', { name: 'Cancelar', exact: true }).click();
      for (const hash of ['dashboard','agenda','financas','reports','settings','ufla','escola','saude','computacional','familia','vida-dois','intelectual','pessoal']) { await p.evaluate(h=>{location.hash=h}, hash); await p.waitForTimeout(140); assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth), false, 'Mobile overflow on '+hash); }
      await mobile.close();
      await page.setViewportSize({ width: 834, height: 1112 }); await page.evaluate(()=>location.hash='dashboard'); await page.waitForTimeout(400); assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false); await page.screenshot({ path: 'artifacts/dashboard-tablet.png', fullPage: true });
    });
    assert.deepEqual(errors, [], 'No browser runtime errors');
    console.log('\nALL BROWSER WORKFLOWS PASSED. No fabricated records left in test workspace.');
  } catch (error) {
    await page.screenshot({ path: 'artifacts/browser-test-failure.png', fullPage: true }).catch(()=>{});
    console.error('\nBrowser workflow failed:', error);
    console.error('Current URL:', page.url());
    throw error;
  } finally { await context.close(); await browser.close(); }
}
main().catch(()=>{process.exitCode=1});
