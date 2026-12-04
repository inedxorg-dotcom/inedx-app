import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Payments" };

type Row = {
  id: string;
  amount_paise: number;
  status: "created" | "paid" | "failed";
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  receipt_no: string | null;
  created_at: string;
  paid_at: string | null;
  profile: { email: string; full_name: string | null } | null;
};

export default async function PaymentsPage() {
  const supabase = await createClient();
  const [{ data, error }, { data: paidRows }] = await Promise.all([
    supabase
      .from("payments")
      .select("id, amount_paise, status, razorpay_order_id, razorpay_payment_id, receipt_no, created_at, paid_at, profile:profiles!payments_profile_id_fkey(email, full_name)")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("payments").select("amount_paise").eq("status", "paid"),
  ]);
  const rows = (data ?? []) as unknown as Row[];
  const total = (paidRows ?? []).reduce((s, r) => s + (r.amount_paise as number), 0) / 100;
  const inr = (n: number) => n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight">Payments</h1>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1 rounded-card border border-line bg-white p-5 shadow-card">
          <span className="text-sm text-muted">Collected</span>
          <span className="text-3xl font-bold tabular-nums">{inr(total)}</span>
        </div>
        <div className="flex flex-col gap-1 rounded-card border border-line bg-white p-5 shadow-card">
          <span className="text-sm text-muted">Paid memberships</span>
          <span className="text-3xl font-bold tabular-nums">{(paidRows ?? []).length}</span>
        </div>
      </div>

      {error && <p className="text-sm text-danger">{error.message}</p>}

      <div className="overflow-x-auto rounded-card border border-line bg-white shadow-card">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-canvas text-left text-xs text-muted">
            <tr>
              <th className="px-5 py-3 font-semibold">When</th>
              <th className="px-3 py-3 font-semibold">Member</th>
              <th className="px-3 py-3 font-semibold">Amount</th>
              <th className="px-3 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 font-semibold">Receipt / Razorpay</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-muted">No payments yet.</td>
              </tr>
            )}
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-line align-top">
                <td className="whitespace-nowrap px-5 py-3 text-muted">
                  {new Date(p.paid_at ?? p.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                </td>
                <td className="px-3 py-3">
                  <span className="font-medium text-ink">{p.profile?.full_name || "—"}</span>
                  <span className="block text-xs text-muted">{p.profile?.email ?? "Deleted account"}</span>
                </td>
                <td className="px-3 py-3 tabular-nums">{inr(p.amount_paise / 100)}</td>
                <td className="px-3 py-3">
                  {p.status === "paid" ? <Badge tone="success">Paid</Badge> : p.status === "failed" ? <Badge tone="danger">Failed</Badge> : <Badge>Started</Badge>}
                </td>
                <td className="px-5 py-3 font-mono text-xs text-muted">
                  {p.receipt_no && <span className="block text-ink">{p.receipt_no}</span>}
                  {p.razorpay_payment_id ?? p.razorpay_order_id}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">&quot;Started&quot; means the person opened the payment window but didn&apos;t finish.</p>
    </div>
  );
}
