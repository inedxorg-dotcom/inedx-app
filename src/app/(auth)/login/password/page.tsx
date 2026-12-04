import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PasswordLoginForm } from "@/components/auth/password-login-form";
import { getSession, homePathFor } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in with password", robots: { index: false, follow: false } };

export default async function PasswordLoginPage() {
  const { user, profile } = await getSession();
  if (user) redirect(homePathFor(profile));
  return <PasswordLoginForm />;
}
