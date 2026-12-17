import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { postOpening } from "@/app/admin/actions";
import { PostOpeningForm } from "./post-form";

export const metadata: Metadata = { title: "Openings" };
// Emails to every expert go out right after posting, inside this page's time limit.
export const maxDuration = 300;

type Row = {
  id: string;
  title: string;
  status: string;
  created_at: string;
  email_total: number;
  email_sent: number;
  email_note: string | null;
  contact: { email: string | null; phone: string | null } | null;
};

export default async function AdminOpenings() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data, error }, { count: experts }] = await Promise.all([
    supabase
      .from("openings")
      .select("id, title, status, created_at, email_total, email_sent, email_note, contact:opening_contacts(email, phone)")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("expert_profiles").select("profile_id", { count: "exact", head: true }).eq("membership_status", "active"),
  ]);
  const rows = (data ?? []) as unknown as Row[];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Openings</h1>
        <p className="text-sm text-muted">
          Post a requirement for paid experts. It shows in their app with a red dot, and goes to their email. Experts contact the email and phone you give directly.
        </p>
      </div>

      <section className="max-w-3xl rounded-card border border-line bg-white p-6 shadow-card">
        <h2 className="mb-4 text-lg font-semibold">New opening</h2>
        <PostOpeningForm action={postOpening} experts={experts ?? 0} />
      </section>

      {error && <p className="text-sm text-danger">{error.message}</p>}
      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-card border border-line bg-white shadow-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-line text-xs text-muted uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Posted</th>
                <th className="px-4 py-3 font-semibold">Opening</th>
                <th className="px-4 py-3 font-semibold">Emailed</th>
                <th className="px-4 py-3 font-semibold">Contact</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">
                    {new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/admin/openings/${r.id}`} className="font-semibold text-brand hover:underline">
                      {r.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {r.email_total ? `${r.email_sent} of ${r.email_total}` : "—"}
                    {r.email_note && <span className="block text-xs text-warn">Stopped</span>}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {r.contact ? (
                      <>
                        {r.contact.email && <span className="block">{r.contact.email}</span>}
                        {r.contact.phone && <span className="block">{r.contact.phone}</span>}
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={r.status === "open" ? "success" : "neutral"}>{r.status === "open" ? "Open" : "Closed"}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
