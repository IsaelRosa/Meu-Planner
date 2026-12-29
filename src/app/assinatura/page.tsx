import { redirect } from "next/navigation";
import { SubscriptionScreen } from "@/components/subscription-screen";
import { currentUser, hasActiveSubscription } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SubscriptionPage() {
  const user = await currentUser();
  if (!user) redirect("/entrar");
  if (await hasActiveSubscription(user.id)) redirect("/app");
  return <SubscriptionScreen name={user.name} />;
}
