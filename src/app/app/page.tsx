import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PlannerApplication from "@/components/planner/app";
import { currentUser, hasActiveSubscription } from "@/lib/auth";
import { currentAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function PlannerPage() {
  const user = await currentUser();
  if (!user) redirect("/entrar");
  if (await currentAdmin()) redirect("/admin");
  if (!await hasActiveSubscription(user.id)) redirect("/assinatura");
  return <PlannerApplication />;
}
