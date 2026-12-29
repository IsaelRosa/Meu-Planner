"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { applySeries, initialState, removeCategory, type Collection, type PlannerState } from "@/lib/planner";
import { plannerSchema } from "@/lib/validation";
import { Icon, Modal } from "./ui";
type Status = "loading" | "saved" | "saving" | "offline" | "conflict";
type AskOptions = { title: string; body: string; label?: string; danger?: boolean };
type Context = { state: PlannerState; status: Status; ready: boolean; mutate: (fn: (state: PlannerState) => PlannerState) => boolean; notify: (message: string, error?: boolean) => void; ask: (options: AskOptions) => Promise<boolean>; remove: (collection: Collection, id: string, title?: string) => Promise<void>; retry: () => void; reload: () => void };
const PlannerContext = createContext<Context | null>(null);
const CACHE = "meu-planner-2027-recovery-v1";
type Cache = { document: PlannerState; version: number; workspaceId: string; pending: boolean };
export function PlannerProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PlannerState>(initialState);
  const [status, setStatus] = useState<Status>("loading");
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<{ message: string; error: boolean } | null>(null);
  const [question, setQuestion] = useState<AskOptions | null>(null);
  const answer = useRef<((answer: boolean) => void) | null>(null);
  const documentRef = useRef(state), versionRef = useRef(0), workspaceRef = useRef("");
  const dirty = useRef(false), saving = useRef(false), blocked = useRef(false), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), flushRef = useRef<() => Promise<void>>(async () => {});
  const notify = useCallback((message: string, error = false) => setToast({ message, error }), []);
  const cache = useCallback(() => { try { localStorage.setItem(CACHE, JSON.stringify({ document: documentRef.current, version: versionRef.current, workspaceId: workspaceRef.current, pending: dirty.current } satisfies Cache)); } catch { setToast({ message: "O espaço de recuperação local está cheio. Exporte um backup para manter uma cópia dos seus dados.", error: true }); } }, []);
  const flush = useCallback(async () => {
    if (saving.current || blocked.current || !dirty.current) return;
    if (!workspaceRef.current) { setStatus("offline"); return; }
    saving.current = true; setStatus("saving");
    while (dirty.current && !blocked.current) {
      const snapshot = documentRef.current;
      dirty.current = false;
      try {
        const response = await fetch("/api/planner", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ document: snapshot, version: versionRef.current }) });
        const result = await response.json();
        if (!response.ok) {
          dirty.current = true;
          if (response.status === 409) { blocked.current = true; setStatus("conflict"); }
          else setStatus("offline");
          notify(result.error || "Falha ao salvar. A cópia local foi preservada.", true); cache(); break;
        }
        versionRef.current = result.version; cache();
        setStatus(dirty.current ? "saving" : "saved");
      } catch { dirty.current = true; setStatus("offline"); cache(); break; }
    }
    saving.current = false;
  }, [cache, notify]);
  flushRef.current = flush;
  useEffect(() => {
    let live = true;
    async function load() {
      let local: Cache | null = null;
      try { const raw = localStorage.getItem(CACHE); if (raw) { const candidate = JSON.parse(raw); if (plannerSchema.safeParse(candidate.document).success) local = candidate; } } catch { /* A damaged recovery copy never replaces the database. */ }
      try {
        const response = await fetch("/api/planner", { cache: "no-store" });
        if (!response.ok) throw new Error("Offline");
        const remote = await response.json();
        if (!live) return;
        const validated = plannerSchema.parse(remote.document) as PlannerState;
        versionRef.current = remote.version; workspaceRef.current = remote.workspaceId;
        const recovered = local?.pending && local.workspaceId === remote.workspaceId && local.version === remote.version;
        const chosen = recovered ? local!.document : validated;
        documentRef.current = chosen; setState(chosen);
        if (local?.pending && !recovered) {
          // Keep the recovery file available instead of silently overwriting another tab.
          localStorage.setItem(`${CACHE}-conflict`, JSON.stringify(local));
          notify("Há uma cópia local divergente. Ela está disponível em Configurações para exportação.", true);
        }
        dirty.current = !!recovered; setStatus(recovered ? "saving" : "saved"); setReady(true); cache();
        if (recovered) void flushRef.current();
      } catch {
        if (!live) return;
        if (local) { documentRef.current = local.document; setState(local.document); versionRef.current = local.version; workspaceRef.current = local.workspaceId; dirty.current = local.pending; }
        setStatus("offline"); setReady(true);
        notify(local ? "Modo de recuperação: seus dados estão salvos neste navegador." : "Não foi possível conectar. Tente reconectar antes de começar.", true);
      }
    }
    void load();
    const online = () => void flushRef.current();
    window.addEventListener("online", online);
    const beforeUnload = (e: BeforeUnloadEvent) => { if (dirty.current) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", beforeUnload);
    return () => { live = false; window.removeEventListener("online", online); window.removeEventListener("beforeunload", beforeUnload); if (timer.current) clearTimeout(timer.current); };
  }, [cache, notify]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), toast.error ? 8000 : 3500); return () => clearTimeout(t); }, [toast]);
  const mutate = useCallback((fn: (state: PlannerState) => PlannerState) => {
    if (blocked.current) { notify("Exporte um backup e recarregue para resolver o conflito entre abas.", true); return false; }
    const next = fn(documentRef.current);
    const result = plannerSchema.safeParse(next);
    if (!result.success) { notify(result.error.issues[0]?.message || "Verifique os dados informados.", true); return false; }
    documentRef.current = result.data as PlannerState; setState(documentRef.current); dirty.current = true; setStatus("saving"); cache();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flushRef.current(), 350);
    return true;
  }, [cache, notify]);
  const ask = useCallback((options: AskOptions) => new Promise<boolean>(resolve => { if (answer.current) answer.current(false); answer.current = resolve; setQuestion(options); }), []);
  const respond = (value: boolean) => { answer.current?.(value); answer.current = null; setQuestion(null); };
  const remove = useCallback(async (collection: Collection, id: string, title = "registro") => {
    const isCategory = collection === "categories";
    if (!await ask({ title: isCategory ? "Excluir categoria?" : `Excluir ${title}?`, body: isCategory ? "Os registros serão transferidos para Pessoal. As avaliações serão preservadas como anotações privadas, com a nota original. Categorias padrão só podem ser ocultadas." : collection === "series" ? "Somente os vencimentos futuros não pagos serão removidos. Pagamentos e registros anteriores serão preservados." : "Esta ação não pode ser desfeita. Uma cópia exportada poderá ser usada para recuperar os dados.", label: "Sim, excluir", danger: true })) return;
    const ok = mutate(s => {
      if (collection === "categories") return removeCategory(s, id);
      if (collection === "series") { const series = s.series.find(x => x.id === id); if (!series) return s; const next = applySeries(s, { ...series, active: false }); return { ...next, series: next.series.filter(x => x.id !== id) }; }
      if (collection === "projects") return { ...s, projects: s.projects.filter(x => x.id !== id), tasks: s.tasks.map(t => t.projectId === id ? { ...t, projectId: "" } : t) };
      if (collection === "transactions") return { ...s, transactions: s.transactions.flatMap(t => t.id !== id ? [t] : t.seriesId ? [{ ...t, canceled: true }] : []) };
      return { ...s, [collection]: s[collection].filter(x => x.id !== id) };
    });
    if (ok) notify("Registro excluído. Os demais dados foram preservados.");
  }, [ask, mutate, notify]);
  return <PlannerContext.Provider value={{ state, status, ready, mutate, notify, ask, remove, retry: () => { if (!workspaceRef.current || !dirty.current) window.location.reload(); else void flushRef.current(); }, reload: () => window.location.reload() }}>
    {children}
    {toast && <div className={`toast ${toast.error ? "toast-error" : ""}`} role="status"><Icon name={toast.error ? "CircleAlert" : "CircleCheck"} size={20} /><span>{toast.message}</span><button onClick={() => setToast(null)} aria-label="Fechar aviso"><Icon name="X" size={15} /></button></div>}
    {question && <Modal title={question.title} onClose={() => respond(false)}><div className="confirm-content"><span className={`confirm-icon ${question.danger ? "danger" : ""}`}><Icon name={question.danger ? "Trash2" : "CircleHelp"} size={26} /></span><p>{question.body}</p></div><div className="modal-footer"><button className="button secondary" onClick={() => respond(false)}>Cancelar</button><button className={`button ${question.danger ? "danger" : "primary"}`} onClick={() => respond(true)}>{question.label || "Confirmar"}</button></div></Modal>}
  </PlannerContext.Provider>;
}
export function usePlanner() { const context = useContext(PlannerContext); if (!context) throw new Error("PlannerProvider is required"); return context; }
