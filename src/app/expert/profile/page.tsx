import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { loadExpertBundle, profileStrength } from "@/lib/expert";
import {
  BasicsForm,
  ItemSection,
  LinkForm,
  PhotoUpload,
  SkillsForm,
  TeachingForm,
} from "@/components/expert/profile-forms";
import { StrengthMeter } from "@/components/expert/strength-meter";

export const metadata: Metadata = { title: "Edit profile" };

export default async function ProfileEditor({ searchParams }: { searchParams: Promise<{ filled?: string }> }) {
  const b = await loadExpertBundle();
  const { filled } = await searchParams;
  const strength = profileStrength(b);
  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? `https://${h.get("host")}`;
  const shortOrigin = origin.replace(/^https?:\/\//, "");

  const nav = [
    ["photo", "Photo"],
    ["basics", "Basics"],
    ["teaching", "Teaching"],
    ["skills", "Skills"],
    ["experience", "Experience"],
    ["education", "Education"],
    ["certifications", "Certifications"],
    ["highlights", "Highlights"],
    ["link", "Profile link"],
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <div className="sticky top-24 flex flex-col gap-4">
          <StrengthMeter score={strength.score} compact />
          <nav aria-label="Profile sections" className="flex flex-col">
            {nav.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="rounded-lg px-3 py-2 text-sm font-medium text-ink-2 hover:bg-white hover:text-ink">
                {label}
              </a>
            ))}
          </nav>
          {b.expert.is_public && (
            <Link href={`/e/${b.expert.slug}`} target="_blank" className="px-3 text-sm font-semibold text-brand hover:underline">
              View public profile ↗
            </Link>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Your profile</h1>
            <p className="mt-1 text-[15px] text-muted">Changes save section by section.</p>
          </div>
          {!b.expert.resume_path && (
            <Link href="/expert/setup" className="text-sm font-semibold text-brand hover:underline">
              Fill from resume instead
            </Link>
          )}
        </div>

        {filled && (
          <div role="status" className="rounded-card border border-teal/30 bg-teal-soft px-5 py-4 text-[15px] text-teal-text">
            <span className="font-semibold">Your resume has been added.</span> Look through each section, add a photo,
            and choose how you&apos;d like to work with colleges.
          </div>
        )}

        <div className="lg:hidden">
          <StrengthMeter score={strength.score} compact />
        </div>

        <Card id="photo" title="Profile photo">
          <PhotoUpload userId={b.profile.id} name={b.profile.full_name} email={b.profile.email} avatarUrl={b.profile.avatar_url} />
        </Card>
        <Card id="basics" title="Basics">
          <BasicsForm fullName={b.profile.full_name} expert={b.expert} />
        </Card>
        <Card id="teaching" title="Teaching and availability" description="This is what colleges search for.">
          <TeachingForm expert={b.expert} />
        </Card>
        <Card id="skills" title="Skills">
          <SkillsForm skills={b.expert.skills} />
        </Card>
        <Card id="experience" title="Experience">
          <ItemSection section="experience" items={b.experiences} addLabel="Add experience" />
        </Card>
        <Card id="education" title="Education">
          <ItemSection section="education" items={b.education} addLabel="Add education" />
        </Card>
        <Card id="certifications" title="Certifications">
          <ItemSection section="certification" items={b.certifications} addLabel="Add certification" />
        </Card>
        <Card
          id="highlights"
          title="Highlights"
          description="Past college sessions, talks, publications, awards and patents. Colleges value proof of teaching."
        >
          <ItemSection section="highlight" items={b.highlights} addLabel="Add highlight" />
        </Card>
        <Card id="link" title="Public profile link">
          <LinkForm slug={b.expert.slug} isPublic={b.expert.is_public} origin={shortOrigin} />
        </Card>
      </div>
    </div>
  );
}

function Card({ id, title, description, children }: { id: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-card border border-line bg-white p-5 shadow-card sm:p-6">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}
