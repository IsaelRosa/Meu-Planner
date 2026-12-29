import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { subscriptions } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { stripeClient } from "@/lib/stripe";

export async function POST(request: Request) {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Sessão expirada." }, { status: 401 });
    const [subscription] = await db.select().from(subscriptions).where(eq(subscriptions.userId, user.id)).limit(1);
    if (!subscription?.stripeCustomerId) return NextResponse.json({ error: "Nenhuma assinatura encontrada." }, { status: 404 });
    const requestUrl = new URL(request.url);
    const origin = process.env.APP_URL || `${requestUrl.protocol}//${requestUrl.host}`;
    const session = await stripeClient().billingPortal.sessions.create({
      customer: subscription.stripeCustomerId,
      return_url: `${origin}/app#settings`,
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Billing portal failed", error);
    return NextResponse.json({ error: "Não foi possível abrir o gerenciamento da assinatura." }, { status: 503 });
  }
}
