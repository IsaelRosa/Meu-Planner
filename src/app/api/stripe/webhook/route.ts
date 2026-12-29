import { eq } from "drizzle-orm";
import Stripe from "stripe";
import { db, ensureDatabaseSchema } from "@/db";
import { subscriptions } from "@/db/schema";
import { stripeClient } from "@/lib/stripe";

function subscriptionPeriodEnd(subscription: Stripe.Subscription) {
  const ends = subscription.items.data.map(item => item.current_period_end);
  return ends.length ? new Date(Math.max(...ends) * 1000) : null;
}

async function syncSubscription(subscription: Stripe.Subscription) {
  const userId = subscription.metadata.userId;
  const plan = subscription.metadata.plan;
  if (!userId || !plan) return;
  const stripeCustomerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
  await db.insert(subscriptions).values({
    id: subscription.id,
    userId,
    stripeCustomerId,
    status: subscription.status,
    plan,
    currentPeriodEnd: subscriptionPeriodEnd(subscription),
    updatedAt: new Date(),
  }).onDuplicateKeyUpdate({
    set: {
      stripeCustomerId,
      status: subscription.status,
      plan,
      currentPeriodEnd: subscriptionPeriodEnd(subscription),
      updatedAt: new Date(),
    },
  });
}

export async function POST(request: Request) {
  try {
    await ensureDatabaseSchema();
    const signature = request.headers.get("stripe-signature");
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!signature || !secret) return new Response("Webhook não configurado.", { status: 503 });
    const event = stripeClient().webhooks.constructEvent(await request.text(), signature, secret);
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      if (session.subscription) {
        const subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
        await syncSubscription(await stripeClient().subscriptions.retrieve(subscriptionId));
      }
    } else if (event.type.startsWith("customer.subscription.")) {
      await syncSubscription(event.data.object as Stripe.Subscription);
    } else if (event.type === "invoice.payment_failed") {
      const invoice = event.data.object;
      const invoiceSubscription = invoice.parent?.subscription_details?.subscription;
      if (invoiceSubscription) {
        const subscriptionId = typeof invoiceSubscription === "string" ? invoiceSubscription : invoiceSubscription.id;
        await db.update(subscriptions).set({ status: "past_due", updatedAt: new Date() }).where(eq(subscriptions.id, subscriptionId));
      }
    }
    return Response.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook failed", error);
    return new Response("Assinatura inválida.", { status: 400 });
  }
}
