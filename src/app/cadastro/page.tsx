import { redirect } from "next/navigation";
import { AuthScreen } from "@/components/auth-screen";
import { currentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  if (await currentUser()) redirect("/assinatura");
  return <AuthScreen mode="register" />;
}
