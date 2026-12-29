import { currentUser } from "@/lib/auth";

export async function currentAdmin() {
  const user = await currentUser();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!user || !adminEmail || user.email.toLowerCase() !== adminEmail) return null;
  return user;
}
