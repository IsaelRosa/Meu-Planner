const { chromium, expect } = require('@playwright/test');
const assert = require('node:assert/strict');
const URL = process.env.PLANNER_TEST_URL || 'http://localhost:3000';
async function main() {
  const browser = await chromium.launch({ headless: true });
  const errors = [];
  const ready = p => expect(p.locator('.sync-status')).toHaveClass(/saved/, { timeout: 20000 });
  async function setup(init) { const context = await browser.newContext({ viewport: { width: 1280, height: 950 }, acceptDownloads: true }); if (init) await context.addInitScript(init); const page = await context.newPage(); page.on('pageerror',e=>errors.push(e.message)); await page.goto(URL+'/#pessoal'); await ready(page); const initial = (await (await context.request.get(URL+'/api/planner')).json()).document; return { context, page, initial }; }
  async function cleanup(c) { try { const latest=await(await c.context.request.get(URL+'/api/planner')).json(); await c.context.request.put(URL+'/api/planner',{data:{version:latest.version,document:c.initial}}); } finally { await c.context.close(); } }
  async function task(p,title,wait=true) { await p.locator('.split-button>.button').click(); const d=p.getByRole('dialog'); await d.getByLabel('O que você quer realizar?',{exact:true}).fill(title); await d.getByLabel('Data / prazo',{exact:true}).fill('2027-01-01'); await d.getByRole('button',{name:'Salvar',exact:true}).click(); await expect(p.getByRole('dialog')).toHaveCount(0); if(wait)await ready(p); }
  try {
    process.stdout.write('Offline mutation survives refresh and reconnects without data loss ... ');
    const offline=await setup();
    try {
      const p=offline.page;
      await p.route('**/api/planner', async route=>route.request().method()==='PUT'?route.abort('failed'):route.continue());
      await task(p,'TESTE · Recuperação offline',false); await expect(p.locator('.sync-status')).toHaveClass(/offline/);
      const before=await(await offline.context.request.get(URL+'/api/planner')).json(); assert.equal(before.document.tasks.length,0);
      const recovery=await p.evaluate(()=>JSON.parse(localStorage.getItem('meu-planner-2027-recovery-v1'))); assert.equal(recovery.pending,true); assert.ok(recovery.document.tasks.some(t=>t.title==='TESTE · Recuperação offline'));
      p.once('dialog', d=>d.accept()); await p.reload(); await expect(p.locator('.sync-status')).toHaveClass(/offline/); await expect(p.getByRole('button',{name:'TESTE · Recuperação offline',exact:true})).toBeVisible();
      await p.unroute('**/api/planner'); await p.locator('.sync-status').click(); await ready(p);
      const restored=await(await offline.context.request.get(URL+'/api/planner')).json(); assert.ok(restored.document.tasks.some(t=>t.title==='TESTE · Recuperação offline')); await p.reload(); await ready(p); await expect(p.getByRole('button',{name:'TESTE · Recuperação offline',exact:true})).toBeVisible();
      console.log('OK');
    } finally { await cleanup(offline); }
    process.stdout.write('Two tabs cannot silently overwrite each other and recovery remains exportable ... ');
    const conflict=await setup();
    try {
      const a=conflict.page; const b=await conflict.context.newPage(); b.on('pageerror',e=>errors.push(e.message)); await b.goto(URL+'/#pessoal'); await ready(b);
      await task(a,'TESTE · Alteração da aba A'); await task(b,'TESTE · Alteração da aba B',false); await expect(b.locator('.sync-status')).toHaveClass(/conflict/); const server=await(await conflict.context.request.get(URL+'/api/planner')).json(); assert.equal(server.document.tasks.length,1); assert.equal(server.document.tasks[0].title,'TESTE · Alteração da aba A');
      b.once('dialog',d=>d.accept()); await b.reload(); await ready(b); await expect(b.getByRole('button',{name:'TESTE · Alteração da aba A',exact:true})).toBeVisible();
      await b.locator('.sidebar').getByRole('button',{name:'Configurações',exact:true}).click(); await b.getByRole('tab',{name:'Dados e privacidade',exact:true}).click(); const pending=b.waitForEvent('download'); await b.getByRole('button',{name:'Exportar cópia de recuperação',exact:true}).click(); const d=await pending; const stream=await d.createReadStream(); const parts=[]; for await(const part of stream)parts.push(part); const backup=JSON.parse(Buffer.concat(parts).toString()); assert.ok(backup.state.tasks.some(t=>t.title==='TESTE · Alteração da aba B')); console.log('OK');
    } finally { await cleanup(conflict); }
    process.stdout.write('A real in-app reminder is triggered at its configured advance time ... ');
    const reminder=await setup(()=>{const NativeDate=Date;const fixed=new NativeDate('2027-01-01T08:50:00').getTime();globalThis.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[fixed]));}static now(){return fixed;}};});
    try {
      const p=reminder.page; await p.locator('.sidebar').getByRole('button',{name:'Agenda',exact:true}).click(); await p.locator('.split-button>.button').click(); const d=p.getByRole('dialog'); await d.getByLabel('Título do compromisso',{exact:true}).fill('TESTE · Lembrete verdadeiro'); await d.getByLabel('Data',{exact:true}).fill('2027-01-01'); await d.getByLabel('Horário inicial',{exact:true}).fill('09:00'); await d.getByLabel('Lembrete no planner',{exact:true}).selectOption('15'); await d.getByRole('button',{name:'Salvar',exact:true}).click(); await expect(p.locator('.toast')).toContainText('Lembrete: TESTE · Lembrete verdadeiro começa em 10 min'); await ready(p); const s=await(await reminder.context.request.get(URL+'/api/planner')).json(); assert.equal(s.document.events[0].reminder,15); console.log('OK');
    } finally { await cleanup(reminder); }
    assert.deepEqual(errors,[]); console.log('\nALL RECOVERY, CONCURRENCY AND REMINDER TESTS PASSED.');
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1});
