import { hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { ensureDatabaseSchema } from "@/db";
import { users } from "@/db/schema";
import { createAccount, createSession, isSecureRequest } from "@/lib/auth";
import { isPlanKey } from "@/lib/plans";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().max(255).transform(value => value.trim().toLowerCase()),
  password: z.string().min(8).max(72),
  plan: z.string().refine(isPlanKey),
});

export async function POST(request: Request) {
  try {
    await ensureDatabaseSchema();
    const parsed = registerSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Confira seu nome, e-mail, senha (mínimo de 8 caracteres) e plano." }, { status: 400 });
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, parsed.data.email)).limit(1);
    if (existing) return NextResponse.json({ error: "Já existe uma conta com este e-mail." }, { status: 409 });
    const userId = await createAccount(parsed.data.name, parsed.data.email, await hash(parsed.data.password, 12));
    await createSession(userId, isSecureRequest(request));
    const admin = parsed.data.email === process.env.ADMIN_EMAIL?.trim().toLowerCase();
    return NextResponse.json({ ok: true, plan: parsed.data.plan, admin }, { status: 201 });
  } catch (error) {
    console.error("Registration failed", error);
    return NextResponse.json({ error: "Não foi possível criar sua conta." }, { status: 503 });
  }
}
