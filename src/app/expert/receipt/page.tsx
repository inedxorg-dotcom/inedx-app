import type { Metadata } from "next";
import { SITE } from "@/lib/site";
import { requireExpert } from "@/lib/expert";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/brand/logo";
import { PrintButton } from "@/components/expert/print-button";

export const metadata: Metadata = { title: "Receipt" };

type Payment = {
  receipt_no: string | null;
  amount_paise: number;
  currency: string;
  razorpay_payment_id: string | null;
  paid_at: string | null;
};

export default async function ReceiptPage() {
  const { profile } = await requireExpert();
  const supabase = await createClient();
  const { data } = await supabase
    .from("payments")
    .select("receipt_no, amount_paise, currency, razorpay_payment_id, paid_at")
    .eq("profile_id", profile.id)
    .eq("status", "paid")
    .order("paid_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const p = data as Payment | null;

  if (!p) {
    return (
      <p className="text-muted">
        No payment found. If you paid recently, refresh in a minute or write to support@inedx.org.
      </p>
    );
  }

  const amount = (p.amount_paise / 100).toLocaleString("en-IN", { style: "currency", currency: p.currency });
  const date = new Date(p.paid_at!).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Kolkata" });

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <div className="flex justify-end print:hidden">
        <PrintButton />
      </div>
      <article className="flex flex-col gap-6 rounded-card border border-line bg-white p-8 shadow-card print:border-0 print:shadow-none">
        <div className="flex items-start justify-between gap-4">
          <Logo height={26} />
          <div className="text-right">
            <p className="text-lg font-bold">Payment receipt</p>
            <p className="text-sm text-muted">{p.receipt_no}</p>
          </div>
        </div>
        <dl className="grid grid-cols-[140px_1fr] gap-y-2.5 text-[15px]">
          <dt className="text-muted">Received from</dt>
          <dd className="text-ink">
            {profile.full_name || "—"}
            <span className="block text-sm text-muted">{profile.email}</span>
          </dd>
          <dt className="text-muted">Date</dt>
          <dd className="text-ink">{date}</dd>
          <dt className="text-muted">Payment ID</dt>
          <dd className="font-mono text-sm text-ink">{p.razorpay_payment_id}</dd>
        </dl>
        <table className="w-full text-[15px]">
          <thead>
            <tr className="border-y border-line text-left text-sm text-muted">
              <th className="py-2 font-medium">Description</th>
              <th className="py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line">
              <td className="py-3">InEdX expert membership (one-time, lifetime)</td>
              <td className="py-3 text-right">{amount}</td>
            </tr>
            <tr>
              <td className="py-3 font-semibold">Total paid</td>
              <td className="py-3 text-right font-semibold">{amount}</td>
            </tr>
          </tbody>
        </table>
        <p className="text-xs leading-relaxed text-muted">
          Paid online via Razorpay. It may appear on your bank or UPI statement as &quot;{SITE.statementName}&quot;. This is a computer-generated receipt and needs no signature. Questions:
          support@inedx.org
        </p>
      </article>
    </div>
  );
}
