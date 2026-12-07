import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { DELIVERY_MODES, ENGAGEMENT_TYPES, labelFor, loadExpertBundle, profileStrength } from "@/lib/expert";
import { BasicsForm, CoverUpload, ItemSection, LinkForm, PhotoUpload, SkillsForm, TeachingForm } from "@/components/expert/profile-forms";
import { EditableCard, EditTrigger } from "@/components/expert/editable";
import { StrengthMeter } from "@/components/expert/strength-meter";
import { HeroCover } from "@/components/expert/profile-hero";
import { ShareProfileButton } from "@/components/expert/share-profile";
import { CopyLink } from "@/components/expert/copy-link";
import { Avatar } from "@/components/ui/avatar";
import { VerifiedTick } from "@/components/ui/badge";
import { EyeIcon, LinkIcon, MapPinIcon, PencilIcon, UploadIcon } from "@/components/app/icons";
import { displayName } from "@/lib/names";

export const metadata: Metadata = { title: "Your profile" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ filled?: string }> }) {
  const b = await loadExpertBundle();
  const { profile, expert: e } = b;
  const { filled } = await searchParams;
  const strength = profileStrength(b);
  const todo = strength.items.filter((i) => !i.done);
  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? `https://${h.get("host")}`;
  const shortOrigin = origin.replace(/^https?:\/\//, "");
  const name = displayName(profile.full_name) ?? "Your name";
  const publicPath = `/e/${e.slug}`;

  const basics = <BasicsForm fullName={profile.full_name} expert={e} />;
  const role = [e.current_title, e.current_company].filter(Boolean).join(" at ");
  const place = [e.city, e.state].filter(Boolean).join(", ");
  const teachingEmpty =
    !e.teaching_topics.length && !e.engagement_types.length && !e.delivery_modes.length && !e.availability && !e.languages.length;
  const fee =
    e.fee_min_inr != null || e.fee_max_inr != null
      ? [e.fee_min_inr, e.fee_max_inr].filter((x) => x != null).map((x) => `₹${x!.toLocaleString("en-IN")}`).join(" – ")
      : null;

  const nextSteps = todo.length > 0 && (
    <section className="surface p-4 sm:p-5">
      <StrengthMeter score={strength.score} compact />
      <ul className="mt-3 flex flex-col">
        {todo.slice(0, 3).map((i) => (
          <li key={i.label}>
            {/* plain links so the matching edit panel opens on this page */}
            <a href={i.href.replace("/expert/profile", "")} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 text-[15px] text-ink-2 hover:bg-canvas">
              <span className="size-4 shrink-0 rounded-full border-2 border-line-strong" aria-hidden="true" />
              <span className="flex-1">{i.label}</span>
              <span className="text-xs font-semibold text-teal-text">+{i.weight}%</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="mx-auto grid max-w-5xl gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6">
      <div className="flex min-w-0 flex-col gap-3 sm:gap-4">
        {filled && (
          <div role="status" className="rounded-2xl border border-teal/30 bg-teal-soft px-4 py-3.5 text-[15px] text-teal-text sm:px-5">
            <span className="font-semibold">Your resume has been added.</span> Check each section and tap the pencil to change
            anything.
          </div>
        )}

        {/* ---------- intro ---------- */}
        <section id="intro" className="relative overflow-hidden surface">
          <HeroCover src={e.cover_url} className="h-24 sm:h-32" />
          <div className="absolute top-2.5 right-2.5 z-10 sm:top-3 sm:right-3">
            <EditTrigger
              anchor="cover"
              title="Cover photo"
              label={e.cover_url ? "Change cover photo" : "Add cover photo"}
              editor={<CoverUpload userId={profile.id} name={profile.full_name} email={profile.email} avatarUrl={profile.avatar_url} coverUrl={e.cover_url ?? null} />}
              className="flex size-9 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm backdrop-blur hover:bg-white"
            >
              <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
            </EditTrigger>
          </div>
          <div className="absolute top-[6.5rem] right-2 sm:top-[8.5rem] sm:right-4">
            <EditTrigger anchor="basics" title="Edit intro" editor={basics} label="Edit intro" className="flex size-10 items-center justify-center rounded-full text-ink-2 hover:bg-canvas active:bg-line">
              <PencilIcon className="size-[22px]" />
            </EditTrigger>
          </div>
          <div className="px-4 pb-5 sm:px-6">
            <div className="relative z-10 -mt-14 mb-3 w-fit sm:-mt-16">
              <EditTrigger
                anchor="photo"
                title="Profile photo"
                label={profile.avatar_url ? "Change profile photo" : "Add profile photo"}
                editor={<PhotoUpload userId={profile.id} name={profile.full_name} email={profile.email} avatarUrl={profile.avatar_url} coverUrl={e.cover_url ?? null} />}
                className="group relative block rounded-full"
              >
                <Avatar name={profile.full_name} email={profile.email} src={profile.avatar_url} size={112} className="ring-4 ring-white sm:size-32!" />
                <span className="absolute right-1 bottom-1 flex size-8 items-center justify-center rounded-full border-2 border-white bg-brand text-white shadow group-hover:bg-brand-hover">
                  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                    <circle cx="12" cy="13" r="3.5" />
                  </svg>
                </span>
              </EditTrigger>
            </div>

            <div className="flex items-center gap-1.5 pr-10">
              <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[28px]">{name}</h1>
              {profile.is_verified && <VerifiedTick size={22} />}
            </div>
            <p className="mt-1 text-base leading-snug text-ink sm:text-lg">
              {e.headline || <span className="text-muted">Add a headline so institutions know what you do</span>}
            </p>
            {role && <p className="mt-1 text-[15px] text-ink-2">{role}</p>}
            {(place || e.industry || e.years_experience != null) && (
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                {place && (
                  <span className="inline-flex items-center gap-1">
                    <MapPinIcon className="size-4" />
                    {place}
                  </span>
                )}
                <span>
                  {[e.industry, e.years_experience != null ? `${e.years_experience} years experience` : null].filter(Boolean).join(" · ")}
                </span>
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {e.is_public ? (
                <>
                  <ShareProfileButton path={publicPath} name={name} label="Share profile" />
                  <Link
                    href={publicPath}
                    target="_blank"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-line-strong px-4 text-[15px] font-semibold text-ink hover:bg-canvas"
                  >
                    <EyeIcon className="size-[18px]" />
                    View as institution
                  </Link>
                </>
              ) : (
                <a
                  href="#link"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-hover"
                >
                  <EyeIcon className="size-[18px]" />
                  Make profile public
                </a>
              )}
              {!e.resume_path && (
                <Link
                  href="/expert/setup"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-brand px-4 text-[15px] font-semibold text-brand hover:bg-brand-soft"
                >
                  <UploadIcon className="size-[18px]" />
                  Fill from resume
                </Link>
              )}
            </div>
          </div>
        </section>

        {nextSteps && <div className="lg:hidden">{nextSteps}</div>}

        {/* ---------- about ---------- */}
        <EditableCard
          id="about"
          title="About"
          editTitle="Edit intro"
          editor={<BasicsForm fullName={profile.full_name} expert={e} focus="about" />}
          empty={!e.about}
          emptyText="Tell institutions about your experience and what students gain from your sessions."
          emptyCta="Add a summary"
        >
          <Expandable text={e.about ?? ""} />
        </EditableCard>

        {/* ---------- teaching ---------- */}
        <EditableCard
          id="teaching"
          title="Teaching and availability"
          editTitle="Edit teaching and availability"
          editor={<TeachingForm expert={e} />}
          empty={teachingEmpty}
          emptyText="This is what institutions look for: the topics you can teach and how you like to work."
          emptyCta="Add teaching details"
          wide
        >
          <dl className="flex flex-col gap-4">
            {e.teaching_topics.length > 0 && (
              <Detail label="Topics I can teach">
                <Chips items={e.teaching_topics} tone="brand" />
              </Detail>
            )}
            {e.engagement_types.length > 0 && (
              <Detail label="Open to">{e.engagement_types.map((t) => labelFor(ENGAGEMENT_TYPES, t)).join(", ")}</Detail>
            )}
            {e.delivery_modes.length > 0 && (
              <Detail label="Format">{e.delivery_modes.map((m) => labelFor(DELIVERY_MODES, m)).join(" and ")}</Detail>
            )}
            {e.travel_cities.length > 0 && <Detail label="Can travel to">{e.travel_cities.join(", ")}</Detail>}
            {e.languages.length > 0 && <Detail label="Languages">{e.languages.join(", ")}</Detail>}
            {e.availability && <Detail label="Availability">{e.availability}</Detail>}
            {fee && (
              <Detail label="Usual fee per session" privateNote>
                {fee}
              </Detail>
            )}
          </dl>
        </EditableCard>

        <ItemSection section="experience" items={b.experiences} />
        <ItemSection section="education" items={b.education} />

        {/* ---------- skills ---------- */}
        <EditableCard
          id="skills"
          title="Skills"
          editTitle="Edit skills"
          editor={<SkillsForm skills={e.skills} />}
          empty={e.skills.length === 0}
          emptyText="Add the skills you're known for."
          emptyCta="Add skills"
        >
          <Chips items={e.skills} />
        </EditableCard>

        <ItemSection section="certification" items={b.certifications} />
        <ItemSection section="highlight" items={b.highlights} />

        {/* ---------- contact ---------- */}
        <EditableCard id="contact" title="Contact and links" editTitle="Edit intro" editor={<BasicsForm fullName={profile.full_name} expert={e} focus="links" />}>
          <dl className="flex flex-col gap-4">
            <Detail label="Email" privateNote>
              {profile.email}
            </Detail>
            <Detail label="Phone" privateNote>
              {e.phone || <span className="text-muted">Not added</span>}
            </Detail>
            <Detail label="LinkedIn">
              {e.linkedin_url ? <ExternalLink href={e.linkedin_url} /> : <span className="text-muted">Not added</span>}
            </Detail>
            {e.website_url && (
              <Detail label="Website">
                <ExternalLink href={e.website_url} />
              </Detail>
            )}
          </dl>
        </EditableCard>

        {/* ---------- public link ---------- */}
        <EditableCard
          id="link"
          title="Public profile link"
          editTitle="Edit profile link"
          editor={<LinkForm slug={e.slug} isPublic={e.is_public} origin={shortOrigin} />}
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 rounded-xl bg-canvas px-3.5 py-3">
              <LinkIcon className="size-5 shrink-0 text-subtle" />
              <span className="min-w-0 flex-1 truncate text-[15px] text-ink">
                {shortOrigin}
                {publicPath}
              </span>
              {e.is_public && <CopyLink path={publicPath} />}
            </div>
            <p className="flex items-center gap-2 text-sm">
              <span className={`size-2 rounded-full ${e.is_public ? "bg-success" : "bg-warn"}`} aria-hidden="true" />
              {e.is_public ? (
                <span className="text-ink-2">Public: anyone with the link can see your profile.</span>
              ) : (
                <span className="text-ink-2">Hidden: only you can see your profile.</span>
              )}
            </p>
          </div>
        </EditableCard>
      </div>

      {/* ---------- desktop right rail ---------- */}
      <aside className="hidden lg:block">
        <div className="sticky top-24 flex flex-col gap-4">
          {nextSteps || (
            <section className="surface p-5">
              <StrengthMeter score={strength.score} compact />
              <p className="mt-2 text-sm text-muted">Your profile is complete.</p>
            </section>
          )}
          <section className="surface p-5">
            <h2 className="text-base font-semibold text-ink">Privacy</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Your email, phone and fees are never shown on your public profile. Items marked{" "}
              <span className="font-medium text-ink-2">Only you</span> are private.
            </p>
          </section>
        </div>
      </aside>
    </div>
  );
}

function Detail({ label, children, privateNote }: { label: string; children: React.ReactNode; privateNote?: boolean }) {
  return (
    <div>
      <dt className="flex items-center gap-2 text-sm font-medium text-muted">
        {label}
        {privateNote && (
          <span className="inline-flex items-center gap-1 rounded-full bg-canvas px-2 py-0.5 text-xs font-medium text-subtle">
            <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            Only you
          </span>
        )}
      </dt>
      <dd className="mt-0.5 text-[15px] leading-relaxed break-words text-ink">{children}</dd>
    </div>
  );
}

function Chips({ items, tone = "neutral" }: { items: string[]; tone?: "neutral" | "brand" }) {
  return (
    <ul className="mt-1 flex flex-wrap gap-2">
      {items.map((s) => (
        <li
          key={s}
          className={
            tone === "brand"
              ? "rounded-full bg-brand-soft px-3 py-1 text-sm font-medium text-brand"
              : "rounded-full border border-line-strong px-3 py-1 text-sm font-medium text-ink-2"
          }
        >
          {s}
        </li>
      ))}
    </ul>
  );
}

function ExternalLink({ href }: { href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-brand hover:underline">
      {href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
    </a>
  );
}

/** Long About text: shows a few lines with "see more", like LinkedIn. Works without JavaScript. */
function Expandable({ text }: { text: string }) {
  if (text.length < 280) return <p className="text-[15px] leading-relaxed whitespace-pre-line text-ink-2">{text}</p>;
  return (
    <details className="group">
      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <span className="line-clamp-4 block text-[15px] leading-relaxed whitespace-pre-line text-ink-2 group-open:hidden">{text}</span>
        <span className="text-[15px] font-semibold text-muted group-open:hidden">…see more</span>
      </summary>
      <p className="text-[15px] leading-relaxed whitespace-pre-line text-ink-2">{text}</p>
    </details>
  );
}
