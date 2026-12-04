import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-white">
      <aside className="relative hidden w-[44%] max-w-[560px] flex-col justify-between overflow-hidden bg-navy p-12 text-white lg:flex">
        <Link href="/" aria-label="InEdX home" className="inline-flex w-fit rounded-lg bg-white px-3 py-2">
          <Logo height={26} />
        </Link>

        <div className="relative z-10 flex max-w-md flex-col gap-5">
          <h1 className="text-[34px] leading-[1.15] font-bold tracking-tight">
            Where industry leaders shape tomorrow&apos;s workforce.
          </h1>
          <p className="text-base leading-relaxed text-white/75">
            InEdX connects verified institutions with experienced industry experts for guest lectures, workshops,
            faculty development, curriculum reviews and research.
          </p>
          <ul className="mt-2 flex flex-col gap-3 text-[15px] text-white/90">
            <li className="flex items-center gap-3">
              <Dot /> Verified experts and institutions
            </li>
            <li className="flex items-center gap-3">
              <Dot /> Contact details private until both sides agree
            </li>
            <li className="flex items-center gap-3">
              <Dot /> Opportunities matched to your skills and schedule
            </li>
          </ul>
        </div>

        <p className="relative z-10 text-sm text-white/60">© {new Date().getFullYear()} InEdX</p>

        <svg aria-hidden="true" viewBox="0 0 200 200" className="pointer-events-none absolute -right-24 -bottom-24 size-[420px] opacity-[0.07]">
          <path d="M20 10h40l40 56 40-56h40L120 100l60 90h-40l-40-56-40 56H20l60-90z" fill="#fff" />
        </svg>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile / tablet top bar */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5 sm:px-8 lg:hidden">
          <Link href="/" aria-label="InEdX home">
            <Logo height={24} />
          </Link>
          <Link href="/" className="-mr-3 inline-flex h-11 items-center rounded-full px-3 text-sm font-semibold text-muted hover:text-ink active:bg-canvas">
            ← Home
          </Link>
        </header>

        <main className="flex flex-1 justify-center px-5 pt-8 pb-10 sm:px-8 sm:pt-14 lg:items-center lg:py-12">
          <div className="w-full max-w-[420px]">{children}</div>
        </main>

        <footer className="flex flex-wrap justify-center gap-x-5 gap-y-1 px-5 pb-6 text-xs text-subtle">
          <Link href="/terms" className="hover:text-ink">Terms</Link>
          <Link href="/privacy" className="hover:text-ink">Privacy</Link>
          <Link href="/refunds" className="hover:text-ink">Refunds</Link>
          <Link href="/contact" className="hover:text-ink">Contact</Link>
        </footer>
      </div>
    </div>
  );
}

function Dot() {
  return <span className="size-1.5 shrink-0 rounded-full bg-teal" aria-hidden="true" />;
}
