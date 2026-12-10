import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/brand/logo";
import { AdminNav } from "@/components/admin/admin-nav";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireAdmin();
  const supabase = await createClient();

  const [{ count: pendingInstitutions }, { count: openReports }, { count: pendingDirectory }] = await Promise.all([
    supabase.from("institutions").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("reports").select("id", { count: "exact", head: true }).eq("status", "open"),
    supabase.from("directory").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas lg:flex-row">
      <aside className="flex flex-col gap-6 bg-navy px-4 py-5 lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:py-6">
        <div className="flex items-center gap-2">
          <span className="inline-flex rounded-lg bg-white px-2.5 py-1.5">
            <Logo height={22} />
          </span>
          <span className="rounded-full border border-white/25 px-2 py-0.5 text-[11px] font-semibold text-white/80">
            Admin
          </span>
        </div>
        <AdminNav counts={{ institutions: pendingInstitutions ?? 0, reports: openReports ?? 0, directory: pendingDirectory ?? 0 }} />
        <div className="mt-auto hidden flex-col gap-2 border-t border-white/10 pt-4 lg:flex">
          <p className="truncate text-xs text-white/60">{profile.email}</p>
          <a href="/admin/account" className="text-sm font-medium text-white/80 hover:text-white">Change password</a>
          <form action="/auth/signout?to=admin" method="post">
            <button className="text-sm font-medium text-white/80 hover:text-white">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">{children}</main>
    </div>
  );
}
