import type { Metadata } from "next";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Contact us", alternates: { canonical: "/contact" } };

export default function ContactPage() {
  const cards = [
    { title: "General and support", body: "Questions about your account, profile or payment.", value: SITE.supportEmail, href: `mailto:${SITE.supportEmail}` },
    { title: "Phone", body: "Monday to Friday, 10 am to 6 pm IST.", value: SITE.phone, href: `tel:${SITE.phone.replace(/[^+\d]/g, "")}` },
    { title: "Grievance Officer", body: `${SITE.grievanceOfficer.name}. Complaints about content, privacy or conduct.`, value: SITE.grievanceOfficer.email, href: `mailto:${SITE.grievanceOfficer.email}` },
  ];

  return (
    <div>
      <div className="border-b border-line bg-canvas">
        <div className="mx-auto max-w-4xl px-5 py-12 sm:px-6 sm:py-16">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Contact us</h1>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted">
            We usually reply within one working day.
          </p>
        </div>
      </div>
      <div className="mx-auto flex max-w-4xl flex-col gap-8 px-5 py-10 sm:px-6 sm:py-14">
        <div className="grid gap-4 md:grid-cols-3">
          {cards.map((c) => (
            <a key={c.title} href={c.href} className="flex flex-col gap-2 rounded-card border border-line bg-white p-5 shadow-card hover:border-brand">
              <span className="font-semibold text-ink">{c.title}</span>
              <span className="text-sm leading-relaxed text-muted">{c.body}</span>
              <span className="mt-auto pt-2 text-[15px] font-semibold break-all text-brand">{c.value}</span>
            </a>
          ))}
        </div>
        <div className="rounded-card border border-line bg-canvas p-6">
          <p className="font-semibold text-ink">Postal address</p>
          <p className="mt-1 text-[15px] leading-relaxed text-ink-2">
            {SITE.operator}
            <br />
            {SITE.address}
          </p>
        </div>
      </div>
    </div>
  );
}
