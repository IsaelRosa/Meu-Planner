import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { db, ensureDatabaseSchema } from "@/db";
import { sessions, subscriptions, users } from "@/db/schema";
import { initialState } from "@/lib/planner";
import { plannerSpaces } from "@/db/schema";

export const SESSION_COOKIE = "meu_planner_session";

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function currentUser() {
  await ensureDatabaseSchema();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHash(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return row ?? null;
}

export async function hasActiveSubscription(userId: string) {
  await ensureDatabaseSchema();
  const [subscription] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .limit(1);
  if (!subscription) return false;
  return (subscription.status === "active" || subscription.status === "trialing")
    && (!subscription.currentPeriodEnd || subscription.currentPeriodEnd > new Date());
}

export async function createSession(userId: string, secure: boolean) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await db.insert(sessions).values({ tokenHash: tokenHash(token), userId, expiresAt });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    expires: expiresAt,
  });
}

export async function deleteSession() {
  await ensureDatabaseSchema();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash(token)));
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function createAccount(name: string, email: string, passwordHash: string) {
  const id = randomUUID();
  const document = initialState();
  document.profile.name = name;
  await db.transaction(async tx => {
    await tx.insert(users).values({ id, name, email, passwordHash });
    await tx.insert(plannerSpaces).values({ id: randomUUID(), userId: id, document });
  });
  return id;
}

export function isSecureRequest(request: Request) {
  return request.url.startsWith("https://")
    || request.headers.get("x-forwarded-proto")?.split(",")[0].trim() === "https";
}
