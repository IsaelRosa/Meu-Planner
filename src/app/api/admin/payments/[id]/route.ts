import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db, ensureDatabaseSchema } from "@/db";
import { paymentRequests, subscriptions } from "@/db/schema";
import { currentAdmin } from "@/lib/admin";

const actionSchema = z.object({ action: z.enum(["approve", "reject"]) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Acesso administrativo não autorizado." }, { status: 403 });
  const parsed = actionSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
  const { id } = await params;
  await ensureDatabaseSchema();
  const [payment] = await db.select().from(paymentRequests).where(eq(paymentRequests.id, id)).limit(1);
  if (!payment || payment.status !== "paid") return NextResponse.json({ error: "Este pagamento não está aguardando aprovação." }, { status: 409 });
  const approved = parsed.data.action === "approve";
  await db.transaction(async tx => {
    await tx.update(paymentRequests).set({
      status: approved ? "approved" : "rejected",
      reviewedAt: new Date(),
      reviewedBy: admin.email,
    }).where(eq(paymentRequests.id, id));
    if (approved) {
      const months = payment.plan === "monthly" ? 1 : payment.plan === "semester" ? 6 : 12;
      const periodEnd = new Date();
      periodEnd.setMonth(periodEnd.getMonth() + months);
      await tx.insert(subscriptions).values({
        id: `pix_${payment.id}`,
        userId: payment.userId,
        stripeCustomerId: null,
        status: "active",
        plan: payment.plan,
        currentPeriodEnd: periodEnd,
        updatedAt: new Date(),
      }).onDuplicateKeyUpdate({
        set: { status: "active", plan: payment.plan, currentPeriodEnd: periodEnd, updatedAt: new Date() },
      });
    }
  });
  return NextResponse.json({ ok: true, id: randomUUID() });
}
