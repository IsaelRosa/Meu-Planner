import { z } from "zod";
const id = z.string().min(1).max(100);
const short = z.string().max(300);
const text = z.string().max(20000);
const title = z.string().trim().min(1, "Informe um título.").max(300);
const date = z.string().regex(/^2027-\d{2}-\d{2}$/, "Escolha uma data de 2027.").refine(v => { const d = new Date(`${v}T12:00:00`); return !Number.isNaN(d.getTime()) && `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` === v; }, "Data inválida.");
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const month = z.number().int().min(0).max(11);
export const categorySchema = z.object({ id, name: title, icon: short, description: text, color: z.string().regex(/^#[0-9a-fA-F]{6}$/), hidden: z.boolean(), builtin: z.boolean(), order: z.number().int().min(0).max(10000) });
export const taskSchema = z.object({ id, title, categoryId: id, date, frequency: z.enum(["daily", "weekly", "monthly"]), targetCount: z.number().int().min(1).max(31).default(1), completedCount: z.number().int().min(0).max(31).optional(), completed: z.boolean(), notes: text, optional: z.boolean(), projectId: short }).refine(t => t.frequency !== "daily" || t.targetCount === 1, "Atividades diárias têm uma ocorrência por dia.").refine(t => t.frequency !== "weekly" || t.targetCount <= 7, "Uma meta semanal pode ter no máximo 7 ocorrências.").refine(t => t.frequency !== "monthly" || t.targetCount <= 31, "Uma meta mensal pode ter no máximo 31 ocorrências.").refine(t => (t.completedCount ?? (t.completed ? t.targetCount : 0)) <= t.targetCount, "As ocorrências concluídas não podem superar a meta.").transform(t => {
  const completedCount = t.completedCount ?? (t.completed ? t.targetCount : 0);
  return { ...t, completedCount, completed: completedCount >= t.targetCount };
});
export const eventSchema = z.object({ id, title, date, time, endTime: z.union([time, z.literal("")]), categoryId: id, description: text, location: short, reminder: z.number().int().min(0).max(10080), completed: z.boolean(), externalId: short }).refine(e => !e.endTime || e.endTime > e.time, "O horário final deve ser posterior ao inicial.");
export const workoutSchema = z.object({ id, date, type: title, duration: z.number().min(0).max(1440), distance: z.number().min(0).max(1000), notes: text, completed: z.boolean(), optional: z.boolean() });
export const bookSchema = z.object({ id, title, author: short, subject: short, kind: z.enum(["Livro", "Artigo"]), startDate: date, totalPages: z.number().int().min(1).max(100000), pagesRead: z.number().int().min(0).max(100000), completed: z.boolean(), notes: text }).refine(b => b.pagesRead <= b.totalPages, "As páginas lidas não podem superar o total.");
export const projectSchema = z.object({ id, title, categoryId: id, description: text, status: z.enum(["Planejado", "Em andamento", "Concluído", "Pausado"]), startDate: date, targetDate: z.union([date, z.literal("")]) }).refine(p => !p.targetDate || p.targetDate >= p.startDate, "O prazo deve ser posterior ao início.");
export const noteSchema = z.object({ id, categoryId: id, date, title, body: text, private: z.boolean() });
export const goalSchema = z.object({ id, categoryId: id, title, month, target: z.number().min(0.01).max(1e9), current: z.number().min(0).max(1e9), unit: short, period: z.enum(["weekly", "monthly"]).default("monthly"), weekDate: z.union([date, z.literal("")]).default("") }).refine(g => g.period !== "weekly" || !!g.weekDate && Number(g.weekDate.slice(5, 7)) - 1 === g.month, "Para uma meta semanal, informe um dia de referência no mês selecionado.");
export const transactionSchema = z.object({ id, kind: z.enum(["income", "expense", "saving"]), description: title, amount: z.number().int().positive("O valor deve ser maior que zero.").max(1e12), date, category: title, notes: text, paid: z.boolean(), seriesId: short, installment: z.number().int().min(0).max(12), installments: z.number().int().min(0).max(12), canceled: z.boolean() });
export const seriesSchema = z.object({ id, name: title, kind: z.enum(["recurring", "installment"]), amount: z.number().int().positive().max(1e12), category: title, dueDay: z.number().int().min(1).max(31), firstMonth: month, count: z.number().int().min(1).max(12), months: z.array(month).min(1).max(12), active: z.boolean(), notes: text }).refine(s => s.kind !== "installment" || s.firstMonth + s.count <= 12, "As parcelas devem terminar em dezembro de 2027.");
export const reviewSchema = z.object({ id, categoryId: id, month, score: z.number().min(0).max(10), achievements: text, missed: text, difficulties: text, nextGoals: text });
export const plannerSchema = z.object({ schemaVersion: z.literal(1), profile: z.object({ name: z.string().max(100), purpose: z.string().max(1000) }), categories: z.array(categorySchema).max(100), tasks: z.array(taskSchema).max(50000), events: z.array(eventSchema).max(20000), workouts: z.array(workoutSchema).max(10000), books: z.array(bookSchema).max(5000), projects: z.array(projectSchema).max(5000), notes: z.array(noteSchema).max(20000), goals: z.array(goalSchema).max(10000), transactions: z.array(transactionSchema).max(50000), series: z.array(seriesSchema).max(5000), reviews: z.array(reviewSchema).max(5000), expenseCategories: z.array(title).min(1).max(200) }).superRefine((s, ctx) => {
  const ids = new Set(s.categories.map(c => c.id));
  const builtins = ["religiao", "saude", "ufla", "escola", "computacional", "familia", "vida-dois", "intelectual", "pessoal", "financas", "agenda"];
  if (!builtins.every(id => s.categories.some(c => c.id === id && c.builtin))) ctx.addIssue({ code: "custom", message: "O backup deve conter as categorias padrão." });
  for (const rows of [s.categories, s.tasks, s.events, s.workouts, s.books, s.projects, s.notes, s.goals, s.transactions, s.series, s.reviews]) {
    if (new Set(rows.map(r => r.id)).size !== rows.length) ctx.addIssue({ code: "custom", message: "Há identificadores duplicados no arquivo." });
  }
  for (const rows of [s.tasks, s.events, s.projects, s.notes, s.goals, s.reviews]) if (rows.some(r => !ids.has(r.categoryId))) ctx.addIssue({ code: "custom", message: "Há registros associados a categorias inexistentes." });
  if (s.tasks.some(t => t.projectId && !s.projects.some(p => p.id === t.projectId))) ctx.addIssue({ code: "custom", message: "Uma atividade está associada a um projeto inexistente." });
  const installments = s.transactions.filter(t => t.seriesId && !t.canceled).map(t => `${t.seriesId}:${t.date.slice(0, 7)}`);
  if (new Set(installments).size !== installments.length) ctx.addIssue({ code: "custom", message: "Há vencimentos duplicados na mesma conta recorrente." });
});
export const editorSchemas = { task: taskSchema, event: eventSchema, category: categorySchema, workout: workoutSchema, book: bookSchema, project: projectSchema, note: noteSchema, goal: goalSchema, transaction: transactionSchema, series: seriesSchema, review: reviewSchema };
