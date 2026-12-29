import { AuthScreen } from "@/components/auth-screen";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return <AuthScreen mode="login" />;
}
