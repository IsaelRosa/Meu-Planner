import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { plannerSpaces } from "@/db/schema";
import { initialState } from "@/lib/planner";
import { plannerSchema } from "@/lib/validation";
import { z } from "zod";
export const dynamic = "force-dynamic";
const COOKIE = "meu_planner_workspace";
const validId = (id?: string) => !!id && /^[0-9a-f-]{36}$/i.test(id);
const headers = { "Cache-Control": "private, no-store" };
export async function GET(request: NextRequest) {
  try {
    let id = request.cookies.get(COOKIE)?.value;
    const existing = validId(id) ? await db.select().from(plannerSpaces).where(eq(plannerSpaces.id, id!)).limit(1) : [];
    let row = existing[0];
    if (!row) {
      id = randomUUID();
      const document = initialState();
      const updatedAt = new Date();
      await db.insert(plannerSpaces).values({ id, document, updatedAt });
      row = { id, document, updatedAt, version: 0 };
    }
    const response = NextResponse.json({ document: row.document, version: row.version, workspaceId: row.id, updatedAt: row.updatedAt }, { headers });
    response.cookies.set(COOKIE, row.id, { httpOnly: true, sameSite: "strict", secure: request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto")?.split(",")[0].trim() === "https", path: "/", maxAge: 60 * 60 * 24 * 365 * 3 });
    return response;
  } catch (error) {
    console.error("Planner read failed", error);
    return NextResponse.json({ error: "Não foi possível abrir seu planner. Tente novamente." }, { status: 503, headers });
  }
}
export async function PUT(request: NextRequest) {
  try {
    const origin = request.headers.get("origin");
    const allowedHosts = [request.headers.get("host"), request.headers.get("x-forwarded-host")?.split(",")[0].trim(), request.nextUrl.host];
    if (origin && !allowedHosts.includes(new URL(origin).host)) return NextResponse.json({ error: "Origem não autorizada." }, { status: 403 });
    const id = request.cookies.get(COOKIE)?.value;
    if (!validId(id)) return NextResponse.json({ error: "Abra o planner antes de salvar." }, { status: 401 });
    if (Number(request.headers.get("content-length") || 0) > 15_000_000) return NextResponse.json({ error: "O backup excede o limite de 15 MB." }, { status: 413 });
    const raw = await request.text();
    if (raw.length > 15_000_000) return NextResponse.json({ error: "Arquivo muito grande." }, { status: 413 });
    const parsed = z.object({ version: z.number().int().nonnegative(), document: plannerSchema }).safeParse(JSON.parse(raw));
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
    const version = parsed.data.version + 1;
    const updatedAt = new Date();
    const [result] = await db.update(plannerSpaces).set({ document: parsed.data.document, version, updatedAt }).where(and(eq(plannerSpaces.id, id!), eq(plannerSpaces.version, parsed.data.version)));
    if (result.affectedRows !== 1) return NextResponse.json({ error: "Seu planner mudou em outra aba. Exporte um backup local e recarregue antes de continuar." }, { status: 409 });
    const saved = { version, updatedAt };
    return NextResponse.json(saved, { headers });
  } catch (error) {
    console.error("Planner save failed", error);
    return NextResponse.json({ error: "Não foi possível salvar no banco. Seus dados continuam na cópia de recuperação deste navegador." }, { status: 503 });
  }
}
