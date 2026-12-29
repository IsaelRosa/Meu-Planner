import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { plannerSpaces } from "@/db/schema";
import { currentUser, hasActiveSubscription } from "@/lib/auth";
import { initialState } from "@/lib/planner";
import { plannerSchema } from "@/lib/validation";
import { z } from "zod";
export const dynamic = "force-dynamic";
const validId = (id?: string) => !!id && /^[0-9a-f-]{36}$/i.test(id);
const headers = { "Cache-Control": "private, no-store" };
export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Entre na sua conta para abrir o planner." }, { status: 401 });
    if (!await hasActiveSubscription(user.id)) return NextResponse.json({ error: "Ative um plano para acessar seu planner." }, { status: 402 });
    const existing = await db.select().from(plannerSpaces).where(eq(plannerSpaces.userId, user.id)).limit(1);
    let row = existing[0];
    if (!row) {
      const id = randomUUID();
      const document = initialState();
      const updatedAt = new Date();
      await db.insert(plannerSpaces).values({ id, userId: user.id, document, updatedAt });
      row = { id, userId: user.id, document, updatedAt, version: 0 };
    }
    return NextResponse.json({ document: row.document, version: row.version, workspaceId: row.id, updatedAt: row.updatedAt }, { headers });
  } catch (error) {
    console.error("Planner read failed", error);
    return NextResponse.json({ error: "Não foi possível abrir seu planner. Tente novamente." }, { status: 503, headers });
  }
}
export async function PUT(request: NextRequest) {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Entre na sua conta para salvar." }, { status: 401, headers });
    if (!await hasActiveSubscription(user.id)) return NextResponse.json({ error: "Seu plano precisa estar ativo para salvar." }, { status: 402, headers });
    const origin = request.headers.get("origin");
    const allowedHosts = [request.headers.get("host"), request.headers.get("x-forwarded-host")?.split(",")[0].trim(), request.nextUrl.host];
    if (origin && !allowedHosts.includes(new URL(origin).host)) return NextResponse.json({ error: "Origem não autorizada." }, { status: 403 });
    const [space] = await db.select({ id: plannerSpaces.id }).from(plannerSpaces).where(eq(plannerSpaces.userId, user.id)).limit(1);
    const id = space?.id;
    if (!validId(id)) return NextResponse.json({ error: "Abra o planner antes de salvar." }, { status: 401 });
    if (Number(request.headers.get("content-length") || 0) > 15_000_000) return NextResponse.json({ error: "O backup excede o limite de 15 MB." }, { status: 413 });
    const raw = await request.text();
    if (raw.length > 15_000_000) return NextResponse.json({ error: "Arquivo muito grande." }, { status: 413 });
    const parsed = z.object({ version: z.number().int().nonnegative(), document: plannerSchema }).safeParse(JSON.parse(raw));
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
    const version = parsed.data.version + 1;
    const updatedAt = new Date();
    const [result] = await db.update(plannerSpaces).set({ document: parsed.data.document, version, updatedAt }).where(and(eq(plannerSpaces.id, id), eq(plannerSpaces.userId, user.id), eq(plannerSpaces.version, parsed.data.version)));
    if (result.affectedRows !== 1) return NextResponse.json({ error: "Seu planner mudou em outra aba. Exporte um backup local e recarregue antes de continuar." }, { status: 409 });
    const saved = { version, updatedAt };
    return NextResponse.json(saved, { headers });
  } catch (error) {
    console.error("Planner save failed", error);
    return NextResponse.json({ error: "Não foi possível salvar no banco. Seus dados continuam na cópia de recuperação deste navegador." }, { status: 503 });
  }
}
