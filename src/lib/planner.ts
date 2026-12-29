export const YEAR = 2027;
export const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
export const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
export type Frequency = "daily" | "weekly" | "monthly";
export type Category = { id: string; name: string; icon: string; description: string; color: string; hidden: boolean; builtin: boolean; order: number };
export type Task = { id: string; title: string; categoryId: string; date: string; frequency: Frequency; targetCount: number; completedCount: number; completed: boolean; notes: string; optional: boolean; projectId: string };
export type PlannerEvent = { id: string; title: string; date: string; time: string; endTime: string; categoryId: string; description: string; location: string; reminder: number; completed: boolean; externalId: string };
export type Workout = { id: string; date: string; type: string; duration: number; distance: number; notes: string; completed: boolean; optional: boolean };
export type Book = { id: string; title: string; author: string; subject: string; kind: string; startDate: string; totalPages: number; pagesRead: number; completed: boolean; notes: string };
export type Project = { id: string; title: string; categoryId: string; description: string; status: string; startDate: string; targetDate: string };
export type Note = { id: string; categoryId: string; date: string; title: string; body: string; private: boolean };
export type Goal = { id: string; categoryId: string; title: string; month: number; target: number; current: number; unit: string; period?: "weekly" | "monthly"; weekDate?: string };
export type Transaction = { id: string; kind: "income" | "expense" | "saving"; description: string; amount: number; date: string; category: string; notes: string; paid: boolean; seriesId: string; installment: number; installments: number; canceled: boolean };
export type BillSeries = { id: string; name: string; kind: "recurring" | "installment"; amount: number; category: string; dueDay: number; firstMonth: number; count: number; months: number[]; active: boolean; notes: string };
export type Review = { id: string; categoryId: string; month: number; score: number; achievements: string; missed: string; difficulties: string; nextGoals: string };
export type PlannerState = { schemaVersion: 1; profile: { name: string; purpose: string }; categories: Category[]; tasks: Task[]; events: PlannerEvent[]; workouts: Workout[]; books: Book[]; projects: Project[]; notes: Note[]; goals: Goal[]; transactions: Transaction[]; series: BillSeries[]; reviews: Review[]; expenseCategories: string[] };
export type Collection = "categories" | "tasks" | "events" | "workouts" | "books" | "projects" | "notes" | "goals" | "transactions" | "series" | "reviews";
export type EditorKind = "task" | "event" | "category" | "workout" | "book" | "project" | "note" | "goal" | "transaction" | "series" | "review" | "profile";
export type EditorSpec = { kind: EditorKind; id?: string; defaults?: Record<string, unknown> };
export type OpenEditor = (spec: EditorSpec) => void;
export const COLORS = ["#6d85a8", "#b99658", "#7a9b85", "#8c80af", "#bf8a8a", "#729ba9", "#b9947b", "#818fb2", "#a48da1", "#5e8b82", "#7b8eaa"];
const defs = [
  ["religiao", "Religião", "Church", "Cultive sua fé e sua caminhada espiritual."],
  ["saude", "Saúde e Corrida", "Activity", "Movimento, constância e cuidado com você."],
  ["ufla", "UFLA", "GraduationCap", "Pesquisa, gestão de resíduos, LGRP e pessoas."],
  ["escola", "Escola", "School", "Educação Física que transforma a vida dos alunos."],
  ["computacional", "Computacional", "Code2", "Kronos, Simpósio, tecnologia e novas oportunidades."],
  ["familia", "Família", "Users", "Presença e memórias com quem mais importa."],
  ["vida-dois", "Vida a dois", "Heart", "Diálogo, parceria e momentos juntos."],
  ["intelectual", "Intelectual", "BookOpen", "Leituras e estudos para continuar crescendo."],
  ["pessoal", "Pessoal", "UserRound", "Equilíbrio, descanso e seus próprios objetivos."],
  ["financas", "Finanças", "Wallet", "Clareza para cuidar do seu dinheiro."],
  ["agenda", "Agenda", "CalendarDays", "Tempo bem cuidado para uma vida com propósito."]
];
export function initialState(): PlannerState {
  return { schemaVersion: 1, profile: { name: "", purpose: "" }, categories: defs.map((d, i) => ({ id: d[0], name: d[1], icon: d[2], description: d[3], color: COLORS[i], hidden: false, builtin: true, order: i })), tasks: [], events: [], workouts: [], books: [], projects: [], notes: [], goals: [], transactions: [], series: [], reviews: [], expenseCategories: ["Moradia", "Água", "Energia", "Internet", "Alimentação", "Transporte", "Saúde", "Lazer", "Educação", "Compras", "Outras"] };
}
export const uid = () => crypto.randomUUID();
export function isoDate(d: Date): string { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
export const parseDate = (s: string) => new Date(`${s}T12:00:00`);
export const realToday = () => isoDate(new Date());
export function plannerToday() { const n = new Date(); return n.getFullYear() === YEAR ? isoDate(n) : "2027-01-01"; }
export function dateFor(month: number, day = 1) { return isoDate(new Date(YEAR, month, Math.min(day, new Date(YEAR, month + 1, 0).getDate()))); }
export const monthOf = (s: string) => Number(s.slice(5, 7)) - 1;
export const inMonth = (s: string, month: number) => s.startsWith(`${YEAR}-${String(month + 1).padStart(2, "0")}`);
export function addDays(s: string, count: number) { const d = parseDate(s); d.setDate(d.getDate() + count); return isoDate(d); }
export function monday(s: string) { const d = parseDate(s); return addDays(s, -((d.getDay() + 6) % 7)); }
export function monthDays(month: number) { return Array.from({ length: new Date(YEAR, month + 1, 0).getDate() }, (_, i) => dateFor(month, i + 1)); }
export function calendarDays(month: number) { const first = monday(dateFor(month)); const last = dateFor(month, 31); const count = Math.ceil((Math.round((parseDate(last).getTime() - parseDate(first).getTime()) / 86400000) + 1) / 7) * 7; return Array.from({ length: count }, (_, i) => addDays(first, i)); }
export function monthWeeks(month: number) { const days = calendarDays(month); return Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7)); }
export function formatDate(s: string, long = false) { return parseDate(s).toLocaleDateString("pt-BR", long ? { day: "numeric", month: "long" } : { day: "2-digit", month: "2-digit" }); }
export const money = (cents: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
export const percent = (done: number, total: number) => total ? Math.round(done / total * 100) : 0;
export const taskStatus = (t: Task, today = realToday()) => t.completed ? "done" : t.date < today ? "overdue" : "pending";
export function tasksForDay(tasks: Task[], date: string) { return tasks.filter(t => t.frequency === "daily" ? t.date === date : t.frequency === "weekly" ? monday(t.date) === monday(date) : t.date.slice(0, 7) === date.slice(0, 7)); }
export function financeSummary(transactions: Transaction[], month: number | null) {
  const rows = transactions.filter(t => !t.canceled && (month === null || inMonth(t.date, month)));
  const sum = (kind: Transaction["kind"], paidOnly = false) => rows.filter(t => t.kind === kind && (!paidOnly || t.paid)).reduce((s, t) => s + t.amount, 0);
  const income = sum("income"), expenses = sum("expense"), saved = sum("saving", true);
  const paidExpenses = sum("expense", true);
  return { income, expenses, saved, available: income - expenses - saved, cash: sum("income", true) - paidExpenses - saved, paidExpenses, paid: rows.filter(t => t.kind === "expense" && t.paid).length, pending: rows.filter(t => t.kind === "expense" && !t.paid).length, pendingAmount: expenses - paidExpenses };
}
export function groupedMoney(rows: Transaction[], kind: Transaction["kind"], month: number | null) {
  const groups: Record<string, number> = {};
  rows.filter(t => !t.canceled && t.kind === kind && (month === null || inMonth(t.date, month))).forEach(t => { groups[t.category || "Outras"] = (groups[t.category || "Outras"] || 0) + t.amount; });
  return Object.entries(groups).map(([name, value], i) => ({ name, value: value / 100, color: COLORS[i % COLORS.length] }));
}
export function annualFinance(rows: Transaction[]) { let cumulative = 0; return MONTHS.map((name, month) => { const s = financeSummary(rows, month); cumulative += s.saved; return { name: name.slice(0, 3), Receitas: s.income / 100, Despesas: s.expenses / 100, Economias: s.saved / 100, Acumulado: cumulative / 100 }; }); }
export function seriesDates(series: BillSeries) { const months = series.kind === "installment" ? Array.from({ length: series.count }, (_, i) => series.firstMonth + i).filter(m => m < 12) : [...new Set(series.months)].sort((a, b) => a - b); return months.map((m, i) => ({ date: dateFor(m, series.dueDay), installment: series.kind === "installment" ? i + 1 : 0 })); }
export function applySeries(state: PlannerState, series: BillSeries): PlannerState {
  const today = realToday();
  const retained = state.transactions.filter(t => t.seriesId !== series.id || t.paid || t.canceled || t.date < today);
  const generated: Transaction[] = series.active ? seriesDates(series).filter(x => x.date >= today && !retained.some(t => t.seriesId === series.id && t.date.slice(0, 7) === x.date.slice(0, 7))).map(x => ({ id: uid(), kind: "expense", description: series.name, amount: series.amount, date: x.date, category: series.category, notes: series.notes, paid: false, seriesId: series.id, installment: x.installment, installments: series.kind === "installment" ? series.count : 0, canceled: false })) : [];
  // On first creation, allow explicitly selected past dates, without pretending they were paid.
  if (!state.series.some(s => s.id === series.id) && series.active) {
    seriesDates(series).filter(x => x.date < today).forEach(x => generated.push({ id: uid(), kind: "expense", description: series.name, amount: series.amount, date: x.date, category: series.category, notes: series.notes, paid: false, seriesId: series.id, installment: x.installment, installments: series.kind === "installment" ? series.count : 0, canceled: false }));
  }
  return { ...state, series: state.series.some(s => s.id === series.id) ? state.series.map(s => s.id === series.id ? series : s) : [...state.series, series], transactions: [...retained, ...generated] };
}
export type Routine = { title: string; frequency: Frequency; optional?: boolean };
export const ROUTINES: Record<string, Routine[]> = {
  religiao: [ ...["Oração inicial do dia", "Rezar o terço", "Leitura da Bíblia", "Leitura de livro católico"].map(title => ({ title, frequency: "daily" as const })), ...["Participação na Santa Missa", "Oração ou adoração", "Responsabilidades paroquiais", "Revisão espiritual"].map(title => ({ title, frequency: "weekly" as const })), ...["Confissão", "Revisão da caminhada espiritual", "Planejar a formação religiosa"].map(title => ({ title, frequency: "monthly" as const })) ],
  saude: [ ...["Corrida · treino 1", "Corrida · treino 2", "Corrida · treino 3", "Academia · treino 1", "Academia · treino 2", "Academia · treino 3", "Academia · treino 4", "Mobilidade e alongamento", "Recuperação e descanso"].map(title => ({ title, frequency: "weekly" as const })), { title: "Academia · treino 5", frequency: "weekly", optional: true } ],
  ufla: [ ...["Planejar gestão de resíduos e LGRP", "Executar ações de pesquisa", "Alinhar equipe e profissionais envolvidos", "Acompanhar setores e indicadores", "Orientar alunos de pesquisa", "Alinhamento com a professora Monique", "Revisar documentos e pendências"].map(title => ({ title, frequency: "weekly" as const })), { title: "Avaliar metas e resultados da UFLA", frequency: "monthly" } ],
  escola: ["Planejar aulas de Educação Física", "Preparar materiais", "Executar atividades propostas", "Avaliar desenvolvimento dos alunos", "Registrar o que funcionou e o que adaptar", "Planejar a próxima semana"].map(title => ({ title, frequency: "weekly" })),
  computacional: ["Planejar projetos Kronos e Simpósio", "Desenvolver sistemas", "Acompanhar tarefas da equipe", "Pesquisar novas oportunidades", "Planejar e publicar no Instagram", "Atualizar LinkedIn", "Prospectar clientes e revisar metas comerciais"].map(title => ({ title, frequency: "weekly" })),
  familia: [ ...["Conversar com as crianças", "Ler com as crianças", "Passeio em família", "Brincar e fazer uma atividade escolhida pelas crianças", "Momentos sem celular"].map(title => ({ title, frequency: "weekly" as const })), ...["Planejar uma experiência especial", "Organizar passeio do mês", "Avaliar convivência familiar"].map(title => ({ title, frequency: "monthly" as const })) ],
  "vida-dois": [ ...["Momento de qualidade juntos", "Demonstrar carinho, atenção e gratidão", "Dialogar e escutar com presença", "Dividir responsabilidades", "Planejar um momento especial"].map(title => ({ title, frequency: "weekly" as const })), { title: "Refletir sobre a vida a dois", frequency: "monthly" } ],
  intelectual: [ ...["Estudar Educação Física", "Estudar Química", "Estudar Computação", "Avançar nas leituras"].map(title => ({ title, frequency: "weekly" as const })), { title: "Revisar metas de leitura e estudo", frequency: "monthly" } ],
  pessoal: [ ...["Organizar agenda e compromissos", "Reservar tempo para descanso e lazer", "Revisar hábitos e objetivos", "Cuidar das finanças pessoais"].map(title => ({ title, frequency: "weekly" as const })), { title: "Balanço pessoal do mês", frequency: "monthly" } ]
};
export function addRoutines(state: PlannerState, categoryId: string, month: number, selected: number[]) {
  const templates = (ROUTINES[categoryId] || []).filter((_, i) => selected.includes(i));
  const additions: Task[] = [];
  templates.forEach(r => {
    const dates = r.frequency === "daily" ? monthDays(month) : r.frequency === "monthly" ? [dateFor(month, 31)] : monthWeeks(month).map(w => w.filter(d => inMonth(d, month)).at(-1)!).filter(Boolean);
    dates.forEach(date => { if (![...state.tasks, ...additions].some(t => t.categoryId === categoryId && t.title === r.title && t.date === date && t.frequency === r.frequency)) additions.push({ id: uid(), categoryId, title: r.title, date, frequency: r.frequency, targetCount: 1, completedCount: 0, completed: false, notes: "", optional: !!r.optional, projectId: "" }); });
  });
  return { ...state, tasks: [...state.tasks, ...additions] };
}
export function removeCategory(state: PlannerState, id: string): PlannerState {
  const category = state.categories.find(c => c.id === id);
  if (!category || category.builtin) return state;
  // Keep all records: move them to Pessoal before removing a custom category.
  const move = <T extends { categoryId: string }>(rows: T[]) => rows.map(r => r.categoryId === id ? { ...r, categoryId: "pessoal" } : r);
  const preservedReviews: Note[] = state.reviews.filter(r => r.categoryId === id).flatMap(r => {
    const content = `Avaliação original: ${r.score}/10\n\nPrincipais conquistas\n${r.achievements}\n\nAtividades não realizadas\n${r.missed}\n\nDificuldades\n${r.difficulties}\n\nPróximos objetivos\n${r.nextGoals}`;
    const count = Math.max(1, Math.ceil(content.length / 20000));
    return Array.from({ length: count }, (_, index) => ({ id: uid(), categoryId: "pessoal", date: dateFor(r.month, 31), title: `Balanço de ${category.name} · ${MONTHS[r.month]}${count > 1 ? ` · Parte ${index + 1}` : ""}`.slice(0, 300), body: content.slice(index * 20000, (index + 1) * 20000), private: true }));
  });
  return { ...state, categories: state.categories.filter(c => c.id !== id), tasks: move(state.tasks), events: move(state.events), projects: move(state.projects), notes: [...move(state.notes), ...preservedReviews], goals: move(state.goals), reviews: state.reviews.filter(r => r.categoryId !== id) };
}
export const FREQUENCY_LABELS: Record<Frequency, string> = { daily: "Diária", weekly: "Semanal", monthly: "Mensal" };
