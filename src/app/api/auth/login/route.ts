import { compare } from "bcryptjs";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { ensureDatabaseSchema } from "@/db";
import { users } from "@/db/schema";
import { createSession, isSecureRequest } from "@/lib/auth";

const loginSchema = z.object({
  email: z.email().max(255).transform(value => value.trim().toLowerCase()),
  password: z.string().min(1).max(72),
});

export async function POST(request: Request) {
  try {
    await ensureDatabaseSchema();
    const parsed = loginSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Informe um e-mail e senha válidos." }, { status: 400 });
    const [user] = await db.select().from(users).where(eq(users.email, parsed.data.email)).limit(1);
    const valid = user && await compare(parsed.data.password, user.passwordHash);
    if (!valid) return NextResponse.json({ error: "E-mail ou senha incorretos." }, { status: 401 });
    await createSession(user.id, isSecureRequest(request));
    const admin = user.email.toLowerCase() === process.env.ADMIN_EMAIL?.trim().toLowerCase();
    return NextResponse.json({ ok: true, admin });
  } catch (error) {
    console.error("Login failed", error);
    return NextResponse.json({ error: "Não foi possível entrar agora." }, { status: 503 });
  }
}
