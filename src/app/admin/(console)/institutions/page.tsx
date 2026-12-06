import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { reviewInstitution } from "@/app/admin/actions";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Institutions" };

type Row = {
  id: string;
  name: string;
  city: string | null;
  website: string | null;
  email_domain: string;
  status: "pending" | "verified" | "rejected";
  review_note: string | null;
  auto_verified: boolean;
  created_at: string;
  creator: { email: string; full_name: string | null } | null;
};

const TABS = ["pending", "verified", "rejected"] as const;

export default async function InstitutionsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status: raw } = await searchParams;
  const status = (TABS as readonly string[]).includes(raw ?? "") ? (raw as Row["status"]) : "pending";
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("institutions")
    .select(
      "id, name, city, website, email_domain, status, review_note, auto_verified, created_at, creator:profiles!institutions_created_by_fkey(email, full_name)",
    )
    .eq("status", status)
    .order("created_at", { ascending: status === "pending" })
    .limit(100);

  const rows = (data ?? []) as unknown as Row[];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight">Institutions</h1>

      <div className="flex gap-2">
        {TABS.map((t) => (
          <Link
            key={t}
            href={`/admin/institutions?status=${t}`}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium capitalize",
              status === t ? "bg-navy text-white" : "bg-white text-ink-2 ring-1 ring-line hover:ring-line-strong",
            )}
          >
            {t}
          </Link>
        ))}
      </div>

      {error && <p className="text-sm text-danger">{error.message}</p>}

      {rows.length === 0 ? (
        <div className="rounded-card border border-line bg-white p-10 text-center text-muted shadow-card">
          Nothing here right now.
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {rows.map((i) => (
            <li key={i.id} className="flex flex-col gap-4 rounded-card border border-line bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <h2 className="text-base font-semibold text-ink">{i.name}</h2>
                  <p className="text-sm text-muted">
                    {[i.city, `@${i.email_domain}`].filter(Boolean).join(" · ")}
                    {i.website && (
                      <>
                        {" · "}
                        <a
                          href={i.website.startsWith("http") ? i.website : `https://${i.website}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-brand hover:underline"
                        >
                          {i.website}
                        </a>
                      </>
                    )}
                  </p>
                  {i.creator && (
                    <p className="text-sm text-ink-2">
                      Submitted by {i.creator.full_name ? `${i.creator.full_name} · ` : ""}
                      {i.creator.email}
                    </p>
                  )}
                </div>
                <span className="flex flex-wrap gap-1.5">
                  {i.auto_verified && <Badge tone="brand">Verified automatically</Badge>}
                  <Badge tone={i.status === "verified" ? "success" : i.status === "rejected" ? "danger" : "warn"}>
                    {i.status}
                  </Badge>
                </span>
              </div>

              {i.review_note && <p className="text-sm text-ink-2">Note: {i.review_note}</p>}

              {i.status === "pending" && (
                <div className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
                  <form action={reviewInstitution}>
                    <input type="hidden" name="institutionId" value={i.id} />
                    <input type="hidden" name="status" value="verified" />
                    <input type="hidden" name="note" value="" />
                    <button className="h-10 rounded-lg bg-success px-4 text-sm font-semibold text-white hover:bg-success/90">
                      Approve
                    </button>
                  </form>
                  <form action={reviewInstitution} className="flex flex-1 flex-wrap items-end gap-2">
                    <input type="hidden" name="institutionId" value={i.id} />
                    <input type="hidden" name="status" value="rejected" />
                    <div className="flex min-w-[240px] flex-1 flex-col gap-1">
                      <label htmlFor={`note-${i.id}`} className="text-xs font-semibold text-ink-2">
                        Reason for rejecting
                      </label>
                      <input
                        id={`note-${i.id}`}
                        name="note"
                        required
                        minLength={5}
                        placeholder="e.g. Domain does not match the institution"
                        className="h-10 rounded-lg border border-line-strong px-3 text-sm focus:border-brand focus:outline-none"
                      />
                    </div>
                    <button className="h-10 rounded-lg px-4 text-sm font-semibold text-danger ring-1 ring-line-strong hover:bg-danger-soft">
                      Reject
                    </button>
                  </form>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
