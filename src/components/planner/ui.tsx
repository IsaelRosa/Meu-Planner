"use client";
import { Children, cloneElement, isValidElement, useEffect, useId, useRef, type ReactElement, type ReactNode, type CSSProperties } from "react";
import { LayoutDashboard, Church, Activity, GraduationCap, School, Code2, Users, Heart, BookOpen, UserRound, Wallet, CalendarDays, Target, ChartNoAxesCombined, Settings2, Plus, ChevronLeft, ChevronRight, ArrowUpRight, ArrowDownLeft, ArrowRight, Bell, Search, Check, CheckCheck, X, Menu, MoreHorizontal, Pencil, Trash2, Eye, EyeOff, Download, Upload, ShieldCheck, CloudCheck, CloudOff, LoaderCircle, CircleCheck, CircleDashed, Clock3, Sparkles, Cross, NotebookPen, MapPin, Repeat2, CreditCard, Banknote, PiggyBank, TrendingUp, TrendingDown, CircleHelp, ListTodo, Filter, FolderKanban, Dumbbell, Footprints, LockKeyhole, FileText, GripVertical, ExternalLink, LogOut, RefreshCw, CircleAlert, CalendarCheck2, Flag, Coffee, Star, type LucideIcon } from "lucide-react";
const iconMap: Record<string, LucideIcon> = { LayoutDashboard, Church, Activity, GraduationCap, School, Code2, Users, Heart, BookOpen, UserRound, Wallet, CalendarDays, Target, ChartNoAxesCombined, Settings2, Plus, ChevronLeft, ChevronRight, ArrowUpRight, ArrowDownLeft, ArrowRight, Bell, Search, Check, CheckCheck, X, Menu, MoreHorizontal, Pencil, Trash2, Eye, EyeOff, Download, Upload, ShieldCheck, CloudCheck, CloudOff, LoaderCircle, CircleCheck, CircleDashed, Clock3, Sparkles, Cross, NotebookPen, MapPin, Repeat2, CreditCard, Banknote, PiggyBank, TrendingUp, TrendingDown, CircleHelp, ListTodo, Filter, FolderKanban, Dumbbell, Footprints, LockKeyhole, FileText, GripVertical, ExternalLink, LogOut, RefreshCw, CircleAlert, CalendarCheck2, Flag, Coffee, Star };
export const CATEGORY_ICONS = ["Church", "Activity", "GraduationCap", "School", "Code2", "Users", "Heart", "BookOpen", "UserRound", "Wallet", "CalendarDays", "Target", "FolderKanban", "Dumbbell", "Footprints", "Coffee", "Star", "Flag", "NotebookPen"];
export function Icon({ name, size = 19, className = "", style, strokeWidth = 1.7 }: { name: string; size?: number; className?: string; style?: CSSProperties; strokeWidth?: number }) { const Component = iconMap[name] || Target; return <Component size={size} strokeWidth={strokeWidth} className={className} style={style} aria-hidden="true" />; }
export function IconButton({ icon, label, onClick, className = "", disabled = false }: { icon: string; label: string; onClick: () => void; className?: string; disabled?: boolean }) { return <button type="button" className={`icon-button ${className}`} onClick={onClick} title={label} aria-label={label} disabled={disabled}><Icon name={icon} size={17} /></button>; }
export function EmptyState({ icon = "NotebookPen", title, description, action, compact = false }: { icon?: string; title: string; description?: string; action?: ReactNode; compact?: boolean }) { return <div className={`empty-state ${compact ? "compact" : ""}`}><span className="empty-icon"><Icon name={icon} size={24} /></span><strong>{title}</strong>{description && <p>{description}</p>}{action}</div>; }
export function Modal({ title, subtitle, children, onClose, wide = false }: { title: string; subtitle?: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose); closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const old = document.body.style.overflow; document.body.style.overflow = "hidden";
    const timer = setTimeout(() => ref.current?.querySelector<HTMLElement>("input, select, textarea, button")?.focus(), 30);
    const handle = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
      if (event.key !== "Tab") return;
      const nodes = ref.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex="0"]');
      if (!nodes?.length) return;
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", handle);
    return () => { clearTimeout(timer); document.body.style.overflow = old; document.removeEventListener("keydown", handle); previous?.focus(); };
  }, []);
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><div ref={ref} className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><div><h2 id="modal-title">{title}</h2>{subtitle && <p>{subtitle}</p>}</div><IconButton icon="X" label="Fechar janela" onClick={onClose} /></div>{children}</div></div>;
}
export function ProgressBar({ value, color = "#6d85a8" }: { value: number; color?: string }) { return <div className="progress-track" role="progressbar" aria-label="Progresso" aria-valuenow={Math.min(100, value)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} /></div>; }
export function SectionHeading({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) { return <div className="section-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{children}</div>; }
export function Field({ label, children, wide = false, hint }: { label: string; children: ReactNode; wide?: boolean; hint?: string }) {
  const labelId = useId();
  function labelControl(node: ReactNode): ReactNode {
    if (!isValidElement(node)) return node;
    const element = node as ReactElement<{ children?: ReactNode; "aria-labelledby"?: string }>;
    if (typeof element.type === "string" && ["input", "select", "textarea"].includes(element.type)) return cloneElement(element, { "aria-labelledby": labelId });
    if (element.props.children) return cloneElement(element, {}, Children.map(element.props.children, labelControl));
    return element;
  }
  return <label className={`field ${wide ? "field-wide" : ""}`}><span id={labelId}>{label}</span>{Children.map(children, labelControl)}{hint && <small>{hint}</small>}</label>;
}
export function Badge({ children, color = "" }: { children: ReactNode; color?: string }) { return <span className={`badge ${color}`}>{children}</span>; }
export function CurrencyValue({ value, className = "" }: { value: number; className?: string }) { const parts = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value / 100); return <span className={`currency-value ${className}`}><small>R$</small> {parts}</span>; }
export function Tabs({ tabs, active, onChange }: { tabs: { id: string; label: string; count?: number }[]; active: string; onChange: (id: string) => void }) { return <div className="tabs" role="tablist">{tabs.map(t => <button key={t.id} type="button" role="tab" aria-selected={active === t.id} className={active === t.id ? "active" : ""} onClick={() => onChange(t.id)}>{t.label}{t.count !== undefined && <span>{t.count}</span>}</button>)}</div>; }
