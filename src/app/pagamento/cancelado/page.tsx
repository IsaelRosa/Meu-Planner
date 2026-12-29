import Link from "next/link";
import { ArrowLeft, CreditCard } from "lucide-react";

export default function PaymentCanceledPage() {
  return <main className="payment-result"><span><CreditCard size={30}/></span><small>CHECKOUT CANCELADO</small><h1>Sem pressa. O seu espaço continua aqui.</h1><p>Nenhuma cobrança foi concluída. Você pode revisar os planos e tentar novamente quando quiser.</p><Link className="button landing-primary" href="/assinatura">Escolher um plano</Link><Link className="text-button" href="/"><ArrowLeft size={14}/> Voltar ao início</Link></main>;
}
