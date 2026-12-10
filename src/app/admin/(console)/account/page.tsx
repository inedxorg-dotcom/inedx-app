import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";
import { ChangePasswordForm } from "./change-password-form";

export const metadata: Metadata = { title: "My account" };

export default async function AdminAccountPage() {
  const profile = await requireAdmin();
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My account</h1>
        <p className="mt-1 text-sm text-muted">Signed in as {profile.email}</p>
      </div>

      <section className="flex flex-col gap-5 rounded-card border border-line bg-white p-6 shadow-card">
        <div>
          <h2 className="text-lg font-semibold">Change password</h2>
          <p className="mt-1 text-sm text-muted">
            Use this for the admin console. Your authenticator app stays the same, and Google sign-in keeps working.
          </p>
        </div>
        <ChangePasswordForm />
      </section>
    </div>
  );
}
