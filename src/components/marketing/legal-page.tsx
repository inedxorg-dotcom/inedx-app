import { SITE } from "@/lib/site";

export function LegalPage({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="border-b border-line bg-canvas">
        <div className="mx-auto max-w-3xl px-5 py-12 sm:px-6 sm:py-16">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h1>
          {intro && <p className="mt-3 text-lg leading-relaxed text-muted">{intro}</p>}
          <p className="mt-4 text-sm text-subtle">Last updated: {SITE.legalUpdated}</p>
        </div>
      </div>
      <article className="legal mx-auto max-w-3xl px-5 py-10 sm:px-6 sm:py-14">{children}</article>
    </div>
  );
}

export function ContactBlock() {
  return (
    <ul>
      <li>
        <strong>Operated by:</strong> {SITE.operator}
      </li>
      <li>
        <strong>Address:</strong> {SITE.address}
      </li>
      <li>
        <strong>Email:</strong> <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>
      </li>
      <li>
        <strong>Phone:</strong> {SITE.phone}
      </li>
    </ul>
  );
}
