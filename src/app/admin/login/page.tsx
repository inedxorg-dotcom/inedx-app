import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";
import { AdminLoginForm } from "./admin-login-form";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-navy px-5 py-10">
      <div className="flex w-full max-w-[400px] flex-col gap-7 rounded-2xl bg-white p-8 shadow-xl">
        <div className="flex flex-col gap-4">
          <Logo height={26} />
          <div>
            <h1 className="text-xl font-bold tracking-tight">Admin console</h1>
            <p className="mt-1 text-sm text-muted">Restricted to the InEdX team.</p>
          </div>
        </div>
        <AdminLoginForm />
      </div>
    </main>
  );
}
