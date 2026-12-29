"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, Clock3, RefreshCw, ShieldCheck, X } from "lucide-react";

type Payment = { id: string; name: string; email: string; plan: string; amount: number; status: string; createdAt: string; reviewedAt: string | null };

export function AdminPayments({ payments }: { payments: Payment[] }) {
  const [rows, setRows] = useState(payments);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  async function review(id: string, action: "approve" | "reject") {
    setBusy(id); setError("");
    const response = await fetch(`/api/admin/payments/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const result = await response.json();
    if (response.ok) setRows(current => current.map(row => row.id === id ? { ...row, status: action === "approve" ? "approved" : "rejected", reviewedAt: new Date().toISOString() } : row));
    else setError(result.error || "Não foi possível atualizar o pagamento.");
    setBusy("");
  }
  const waiting = rows.filter(row => row.status === "paid");
  return <main className="admin-shell"><header><div><span><ShieldCheck size={23}/></span><div><small>PAINEL ADMINISTRATIVO</small><h1>Pagamentos Pix</h1></div></div><Link className="button landing-ghost" href="/app">Voltar ao planner</Link></header><section className="admin-summary"><div><Clock3 size={20}/><span><strong>{waiting.length}</strong>Aguardando aprovação</span></div><div><Check size={20}/><span><strong>{rows.filter(row => row.status === "approved").length}</strong>Aprovados</span></div></section>{error && <p className="auth-error">{error}</p>}<section className="admin-table-card"><div className="admin-table-heading"><h2>Solicitações recentes</h2><button className="button landing-plan-button" onClick={() => window.location.reload()}><RefreshCw size={14}/> Atualizar</button></div><div className="admin-table-wrap"><table><thead><tr><th>Cliente</th><th>Plano</th><th>Valor</th><th>Status</th><th>Solicitado em</th><th>Ações</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td><strong>{row.name}</strong><small>{row.email}</small></td><td>{row.plan === "monthly" ? "Mensal" : row.plan === "semester" ? "Semestral" : "Anual"}</td><td>R$ {(row.amount / 100).toFixed(2).replace(".", ",")}</td><td><span className={`admin-status ${row.status}`}>{row.status === "paid" ? "Confirmado pelo cliente" : row.status === "approved" ? "Aprovado" : row.status === "rejected" ? "Recusado" : "Aguardando pagamento"}</span></td><td>{new Date(row.createdAt).toLocaleString("pt-BR")}</td><td>{row.status === "paid" ? <div className="admin-actions"><button disabled={busy === row.id} onClick={() => void review(row.id, "approve")} className="approve"><Check size={14}/> Aprovar</button><button disabled={busy === row.id} onClick={() => void review(row.id, "reject")} className="reject"><X size={14}/> Recusar</button></div> : "—"}</td></tr>)}</tbody></table>{rows.length === 0 && <p className="admin-empty">Nenhuma solicitação de pagamento foi registrada.</p>}</div></section></main>;
}
