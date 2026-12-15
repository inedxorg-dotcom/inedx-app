import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { Badge } from "@/components/ui/badge";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { resendOpeningEmails, setOpeningStatus } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Opening" };
export const maxDuration = 300;

type Interest = {
  profile_id: string;
  note: string;
  created_at: string;
  expert: {
    slug: string;
    phone: string | null;
    city: string | null;
    years_experience: number | null;
    headline: string | null;
    is_public: boolean;
    profile: { full_name: string | null; email: string } | null;
  } | null;
};

const day = (s: string) =>
  new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export default async function AdminOpening({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ posted?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { posted } = await searchParams;
  const supabase = await createClient();
  const { data: o } = await supabase.from("openings").select("*").eq("id", id).maybeSingle();
  if (!o) notFound();

  const [{ data: list }, { count: reads }] = await Promise.all([
    supabase
      .from("opening_interests")
      .select("profile_id, note, created_at, expert:expert_profiles(slug, phone, city, years_experience, headline, is_public, profile:profiles(full_name, email))")
      .eq("opening_id", id)
      .order("created_at", { ascending: false }),
    // Read counts are private to each expert, so the team's view uses the server key.
    createAdminClient().from("opening_reads").select("profile_id", { count: "exact", head: true }).eq("opening_id", id),
  ]);
  const interests = (list ?? []) as unknown as Interest[];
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

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Emailed" value={o.email_total ? `${o.email_sent} of ${o.email_total}` : "Not emailed"} note={emailing ? "Sending…" : null} />
        <Stat label="Opened in the app" value={String(reads ?? 0)} />
        <Stat label="Interested" value={String(interests.length)} />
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

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Interested experts ({interests.length})</h2>
        {interests.length === 0 ? (
          <div className="rounded-card border border-line bg-white p-8 text-center text-muted shadow-card">Nobody yet. We email you each time an expert responds.</div>
        ) : (
          <ul className="flex flex-col gap-3">
            {interests.map((i) => (
              <li key={i.profile_id} className="rounded-card border border-line bg-white p-5 shadow-card">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold text-ink">
                    {i.expert?.profile?.full_name ?? "Expert"}
                    {i.expert?.years_experience != null && <span className="font-normal text-muted"> · {i.expert.years_experience} yrs</span>}
                    {i.expert?.city && <span className="font-normal text-muted"> · {i.expert.city}</span>}
                  </p>
                  <span className="text-xs text-muted">{day(i.created_at)}</span>
                </div>
                {i.expert?.headline && <p className="text-sm text-muted">{i.expert.headline}</p>}
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {i.expert?.profile?.email && <a href={`mailto:${i.expert.profile.email}`} className="text-brand">{i.expert.profile.email}</a>}
                  {i.expert?.phone && <a href={`tel:${i.expert.phone}`} className="text-brand">{i.expert.phone}</a>}
                  {i.expert?.slug && i.expert.is_public && (
                    <a href={`/e/${i.expert.slug}`} target="_blank" className="text-brand">Profile ↗</a>
                  )}
                </p>
                {i.note && <p className="mt-3 rounded-lg bg-canvas px-3.5 py-2.5 text-sm whitespace-pre-line text-ink-2">{i.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div>
        {o.status === "open" ? (
          <ConfirmButton
            action={setOpeningStatus}
            fields={{ openingId: o.id, status: "closed" }}
            label="Close opening"
            confirm="Close this opening?"
            body="Experts can still see it, marked closed, but can't respond any more."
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
