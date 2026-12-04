import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin overview" };

export default async function AdminOverview() {
  const supabase = await createClient();
  const count = (q: PromiseLike<{ count: number | null }>) => q.then((r) => r.count ?? 0);

  const [experts, verifiedExperts, suspended, institutions, pending, openReports] = await Promise.all([
    count(supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "expert")),
    count(supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "expert").eq("is_verified", true)),
    count(supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "suspended")),
    count(supabase.from("institutions").select("id", { count: "exact", head: true }).eq("status", "verified")),
    count(supabase.from("institutions").select("id", { count: "exact", head: true }).eq("status", "pending")),
    count(supabase.from("reports").select("id", { count: "exact", head: true }).eq("status", "open")),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-bold tracking-tight">Overview</h1>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Needs action</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <ActionCard href="/admin/institutions" label="Institutions to verify" value={pending} />
          <ActionCard href="/admin/reports" label="Open reports" value={openReports} />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Network</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Experts" value={experts} />
          <Stat label="Verified experts (blue tick)" value={verifiedExperts} />
          <Stat label="Verified institutions" value={institutions} />
          <Stat label="Suspended accounts" value={suspended} />
        </div>
      </section>
    </div>
  );
}

function ActionCard({ href, label, value }: { href: string; label: string; value: number }) {
  return (
    <Link
      href={href}
      className={`flex items-center justify-between rounded-card border bg-white p-5 shadow-card transition-colors hover:border-line-strong ${
        value > 0 ? "border-warn/40" : "border-line"
      }`}
    >
      <div className="flex flex-col gap-1">
        <span className="text-sm text-muted">{label}</span>
        <span className="text-3xl font-bold tabular-nums">{value}</span>
      </div>
      <span className="text-sm font-semibold text-brand">Review →</span>
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-1 rounded-card border border-line bg-white p-5 shadow-card">
      <span className="text-sm text-muted">{label}</span>
      <span className="text-3xl font-bold tabular-nums">{value.toLocaleString("en-IN")}</span>
    </div>
  );
}
