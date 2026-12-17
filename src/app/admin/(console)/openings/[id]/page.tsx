import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { Badge } from "@/components/ui/badge";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { resendOpeningEmails, setOpeningStatus } from "@/app/admin/actions";
import { OPENING_DISCLAIMER } from "@/lib/opening-format";

export const metadata: Metadata = { title: "Opening" };
export const maxDuration = 300;

const day = (s: string) =>
  new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export default async function AdminOpening({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ posted?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { posted } = await searchParams;
  const supabase = await createClient();
  const { data: o } = await supabase.from("openings").select("*").eq("id", id).maybeSingle();
  if (!o) notFound();

  const [{ data: contact }, { count: reads }] = await Promise.all([
    supabase.from("opening_contacts").select("email, phone").eq("opening_id", id).maybeSingle(),
    // Read counts are private to each expert, so the team's view uses the server key.
    createAdminClient().from("opening_reads").select("profile_id", { count: "exact", head: true }).eq("opening_id", id),
  ]);
  const emailing = o.email_total > 0 && o.email_sent < o.email_total && !o.email_note;

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div>
        <Link href="/admin/openings" className="text-sm font-medium text-brand">← All openings</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">{o.title}</h1>
          <Badge tone={o.status === "open" ? "success" : "neutral"}>{o.status === "open" ? "Open" : "Closed"}</Badge>
        </div>
        <p className="mt-1 text-sm text-muted">Posted {day(o.created_at)}</p>
      </div>

      {posted && (
        <p role="status" className="rounded-lg bg-success-soft px-4 py-3 text-sm text-ink">
          ✓ Posted. Experts can see it in the app now. Emails are going out in the background; refresh this page to see progress.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label="Emailed" value={o.email_total ? `${o.email_sent} of ${o.email_total}` : "Not emailed"} note={emailing ? "Sending…" : null} />
        <Stat label="Opened in the app" value={String(reads ?? 0)} />
      </div>

      {o.email_note && (
        <div className="flex flex-col gap-3 rounded-lg bg-warn-soft px-4 py-3 text-sm text-ink sm:flex-row sm:items-center sm:justify-between">
          <p>
            <strong>Emails stopped after {o.email_sent} of {o.email_total}.</strong> {o.email_note}
          </p>
          <ConfirmButton
            action={resendOpeningEmails}
            fields={{ openingId: o.id }}
            label="Send remaining"
            confirm="Send to the rest?"
            body="Only experts who haven't had this email yet will get it."
          />
        </div>
      )}

      <section className="rounded-card border border-line bg-white p-6 shadow-card">
        <h2 className="mb-3 text-lg font-semibold">Details</h2>
        <p className="text-[15px] leading-relaxed whitespace-pre-line text-ink-2">{o.body}</p>
      </section>

      <section className="rounded-card border border-line bg-white p-6 shadow-card">
        <h2 className="mb-3 text-lg font-semibold">Contact shown to paid experts</h2>
        {contact ? (
          <p className="flex flex-wrap gap-x-6 gap-y-1 text-[15px]">
            {contact.email && <a href={`mailto:${contact.email}`} className="text-brand">{contact.email}</a>}
            {contact.phone && <a href={`tel:${contact.phone}`} className="text-brand">{contact.phone}</a>}
          </p>
        ) : (
          <p className="text-sm text-muted">No separate contact (posted before contacts were added).</p>
        )}
        <p className="mt-3 text-sm text-muted">With the note: &ldquo;{OPENING_DISCLAIMER}&rdquo;</p>
      </section>

      <div>
        {o.status === "open" ? (
          <ConfirmButton
            action={setOpeningStatus}
            fields={{ openingId: o.id, status: "closed" }}
            label="Close opening"
            confirm="Close this opening?"
            body="Experts can still see it, marked closed, without the contact details."
            danger
          />
        ) : (
          <ConfirmButton action={setOpeningStatus} fields={{ openingId: o.id, status: "open" }} label="Open again" confirm="Open this opening again?" />
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string | null }) {
  return (
    <div className="rounded-card border border-line bg-white px-4 py-3 shadow-card">
      <p className="text-xs font-semibold text-muted uppercase">{label}</p>
      <p className="mt-1 text-xl font-bold tabular-nums text-ink">{value}</p>
      {note && <p className="text-xs text-brand">{note}</p>}
    </div>
  );
}
