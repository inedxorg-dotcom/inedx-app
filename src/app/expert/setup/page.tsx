import type { Metadata } from "next";
import { discardResumeDraft, skipSetup } from "@/app/expert/actions";
import { requireExpert, type ResumeDraft } from "@/lib/expert";
import { ApplyDraftButton, ResumeUpload } from "@/components/expert/resume-upload";

export const metadata: Metadata = { title: "Set up your profile" };
// Reading a resume with AI can take up to a minute.
export const maxDuration = 60;

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { profile, expert } = await requireExpert();
  const { welcome } = await searchParams;
  const draft = expert.resume_draft;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      {welcome && (
        <div className="flex items-center gap-3 rounded-card border border-teal/30 bg-teal-soft px-5 py-4 text-[15px] text-teal-text">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-teal text-sm text-white">✓</span>
          <span>
            <span className="font-semibold">Payment successful. Welcome to InEdX!</span> Your membership is active.
          </span>
        </div>
      )}

      {draft ? <Review draft={draft} /> : (
        <>
          <div className="flex flex-col gap-2">
            <h1 className="text-[28px] font-bold tracking-tight">Let&apos;s build your profile</h1>
            <p className="text-[15px] leading-relaxed text-muted">
              Upload your resume and we&apos;ll fill in your experience, education, skills and teaching topics. You review
              everything before it&apos;s added.
            </p>
          </div>

          <ResumeUpload userId={profile.id} />

          <div className="rounded-card border border-line bg-white p-5 text-sm leading-relaxed text-ink-2">
            <p className="font-semibold text-ink">Tip: use your LinkedIn profile</p>
            <p className="mt-1">
              On LinkedIn, open your profile, click <span className="font-semibold">More → Save to PDF</span>, then upload
              that file here.
            </p>
          </div>

          <form action={skipSetup} className="flex flex-col items-center gap-1 text-center">
            <button className="text-[15px] font-semibold text-brand hover:underline">I&apos;ll fill it in myself</button>
            <span className="text-sm text-muted">You can upload a resume later too.</span>
          </form>
        </>
      )}
    </div>
  );
}

function Review({ draft }: { draft: ResumeDraft }) {
  const lists: { label: string; items: string[] }[] = [
    { label: "Skills", items: draft.skills },
    { label: "Topics you could teach", items: draft.teaching_topics },
    { label: "Languages", items: draft.languages },
  ];

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[28px] font-bold tracking-tight">Here&apos;s what we found</h1>
        <p className="text-[15px] leading-relaxed text-muted">
          Check it over. Anything you&apos;ve already filled in stays as it is, and you can edit everything after this.
        </p>
      </div>

      <section className="flex flex-col gap-5 rounded-card border border-line bg-white p-6 shadow-card">
        <div>
          <p className="text-lg font-semibold text-ink">{draft.full_name ?? "Your name"}</p>
          {draft.headline && <p className="text-[15px] text-ink-2">{draft.headline}</p>}
          <p className="mt-1 text-sm text-muted">
            {[draft.industry, draft.years_experience != null ? `${draft.years_experience} years` : null, draft.city]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        {draft.about && <p className="text-[15px] leading-relaxed text-ink-2">{draft.about}</p>}

        <Group title={`Experience (${draft.experiences.length})`}>
          {draft.experiences.map((e, i) => (
            <li key={i}>
              <span className="font-medium text-ink">{e.title}</span> · {e.company}
              <span className="text-muted">
                {" "}
                ({e.start_date ?? "?"} – {e.is_current ? "present" : (e.end_date ?? "?")})
              </span>
            </li>
          ))}
        </Group>
        <Group title={`Education (${draft.education.length})`}>
          {draft.education.map((e, i) => (
            <li key={i}>
              <span className="font-medium text-ink">{e.institution}</span>
              {[e.degree, e.field].filter(Boolean).length > 0 && ` · ${[e.degree, e.field].filter(Boolean).join(", ")}`}
            </li>
          ))}
        </Group>
        {draft.certifications.length > 0 && (
          <Group title={`Certifications (${draft.certifications.length})`}>
            {draft.certifications.map((c, i) => (
              <li key={i}>
                {c.name}
                {c.issuer && <span className="text-muted"> · {c.issuer}</span>}
              </li>
            ))}
          </Group>
        )}
        {draft.highlights.length > 0 && (
          <Group title={`Highlights (${draft.highlights.length})`}>
            {draft.highlights.map((h, i) => (
              <li key={i}>{h.title}</li>
            ))}
          </Group>
        )}

        {lists.map(
          (l) =>
            l.items.length > 0 && (
              <div key={l.label} className="flex flex-col gap-2">
                <p className="text-sm font-semibold text-ink">{l.label}</p>
                <div className="flex flex-wrap gap-1.5">
                  {l.items.map((s) => (
                    <span key={s} className="rounded-full bg-brand-soft px-2.5 py-1 text-sm font-medium text-brand">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ),
        )}
      </section>

      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form action={discardResumeDraft}>
          <button className="text-[15px] font-semibold text-muted hover:text-ink">Upload a different file</button>
        </form>
        <ApplyDraftButton />
      </div>
    </>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold text-ink">{title}</p>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-[15px] text-ink-2">{children}</ul>
    </div>
  );
}
