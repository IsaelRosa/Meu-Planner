"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, LockKeyhole, Mail, Sparkles, UserRound } from "lucide-react";
import { PLANS, isPlanKey, type PlanKey } from "@/lib/plans";

export function AuthScreen({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [plan, setPlan] = useState<PlanKey>(() => {
    const selected = searchParams.get("plan");
    return isPlanKey(selected) ? selected : "monthly";
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const register = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError("");
    const data = new FormData(event.currentTarget);
    const response = await fetch(register ? "/api/auth/register" : "/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: data.get("name"), email: data.get("email"), password: data.get("password"), plan }),
    });
    const result = await response.json();
    if (!response.ok) { setError(result.error || "Não foi possível continuar."); setLoading(false); return; }
    if (result.admin) { router.push("/admin"); return; }
    if (register) {
      const checkout = await fetch("/api/billing/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan }) });
      const payment = await checkout.json();
      if (checkout.ok && payment.url) { window.location.assign(payment.url); return; }
      setError(payment.error || "Conta criada. Não foi possível abrir o pagamento; tente novamente em Assinatura.");
    } else {
      router.push("/app");
    }
    setLoading(false);
  }

  return <main className="auth-shell"><Link href="/" className="auth-back"><ArrowLeft size={15}/> Voltar ao início</Link><section className="auth-panel"><div className="auth-brand"><Link className="landing-brand" href="/"><span><Sparkles size={20}/></span><strong>meu planner<em>2027</em></strong></Link></div><div className="auth-heading"><span className="landing-eyebrow">{register ? "COMECE SUA JORNADA" : "BEM-VINDO DE VOLTA"}</span><h1>{register ? "Crie seu espaço pessoal." : "Seu planner está esperando."}</h1><p>{register ? "Uma conta, seu ano inteiro e um caminho mais intencional." : "Entre para continuar organizando o que importa."}</p></div>{register && <div className="auth-plan-picker">{(Object.keys(PLANS) as PlanKey[]).map(key => <button type="button" key={key} className={plan === key ? "selected" : ""} onClick={() => setPlan(key)}><span>{PLANS[key].label}</span><strong>R$ {PLANS[key].amount / 100}</strong>{plan === key && <Check size={13}/>}</button>)}</div>}<form onSubmit={submit} className="auth-form">{register && <label><span>Seu nome</span><div><UserRound size={16}/><input name="name" autoComplete="name" minLength={2} maxLength={100} placeholder="Como podemos chamar você?" required/></div></label>}<label><span>E-mail</span><div><Mail size={16}/><input name="email" type="email" autoComplete="email" placeholder="voce@exemplo.com" required maxLength={255}/></div></label><label><span>Senha</span><div><LockKeyhole size={16}/><input name="password" type={showPassword ? "text" : "password"} autoComplete={register ? "new-password" : "current-password"} minLength={register ? 8 : 1} maxLength={72} placeholder={register ? "Mínimo de 8 caracteres" : "Sua senha"} required/><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}>{showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}</button></div></label>{error && <p className="auth-error" role="alert">{error}</p>}<button className="button landing-primary auth-submit" disabled={loading}>{loading ? "Aguarde…" : register ? "Criar conta e pagar com Pix" : "Entrar no meu planner"}{!loading && <ArrowRight size={16}/>}</button><p className="auth-security"><LockKeyhole size={13}/> Pagamento confirmado com segurança pela administração.</p></form><p className="auth-switch">{register ? "Já tem uma conta?" : "Ainda não tem uma conta?"} <Link href={register ? "/entrar" : "/cadastro?plan=monthly"}>{register ? "Entrar" : "Criar meu planner"}</Link></p></section><aside className="auth-aside"><div className="auth-orb"/><span className="landing-eyebrow">SEU ANO, COM MAIS PRESENÇA</span><blockquote>“Quando você cuida do planejamento, sobra espaço para viver.”</blockquote><div className="auth-benefits"><span><Check size={14}/> Rotinas e metas flexíveis</span><span><Check size={14}/> Agenda e finanças integradas</span><span><Check size={14}/> Reflexões e balanços mensais</span></div></aside></main>;
}
