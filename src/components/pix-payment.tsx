"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, Clock3, Copy, QrCode, ShieldCheck } from "lucide-react";
import Image from "next/image";

export function PixPayment({ id, status: initialStatus, payload, qrCode, amount, plan }: { id: string; status: string; payload: string; qrCode: string; amount: number; plan: string }) {
  const [status, setStatus] = useState(initialStatus);
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(payload);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }
  async function confirm() {
    const response = await fetch(`/api/payments/${id}/confirm`, { method: "POST" });
    if (response.ok) setStatus("paid");
  }
  return <main className="pix-shell"><section className="pix-card"><div className="pix-heading"><span><QrCode size={23}/></span><div><small>PLANO {plan.toUpperCase()}</small><h1>Pague com Pix</h1><p>Escaneie o QR Code ou copie o código para concluir seu pedido.</p></div></div><div className="pix-summary"><span>Valor</span><strong>R$ {(amount / 100).toFixed(2).replace(".", ",")}</strong><small>Pagamento ao Meu Planner 2027</small></div><div className="qr-frame"><Image unoptimized src={qrCode} alt="QR Code Pix do plano selecionado" width={280} height={280}/></div><button className="pix-copy" onClick={() => void copy()}><Copy size={15}/>{copied ? "Código copiado" : "Copiar código Pix"}</button>{status === "approved" ? <div className="pix-status approved"><Check size={18}/><div><strong>Pagamento aprovado</strong><p>Seu acesso já está liberado.</p></div></div> : status === "paid" ? <div className="pix-status waiting"><Clock3 size={18}/><div><strong>Aguardando aprovação</strong><p>Recebemos a confirmação e vamos validar o pagamento.</p></div></div> : <><button className="button landing-primary pix-confirm" onClick={() => void confirm()}><Check size={16}/> Já fiz o pagamento</button><p className="pix-help">Depois de pagar, clique acima para avisar a administração.</p></>}<Link className={`button ${status === "approved" ? "landing-primary" : "landing-plan-button"} pix-open`} href="/app">{status === "approved" ? "Abrir meu planner" : "Voltar ao planner"}</Link><p className="auth-security"><ShieldCheck size={13}/> Seu acesso será liberado após validação administrativa.</p></section></main>;
}
