import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { getSession } from "@/lib/auth";
import { recordProfileView, visitorKey } from "@/lib/activity";
import { Logo } from "@/components/brand/logo";
import { ShareProfileButton } from "@/components/expert/share-profile";
import { ExpertProfileMain, ExpertWorkDetails, loadPublicExpert } from "@/components/expert/public-profile";
import { displayName, firstName } from "@/lib/names";


export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const e = await loadPublicExpert(slug);
  if (!e) return { title: "Profile not found" };
  const name = displayName(e.full_name) ?? "InEdX expert";
  const description =
    e.headline || [e.current_title, e.current_company].filter(Boolean).join(" at ") || "Industry expert on InEdX";
  return {
    title: `${name} · Industry expert`,
    description,
    robots: { index: true, follow: true },
    openGraph: {
      title: `${name} · InEdX expert`,
      description,
      type: "profile",
    },
  };
}

export default async function PublicProfile({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const e = await loadPublicExpert(slug.toLowerCase());
  if (!e) notFound();

  // Count the visit for the expert's activity feed (after the page is sent).
  const key = await visitorKey();
  if (key) {
    const { user } = await getSession();
    after(() => recordProfileView({ slug: e.slug, viewerKey: key, source: "public", viewerUserId: user?.id }));
  }

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="InEdX">
            <Logo height={24} />
          </Link>
          <Link href="/signup?as=expert" className="inline-flex h-10 items-center rounded-full border border-brand px-4 text-sm font-semibold text-brand hover:bg-brand-soft">
            Join as an expert
          </Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-5 px-4 pt-5 pb-6 sm:px-6 sm:pt-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6 lg:pb-12">
        <ExpertProfileMain
          e={e}
          actions={
            <>
              <Link href="/signup?as=institution" className="inline-flex h-10 items-center rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-hover">
                Invite to your institution
              </Link>
              <ShareProfileButton path={`/e/${e.slug}`} name={displayName(e.full_name) ?? "InEdX expert"} label="Share" variant="outline" />
            </>
          }
        />

        <aside className="flex flex-col gap-5">
          <section id="work-with" className="surface flex flex-col gap-4 p-5 lg:sticky lg:top-6">
            <h2 className="text-base font-semibold">Work with {firstName(e.full_name) ?? "this expert"}</h2>
            <ExpertWorkDetails e={e} />
            <Link
              href="/signup?as=institution"
              className="flex h-11 items-center justify-center rounded-full bg-brand px-4 text-[15px] font-semibold text-white hover:bg-brand-hover"
            >
              Invite to your institution
            </Link>
            <p className="text-xs leading-relaxed text-muted">
              Verified institutions can request a session through InEdX. Contact details are shared only when the expert
              accepts.
            </p>
          </section>
        </aside>
      </main>

      {/* phone: invite button always in reach */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <Link
          href="/signup?as=institution"
          className="flex h-12 items-center justify-center rounded-full bg-brand text-[15px] font-semibold text-white"
        >
          Invite {firstName(e.full_name) ?? "this expert"} to your institution
        </Link>
      </div>

      <footer className="pt-4 pb-28 text-center text-sm text-muted lg:py-8">
        <Link href="/" className="hover:text-ink">
          InEdX
        </Link>{" "}
        · Where industry leaders shape tomorrow&apos;s workforce
      </footer>
    </div>
  );
}

