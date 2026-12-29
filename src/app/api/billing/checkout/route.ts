import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { PLANS, isPlanKey } from "@/lib/plans";
import { stripeClient } from "@/lib/stripe";
import { db, ensureDatabaseSchema } from "@/db";
import { paymentRequests } from "@/db/schema";
import { randomUUID } from "node:crypto";
import { createPixPayload } from "@/lib/pix";

const checkoutSchema = z.object({ plan: z.string().refine(isPlanKey) });

export async function POST(request: Request) {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Entre na sua conta antes de escolher um plano." }, { status: 401 });
    const parsed = checkoutSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Plano inválido." }, { status: 400 });
    const plan = PLANS[parsed.data.plan];
    if (!process.env.STRIPE_SECRET_KEY) {
      await ensureDatabaseSchema();
      const id = randomUUID();
      const pixPayload = createPixPayload(plan.amount, id);
      await db.insert(paymentRequests).values({
        id,
        userId: user.id,
        plan: parsed.data.plan,
        amount: plan.amount,
        pixPayload,
      });
      return NextResponse.json({ url: `/pagamento/pix/${id}`, method: "pix" });
    }
    const requestUrl = new URL(request.url);
    const origin = process.env.APP_URL || `${requestUrl.protocol}//${requestUrl.host}`;
    const session = await stripeClient().checkout.sessions.create({
      mode: "subscription",
      customer_email: user.email,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "brl",
          unit_amount: plan.amount,
          product_data: { name: `Meu Planner 2027 — ${plan.label}` },
          recurring: { interval: "month", interval_count: plan.intervalCount },
        },
      }],
      metadata: { userId: user.id, plan: parsed.data.plan },
      subscription_data: { metadata: { userId: user.id, plan: parsed.data.plan } },
      success_url: `${origin}/pagamento/sucesso?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/pagamento/cancelado`,
      allow_promotion_codes: true,
      locale: "pt-BR",
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Checkout failed", error);
    return NextResponse.json({ error: "Não foi possível abrir o pagamento seguro." }, { status: 503 });
  }
}
