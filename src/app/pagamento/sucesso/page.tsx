import Link from "next/link";
import { Check, Sparkles } from "lucide-react";

export default function PaymentSuccessPage() {
  return <main className="payment-result"><span><Check size={30}/></span><small><Sparkles size={13}/> PAGAMENTO RECEBIDO</small><h1>Seu ano novo já começou.</h1><p>Estamos confirmando a assinatura com o Stripe. Assim que a confirmação chegar, seu planner estará liberado.</p><Link className="button landing-primary" href="/app">Abrir meu planner</Link><Link className="text-button" href="/assinatura">Se ainda não abrir, revise o plano</Link></main>;
}
