import { headers } from "next/headers";
import { inviteStats } from "@/lib/referrals";
import { SITE } from "@/lib/site";
import { ShareGrid } from "@/components/app/share-grid";

/** "Invite people" screen for experts and institutions. Promises no rewards: it only shares and counts. */
export async function InviteScreen({ userId, audience }: { userId: string; audience: "expert" | "institution" }) {
  const [{ code, joined }, h] = await Promise.all([inviteStats(userId), headers()]);
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? `https://${h.get("host")}`;
  const url = code ? `${origin}/r/${code}` : origin;

  const text =
    audience === "expert"
      ? "I'm on InEdX, where industry experts connect with universities, colleges and educational institutions for guest lectures, workshops, FDPs and mentoring. Join me:"
      : "We're on InEdX, which connects universities, colleges and educational institutions with verified industry experts. Take a look:";
  const subject = "Join me on InEdX";

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 sm:gap-5">
      <section className="overflow-hidden rounded-2xl border border-line bg-white">
        <div className="relative overflow-hidden bg-navy px-5 py-7 text-white sm:px-7 sm:py-9">
          <div className="absolute inset-0 bg-[radial-gradient(120%_140%_at_100%_0%,#203fbe_0%,transparent_55%)]" aria-hidden="true" />
          <div className="absolute inset-0 bg-[radial-gradient(70%_120%_at_0%_100%,rgba(19,163,138,0.45)_0%,transparent_60%)]" aria-hidden="true" />
          <div className="relative">
            <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">Invite people to InEdX</h1>
            <p className="mt-2 max-w-md text-[15px] leading-relaxed text-white/80">
              {audience === "expert"
                ? "Know professionals who'd be great guest faculty, or an institution that needs industry experts? Share your personal link."
                : "Know other institutions or industry experts who should be on InEdX? Share your personal link."}
            </p>
          </div>
        </div>
        <div className="p-4 sm:p-6">
          <ShareGrid url={url} text={text} subject={subject} />
        </div>
      </section>

      <section className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4 sm:p-5">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-teal-soft text-xl font-bold text-teal-text tabular-nums">
          {joined}
        </span>
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-ink">
            {joined === 0 ? "No one has joined with your link yet" : joined === 1 ? "1 person joined with your link" : `${joined} people joined with your link`}
          </p>
          <p className="text-sm text-muted">When someone signs up through your link, we note that you invited them.</p>
        </div>
      </section>

      <p className="px-1 text-center text-xs leading-relaxed text-subtle">
        Only share with people who&apos;d want to hear about InEdX. Questions? Write to {SITE.supportEmail}.
      </p>
    </div>
  );
}
