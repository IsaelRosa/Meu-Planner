import { desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, ensureDatabaseSchema } from "@/db";
import { paymentRequests, users } from "@/db/schema";
import { currentAdmin } from "@/lib/admin";
import { currentUser } from "@/lib/auth";
import { AdminPayments } from "@/components/admin-payments";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await currentUser();
  if (!user) redirect("/entrar");
  const admin = await currentAdmin();
  if (!admin) redirect("/assinatura");
  await ensureDatabaseSchema();
  const payments = await db.select({
    id: paymentRequests.id,
    name: users.name,
    email: users.email,
    plan: paymentRequests.plan,
    amount: paymentRequests.amount,
    status: paymentRequests.status,
    createdAt: paymentRequests.createdAt,
    reviewedAt: paymentRequests.reviewedAt,
  }).from(paymentRequests).innerJoin(users, eq(paymentRequests.userId, users.id)).orderBy(desc(paymentRequests.createdAt)).limit(100);
  return <AdminPayments payments={payments.map(payment => ({
    ...payment,
    createdAt: payment.createdAt.toISOString(),
    reviewedAt: payment.reviewedAt?.toISOString() ?? null,
  }))} />;
}
