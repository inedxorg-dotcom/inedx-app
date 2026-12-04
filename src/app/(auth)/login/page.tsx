import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { getSession, homePathFor } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { user, profile } = await getSession();
  if (user) redirect(homePathFor(profile));

  const { error } = await searchParams;

  return (
    <>
      {error && (
        <div role="alert" className="mb-6 rounded-lg border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger">
          Sign-in didn&apos;t complete. Please try again.
        </div>
      )}
      <AuthForm mode="login" />
    </>
  );
}
