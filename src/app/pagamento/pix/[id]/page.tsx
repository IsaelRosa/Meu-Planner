import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { db, ensureDatabaseSchema } from "@/db";
import { paymentRequests } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { PLANS, isPlanKey } from "@/lib/plans";
import { pixQrDataUrl } from "@/lib/pix";
import { PixPayment } from "@/components/pix-payment";

export const dynamic = "force-dynamic";

export default async function PixPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/entrar");
  const { id } = await params;
  await ensureDatabaseSchema();
  const [payment] = await db.select().from(paymentRequests).where(eq(paymentRequests.id, id)).limit(1);
  if (!payment || payment.userId !== user.id || !isPlanKey(payment.plan)) notFound();
  return <PixPayment
    id={payment.id}
    status={payment.status}
    payload={payment.pixPayload}
    qrCode={await pixQrDataUrl(payment.pixPayload)}
    amount={payment.amount}
    plan={PLANS[payment.plan].label}
  />;
}
