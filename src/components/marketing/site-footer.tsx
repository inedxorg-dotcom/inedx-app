import Link from "next/link";
import { SITE } from "@/lib/site";

const COLS = [
  {
    title: "Product",
    links: [
      { href: "/#experts", label: "For experts" },
      { href: "/#institutions", label: "For institutions" },
      { href: "/#pricing", label: "Pricing" },
      { href: "/#faq", label: "FAQ" },
    ],
  },
  {
    title: "Get started",
    links: [
      { href: "/signup?as=expert", label: "Join as an expert" },
      { href: "/signup?as=institution", label: "Register an institution" },
      { href: "/login", label: "Sign in" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms of Service" },
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/refunds", label: "Cancellation & Refunds" },
      { href: "/shipping", label: "Delivery Policy" },
      { href: "/cookies", label: "Cookie Policy" },
    ],
  },
  {
    title: "Company",
    links: [{ href: "/contact", label: "Contact us" }],
  },
];

export function SiteFooter() {
  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_repeat(4,1fr)]">
          <div className="flex flex-col gap-4">
            <span className="inline-flex w-fit rounded-lg bg-white px-3 py-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/inedx-logo.png" alt="InEdX" width={100} height={26} className="h-[26px] w-auto" />
            </span>
            <p className="max-w-xs text-[15px] leading-relaxed text-white/70">{SITE.tagline}</p>
            <a href={`mailto:${SITE.supportEmail}`} className="w-fit text-[15px] font-medium text-white/90 hover:text-white">
              {SITE.supportEmail}
            </a>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-4">
            {COLS.map((c) => (
              <div key={c.title} className="flex flex-col gap-3">
                <p className="text-sm font-semibold text-white">{c.title}</p>
                <ul className="flex flex-col gap-2.5">
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-[15px] text-white/65 hover:text-white">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-2 border-t border-white/10 pt-6 text-sm text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {SITE.name}. All rights reserved.
          </p>
          <p>Made in India for India&apos;s colleges and universities.</p>
        </div>
      </div>
    </footer>
  );
}
