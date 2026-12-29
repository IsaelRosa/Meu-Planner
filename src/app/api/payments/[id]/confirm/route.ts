import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, ensureDatabaseSchema } from "@/db";
import { paymentRequests } from "@/db/schema";
import { currentUser } from "@/lib/auth";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sessão expirada." }, { status: 401 });
  const { id } = await params;
  await ensureDatabaseSchema();
  const [result] = await db.update(paymentRequests).set({ status: "paid" }).where(and(eq(paymentRequests.id, id), eq(paymentRequests.userId, user.id), eq(paymentRequests.status, "pending")));
  if (result.affectedRows !== 1) return NextResponse.json({ error: "Solicitação indisponível." }, { status: 409 });
  return NextResponse.json({ ok: true });
}
