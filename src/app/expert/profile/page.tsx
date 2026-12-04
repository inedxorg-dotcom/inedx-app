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
import { ProfileHero } from "@/components/expert/profile-hero";
import { ShareProfileButton } from "@/components/expert/share-profile";
import { displayName } from "@/lib/names";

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

  const name = displayName(b.profile.full_name) ?? "Your name";

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8">
      <aside className="hidden lg:block">
        <div className="sticky top-24 flex flex-col gap-4">
          <div className="rounded-2xl border border-line bg-white p-4">
            <StrengthMeter score={strength.score} compact />
          </div>
          <nav aria-label="Profile sections" className="flex flex-col">
            {nav.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="rounded-lg px-3 py-2 text-sm font-medium text-ink-2 hover:bg-canvas hover:text-ink">
                {label}
              </a>
            ))}
          </nav>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col gap-5">
        <ProfileHero
          name={name}
          email={b.profile.email}
          avatarUrl={b.profile.avatar_url}
          verified={b.profile.is_verified}
          headline={b.expert.headline}
          city={b.expert.city}
          industry={b.expert.industry}
          photoHref="#photo"
        >
          <div className="flex flex-col gap-4">
            <div className="lg:hidden">
              <StrengthMeter score={strength.score} compact />
            </div>
            <div className="flex flex-wrap gap-2">
              {b.expert.is_public && (
                <>
                  <ShareProfileButton path={`/e/${b.expert.slug}`} name={name} label="Share" />
                  <Link
                    href={`/e/${b.expert.slug}`}
                    target="_blank"
                    className="inline-flex h-10 items-center justify-center rounded-full border border-line-strong px-5 text-[15px] font-semibold text-ink hover:bg-canvas"
                  >
                    View as institution
                  </Link>
                </>
              )}
              {!b.expert.resume_path && (
                <Link
                  href="/expert/setup"
                  className="inline-flex h-10 items-center justify-center rounded-full border border-brand px-5 text-[15px] font-semibold text-brand hover:bg-brand-soft"
                >
                  Fill from resume
                </Link>
              )}
            </div>
          </div>
        </ProfileHero>

        {/* phone: swipeable section tabs */}
        <nav
          aria-label="Profile sections"
          className="sticky top-14 z-20 -mx-4 overflow-x-auto border-b border-line bg-white/95 px-4 py-2.5 backdrop-blur [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:hidden [&::-webkit-scrollbar]:hidden"
        >
          <ul className="flex w-max gap-2">
            {nav.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="block rounded-full border border-line-strong px-3.5 py-1.5 text-sm font-medium whitespace-nowrap text-ink-2 active:bg-canvas">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {filled && (
          <div role="status" className="rounded-2xl border border-teal/30 bg-teal-soft px-5 py-4 text-[15px] text-teal-text">
            <span className="font-semibold">Your resume has been added.</span> Look through each section, add a photo,
            and choose how you&apos;d like to work with institutions.
          </div>
        )}

        <Card id="photo" title="Profile photo" description="A clear, friendly headshot. Profiles with photos get far more attention.">
          <PhotoUpload userId={b.profile.id} name={b.profile.full_name} email={b.profile.email} avatarUrl={b.profile.avatar_url} />
        </Card>
        <Card id="basics" title="Basics">
          <BasicsForm fullName={b.profile.full_name} expert={b.expert} />
        </Card>
        <Card id="teaching" title="Teaching and availability" description="This is what institutions search for.">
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
          description="Past sessions at educational institutions, talks, publications, awards and patents. Institutions value proof of teaching."
        >
          <ItemSection section="highlight" items={b.highlights} addLabel="Add highlight" />
        </Card>
        <Card id="link" title="Public profile link" description="Share this link anywhere. Your phone, email and fees are never shown.">
          <LinkForm slug={b.expert.slug} isPublic={b.expert.is_public} origin={shortOrigin} />
        </Card>
      </div>
    </div>
  );
}

function Card({ id, title, description, children }: { id: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-32 rounded-2xl border border-line bg-white p-5 sm:p-6 lg:scroll-mt-24">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}
