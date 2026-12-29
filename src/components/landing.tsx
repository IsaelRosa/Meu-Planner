import Link from "next/link";
import { ArrowRight, CalendarDays, Check, CircleDollarSign, Heart, LockKeyhole, Sparkles, Target, WalletCards } from "lucide-react";
import { PLANS, type PlanKey } from "@/lib/plans";

const features = [
  { icon: CalendarDays, title: "Rotina que respira", text: "Organize atividades diárias, metas semanais e recorrências mensais com progresso real." },
  { icon: Target, title: "Todas as áreas da vida", text: "Saúde, família, estudos, projetos, fé e objetivos reunidos em um só espaço." },
  { icon: WalletCards, title: "Finanças com clareza", text: "Acompanhe receitas, despesas, parcelas e reservas sem perder a visão do ano." },
  { icon: Heart, title: "Reflexão com propósito", text: "Balanços mensais ajudam você a reconhecer avanços e ajustar o caminho." },
];

export function LandingPage() {
  return <main className="landing">
    <nav className="landing-nav" aria-label="Navegação principal">
      <Link className="landing-brand" href="/"><span><Sparkles size={20}/></span><strong>meu planner<em>2027</em></strong></Link>
      <div className="landing-nav-links"><a href="#recursos">Recursos</a><a href="#planos">Planos</a></div>
      <div className="landing-nav-actions"><Link href="/entrar" className="landing-login">Entrar</Link><Link href="/cadastro?plan=monthly" className="button landing-primary">Começar agora <ArrowRight size={15}/></Link></div>
    </nav>

    <section className="landing-hero">
      <div className="hero-glow hero-glow-one"/><div className="hero-glow hero-glow-two"/>
      <div className="hero-copy"><span className="landing-eyebrow"><Sparkles size={13}/> ORGANIZE 2027 COM INTENÇÃO</span><h1>Uma vida inteira.<br/><em>Um planner para cuidar dela.</em></h1><p>Rotina, metas, agenda, finanças e reflexões em um espaço pessoal, bonito e simples — feito para transformar intenção em constância.</p><div className="hero-actions"><a className="button landing-primary" href="#planos">Escolher meu plano <ArrowRight size={16}/></a><a className="button landing-ghost" href="#recursos">Conhecer o planner</a></div><div className="hero-proof"><span><Check size={14}/> Dados privados por conta</span><span><Check size={14}/> Acesso em qualquer dispositivo</span><span><Check size={14}/> Cancelamento pelo Stripe</span></div></div>
      <div className="hero-preview" aria-label="Prévia do Meu Planner"><div className="preview-top"><span/><span/><span/><small>SEU 2027</small></div><div className="preview-body"><aside><b>MP</b><i/><i/><i/><i/></aside><div className="preview-content"><div className="preview-greeting"><span>BOM DIA, BIA</span><strong>O que importa hoje?</strong></div><div className="preview-metrics"><div><CalendarDays size={15}/><strong>8</strong><small>atividade(s)</small></div><div><Target size={15}/><strong>72%</strong><small>consistência</small></div><div><CircleDollarSign size={15}/><strong>R$ 1.840</strong><small>saldo estimado</small></div></div><div className="preview-card"><div><small>MINHA ROTINA</small><b>Pequenos passos, todos os dias.</b></div><p><span className="checked"><Check size={11}/></span>Leitura da manhã <em>Diária</em></p><p><span className="checked"><Check size={11}/></span>Movimento e corrida <em>3/4 semana</em></p><p><span/>Planejar a próxima semana <em>2/3 mês</em></p></div><div className="preview-quote"><Sparkles size={16}/><span>“A vida floresce quando há espaço para o que importa.”</span></div></div></div></div>
    </section>

    <section className="landing-section" id="recursos"><div className="section-intro"><span className="landing-eyebrow">MAIS CLAREZA, MENOS PRESSA</span><h2>O que importa fica visível.</h2><p>Não é sobre preencher todos os espaços. É sobre enxergar sua vida com gentileza e agir com mais propósito.</p></div><div className="feature-grid">{features.map(({ icon: Icon, title, text }) => <article key={title}><span><Icon size={22}/></span><h3>{title}</h3><p>{text}</p></article>)}</div></section>

    <section className="landing-section planner-story"><div><span className="landing-eyebrow">UM ESPAÇO REALMENTE SEU</span><h2>Planeje o ano.<br/>Acompanhe a sua história.</h2><p>Personalize categorias, defina quantas vezes deseja realizar cada hábito na semana ou no mês e acompanhe o progresso ocorrência por ocorrência.</p><ul><li><Check size={15}/> Conta individual e dados separados por usuário</li><li><Check size={15}/> Backup, recuperação local e sincronização segura</li><li><Check size={15}/> Agenda, projetos, metas, leituras e finanças</li></ul></div><div className="story-card"><LockKeyhole size={28}/><strong>Seu espaço. Seus dados.</strong><p>Cada conta recebe seu próprio planner. A autenticação protege o acesso e as senhas são armazenadas com hash.</p><div><span><i>2027</i><b>Seu ano</b></span><span><i>∞</i><b>Possibilidades</b></span></div></div></section>

    <section className="landing-section pricing-section" id="planos"><div className="section-intro"><span className="landing-eyebrow">ESCOLHA SEU RITMO</span><h2>Invista em um ano com propósito.</h2><p>Todos os planos incluem o planner completo. Quanto maior o período, maior a economia.</p></div><div className="pricing-grid">{(Object.keys(PLANS) as PlanKey[]).map(key => {
      const plan = PLANS[key]; const featured = key === "annual";
      return <article className={featured ? "featured" : ""} key={key}>{featured && <span className="popular">MAIS ECONÔMICO</span>}<small>{plan.label}</small><h3>R$ {String(plan.amount / 100).replace(".", ",")}<span>/{key === "monthly" ? "mês" : key === "semester" ? "6 meses" : "ano"}</span></h3><p>{plan.description}</p><ul><li><Check size={14}/> Planner completo</li><li><Check size={14}/> Todas as categorias e relatórios</li><li><Check size={14}/> Dados sincronizados e backup</li><li><Check size={14}/> Pagamento seguro pelo Stripe</li></ul><Link href={`/cadastro?plan=${key}`} className={`button ${featured ? "landing-primary" : "landing-plan-button"}`}>Escolher {plan.label.toLowerCase()} <ArrowRight size={15}/></Link></article>;
    })}</div><p className="pricing-note">Renovação conforme o período escolhido. Você pode cancelar e gerenciar a assinatura no portal seguro do Stripe.</p></section>

    <section className="landing-cta"><span><Sparkles size={24}/></span><h2>Seu próximo ano começa com um passo.</h2><p>Crie sua conta, escolha seu plano e organize aquilo que merece presença.</p><Link href="/cadastro?plan=annual" className="button landing-primary">Criar meu planner <ArrowRight size={16}/></Link></section>
    <footer className="landing-footer"><Link className="landing-brand" href="/"><span><Sparkles size={18}/></span><strong>meu planner<em>2027</em></strong></Link><p>Planeje com intenção. Viva com presença.</p><small>© 2026 Meu Planner 2027</small></footer>
  </main>;
}
