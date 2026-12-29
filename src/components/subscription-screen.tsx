"use client";
import { useState } from "react";
import { Check, CreditCard, LockKeyhole, Sparkles } from "lucide-react";
import { PLANS, type PlanKey } from "@/lib/plans";

export function SubscriptionScreen({ name }: { name: string }) {
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");
  async function checkout(plan: PlanKey) {
    setLoading(plan); setError("");
    const response = await fetch("/api/billing/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan }) });
    const result = await response.json();
    if (response.ok && result.url) window.location.assign(result.url);
    else { setError(result.error || "Não foi possível iniciar o pagamento."); setLoading(""); }
  }
  return <main className="subscription-shell"><div className="auth-brand"><span className="landing-brand"><span><Sparkles size={20}/></span><strong>meu planner<em>2027</em></strong></span></div><div className="section-intro"><span className="landing-eyebrow">QUASE LÁ, {name.split(" ")[0].toUpperCase()}</span><h1>Escolha como quer viver o seu ano.</h1><p>Ative um plano para liberar seu planner pessoal.</p></div><div className="pricing-grid">{(Object.keys(PLANS) as PlanKey[]).map(key => <article key={key} className={key === "annual" ? "featured" : ""}>{key === "annual" && <span className="popular">MAIS ECONÔMICO</span>}<small>{PLANS[key].label}</small><h3>R$ {PLANS[key].amount / 100}<span>/{key === "monthly" ? "mês" : key === "semester" ? "6 meses" : "ano"}</span></h3><p>{PLANS[key].description}</p><ul><li><Check size={14}/> Acesso completo ao planner</li><li><Check size={14}/> Pagamento recorrente seguro</li><li><Check size={14}/> Cancelamento no portal Stripe</li></ul><button className={`button ${key === "annual" ? "landing-primary" : "landing-plan-button"}`} disabled={!!loading} onClick={() => void checkout(key)}><CreditCard size={15}/>{loading === key ? "Abrindo Stripe…" : `Assinar plano ${PLANS[key].label.toLowerCase()}`}</button></article>)}</div>{error && <p className="auth-error" role="alert">{error}</p>}<p className="pricing-note"><LockKeyhole size={13}/> O pagamento é processado pelo Stripe. O Meu Planner não recebe os dados do seu cartão.</p></main>;
}
