import { OPENING_DISCLAIMER, phoneDigits, type OpeningContact } from "@/lib/opening-format";

/** Who to contact for an opening, with the InEdX disclaimer. Paid experts only. */
export function OpeningContactCard({ contact }: { contact: OpeningContact | null }) {
  const wa = contact?.phone ? phoneDigits(contact.phone).replace(/^\+/, "") : "";
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-[17px] font-bold tracking-tight text-ink">Contact for this requirement</h2>
      {contact && (contact.email || contact.phone) ? (
        <dl className={`grid gap-3 rounded-lg bg-canvas px-4 py-3.5 text-[15px] ${contact.email && contact.phone ? "sm:grid-cols-2" : ""}`}>
          {contact.email && (
          <div className="min-w-0">
            <dt className="text-xs font-semibold text-muted uppercase">Email</dt>
            <dd className="mt-0.5 break-all">
              <a href={`mailto:${contact.email}`} className="font-semibold text-brand">{contact.email}</a>
            </dd>
          </div>
          )}
          {contact.phone && (
          <div>
            <dt className="text-xs font-semibold text-muted uppercase">Phone</dt>
            <dd className="mt-0.5 flex flex-wrap items-baseline gap-x-3">
              <a href={`tel:${phoneDigits(contact.phone)}`} className="font-semibold text-brand">{contact.phone}</a>
              {wa.length >= 10 && (
                <a href={`https://wa.me/${wa.length === 10 ? `91${wa}` : wa}`} target="_blank" rel="noopener" className="text-sm font-medium text-brand">
                  WhatsApp ↗
                </a>
              )}
            </dd>
          </div>
          )}
        </dl>
      ) : (
        <p className="rounded-lg bg-canvas px-4 py-3.5 text-[15px] text-ink-2">The contact details are in the requirement above.</p>
      )}
      <p role="note" className="rounded-lg border border-warn/30 bg-warn-soft px-4 py-3 text-sm leading-relaxed text-ink">
        <span className="font-semibold">Please note: </span>
        {OPENING_DISCLAIMER}
      </p>
    </div>
  );
}
