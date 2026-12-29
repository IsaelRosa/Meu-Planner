# Meu Planner 2027 — Um ano com propósito

Aplicação completa em português, desenvolvida com Next.js App Router, React, MySQL, Drizzle ORM e Stripe. A página inicial apresenta o produto e os planos; cada cliente acessa o planner em `/app` por e-mail e senha após ativar uma assinatura. O planner inicia **sem atividades, saldos, compromissos, projetos ou outros registros de demonstração**. As categorias e sugestões de rotinas são apenas configurações; os checklists só são criados mediante ação do usuário.

## Funcionalidades

- Dashboard com atividades concluídas e pendentes, conclusão mensal, metas, compromissos, evolução anual, progresso por área e resumo financeiro.
- 11 áreas padrão: Religião, Saúde e Corrida, UFLA, Escola, Computacional, Família, Vida a dois, Intelectual, Pessoal, Finanças e Agenda.
- Categorias personalizadas com nome, ícone e cor; edição, reordenação, ocultação e reativação sem perda de dados. Categorias padrão não podem ser excluídas. Ao excluir uma categoria personalizada, os registros passam para Pessoal e as avaliações originais são preservadas como anotações privadas.
- Checklists diários, semanais e mensais nos 12 meses reais de 2027; filtros por semana, frequência, situação e projeto; repetição opcional de atividades; rotinas sugeridas com prevenção de duplicação. O status de atraso usa a data real do navegador, nunca uma data futura selecionada.
- Treinos com tipo, data, duração, distância, observações e conclusão; metas semanais de corrida/academia; gráficos de frequência e distância.
- Projetos com atividades associadas; biblioteca de livros e artigos com páginas e progresso; metas mensuráveis semanais e mensais; anotações e links de documentos.
- Reflexões privadas com conteúdo recolhido na tela. Essa opção não equivale a criptografia; o arquivo de backup contém o conteúdo completo.
- Calendário mensal, semanal e diário com compromissos, atividades relacionadas e vencimentos; lembretes internos verificados a cada 30 segundos enquanto o app está aberto; exportação `.ics`.
- Receitas por origem, despesas com categorias personalizadas e transferências para reservas; edição, exclusão, filtros, confirmação de pagamento e exportação CSV.
- Contas recorrentes por meses selecionados e compras parceladas; ajuste de vencimento ao último dia dos meses curtos; prevenção de duplicação por conta/mês; edição/cancelamento de futuros não pagos com preservação do histórico. Parcelamentos precisam terminar em 2027.
- Gráficos financeiros, comparação entre meses, visão acumulada anual, fluxo confirmado e saldo previsto.
- Avaliações mensais de 0 a 10, conquistas, dificuldades e objetivos; relatório anual com hábitos, metas, projetos e evolução financeira; exportação textual do relatório.
- Backup JSON completo, validação de conteúdo e referências antes da importação, confirmação de substituição e download automático de uma cópia anterior.
- Busca global, navegação responsiva, modais com foco de teclado, confirmações de exclusão e mensagens de erro.

## Persistência e privacidade

As tabelas de usuários, sessões, assinaturas e `planner_spaces` são persistidas no MySQL por Drizzle. Cada usuário tem um único planner. Sessões usam token aleatório com hash no banco e cookie **HttpOnly**, SameSite Lax e Secure em HTTPS. O conteúdo das requisições de gravação é validado com Zod e o servidor verifica origem e assinatura ativa.

O salvamento é automático e serializado. A versão incremental impede sobrescrita silenciosa por outra aba. Uma cópia estruturada em `localStorage` permite recuperação de alterações ainda não sincronizadas. Em conflitos, a cópia divergente é preservada para exportação em **Configurações → Dados e privacidade**.

**Esta entrega é uma versão pessoal por navegador, não uma solução de autenticação multiusuário.** Não existe tela de login nem sincronização automática entre dispositivos. A exclusão de cookies pode remover o vínculo com o espaço. Para transferir os dados manualmente, exporte e importe um backup JSON. Backups não são criptografados e podem conter informações financeiras e reflexões privadas; guarde-os com segurança.

Para uma implantação multi-dispositivo, recomenda-se adicionar autenticação com sessões de servidor, associar `planner_spaces` ao usuário autenticado, aplicar autorização em todas as rotas e incluir recuperação de conta, expiração/revogação de sessões, controle de sincronização e backups automatizados. Não expor esta edição como serviço compartilhado sem essas medidas.

Nenhuma informação financeira é enviada a bancos, serviços de IA ou APIs externas. As fontes e a fotografia são servidas localmente. A única consulta externa da aplicação em execução é a fonte litúrgica, que recebe **somente a data**, sem dados do planner.

## Regra financeira

Valores são armazenados como inteiros em centavos.

- Receitas do período: recebidas e previstas.
- Despesas do período: pagas e pendentes, excluindo cancelamentos.
- Dinheiro guardado: somente transferências para reserva confirmadas.
- Saldo estimado: receitas − despesas − reservas confirmadas.
- Fluxo confirmado: receitas recebidas − despesas pagas − reservas confirmadas.

Reservas **não são despesas**. O valor não é contado duas vezes. Os indicadores são movimentos do período, não uma consulta de saldo bancário; não existe conexão com bancos nem saldo inicial presumido.

## Calendário e integrações

O ano é fixado em 2027. As semanas começam na segunda-feira e podem incluir dias adjacentes de outro mês. Atividades semanais e mensais aparecem como checklists relacionados nos dias correspondentes. Horários usam o fuso do navegador.

Google Calendar, notificações push e e-mail **não estão conectados**. A estrutura do evento contém um identificador externo reservado para integração futura, mas nenhuma integração é simulada. A exportação `.ics` é funcional e manual.

O calendário litúrgico é consultado no servidor usando a [Liturgia Diária API v3](https://github.com/Dancrf/liturgia-diaria/tree/master/docs/v3), serviço comunitário com textos do calendário CNBB. A data retornada é conferida antes da exibição; indisponibilidade é informada com link para consulta. Memória, festa e solenidade só são mostradas quando constam na fonte. A reflexão breve é autoral/inspirada e está explicitamente identificada como **não sendo citação de santo**.

Fotografia: Johan Van Geijl / [Pexels](https://www.pexels.com/photo/landscape-of-hills-and-mountains-17985697/). Tipografia: DM Sans, distribuída localmente. Ícones: Lucide. Gráficos: Recharts.

## Desenvolvimento

1. Instale as dependências com `npm install`.
2. Copie `.env.example` para `.env.local` e configure `DATABASE_URL` com a conexão MySQL.
3. Prepare o banco com `npm run db:push`.
4. Execute `npm run dev` para desenvolvimento.

Por padrão, os pagamentos usam Pix manual. Configure `PIX_KEY`, `PIX_MERCHANT_NAME`, `PIX_MERCHANT_CITY` e `ADMIN_EMAIL`. O administrador acessa `/admin`, confere a transferência e aprova a assinatura. Stripe continua disponível quando `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` e `APP_URL` são configurados. Não coloque segredos em variáveis `NEXT_PUBLIC_*`.

## Implantação na Hostinger

1. Em **hPanel > Bancos de Dados > MySQL**, crie ou selecione um banco e um usuário com acesso a ele.
2. Em **Web Apps**, crie uma aplicação Node.js e conecte o repositório GitHub.
3. Configure Node.js 22 ou superior.
4. Use `npm install` como instalação, `npm run build` como build e `npm start` como inicialização.
5. Adicione `DATABASE_URL` às variáveis de ambiente no formato `mysql://usuario:senha@host:3306/banco`. Codifique caracteres especiais na URL.
6. Para Pix manual, adicione `PIX_KEY=+5535988239703`, `PIX_MERCHANT_NAME`, `PIX_MERCHANT_CITY` e `ADMIN_EMAIL`.
7. Opcionalmente, para Stripe, adicione `APP_URL`, `STRIPE_SECRET_KEY` e `STRIPE_WEBHOOK_SECRET`; cadastre o webhook `https://seu-dominio/api/stripe/webhook` com `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted` e `invoice.payment_failed`.
8. Execute `npm run db:push` uma vez no ambiente de produção para criar as tabelas.
9. Publique e valide `https://seu-dominio/api/health`.

Não faça commit da senha, da URL real do banco ou de arquivos `.env.local`.

## Organização

- `src/lib/planner.ts`: modelos, calendário, rotinas e cálculos financeiros puros.
- `src/lib/validation.ts`: validação de entidades, referências e backups.
- `src/db/`: conexão e tabela Drizzle.
- `src/app/api/planner/`: persistência isolada por espaço, autorização por cookie e concorrência otimista.
- `src/app/api/liturgy/`: consulta e validação da fonte litúrgica, sem dados financeiros.
- `src/components/planner/provider.tsx`: estado, salvamento, recuperação, confirmações e mensagens.
- `src/components/planner/editor.tsx`: formulários de cadastro e edição.
- Demais componentes: dashboard, áreas, calendário, finanças, relatórios e configurações.

## Verificação

Regras de domínio (calendário, finanças, contas, parcelas, rotinas, validação e backup):

`node --test scripts/planner-core.test.cjs`

Testes reais de navegador com uma aplicação iniciada e um banco preparado:

`npx playwright install --with-deps chromium`

`node scripts/planner-browser.test.cjs`

Recuperação offline, proteção contra sobrescrita entre abas e disparo real de lembretes internos:

`node scripts/planner-resilience.test.cjs`

O roteiro usa espaços isolados, cobre os fluxos principais e limpa seus registros no final. Capturas ficam em `artifacts/`; não são servidas pela aplicação. Para outra URL, defina `PLANNER_TEST_URL`.

Validações de produção:

- `npx next typegen`
- `npm exec tsc -- --noEmit --pretty false`
- `npm run build`
- Verificação de `/api/health` com MySQL disponível.
