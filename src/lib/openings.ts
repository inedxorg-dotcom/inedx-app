import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { reportError, fingerprint } from "@/lib/alerts";
import { SITE } from "@/lib/site";
import { simpleEmail, signupAlertEmails } from "@/lib/notify";
import { sendEmail } from "@/lib/email";

/*
 * Openings posted by the InEdX team → every PAID expert by email (unpaid experts are not emailed).
 *
 * Sent through Resend's batch endpoint (up to 100 emails a call). Each batch that
 * goes through is written to opening_emails, so if sending stops part-way (a daily
 * limit, a timeout) "Send remaining" in the admin console carries on from there and
 * nobody gets the email twice.
 */

const FROM = "InEdX <noreply@inedx.org>";
const BATCH = 100;

const site = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "https://inedx.org").replace(/\/$/, "");
const adminUrl = (path: string) =>
  process.env.ADMIN_HOST ? `https://${process.env.ADMIN_HOST}/${path}` : `${site()}/admin/${path}`;
const first = (name: string | null | undefined) => name?.trim().split(/\s+/)[0] || null;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type Recipient = { id: string; email: string; full_name: string | null; paid: boolean };

/** The email one expert gets about an opening. Exported for tests. */
export function openingEmail(o: { id: string; title: string; body: string }, r: Pick<Recipient, "full_name" | "paid">) {
  const { html, text } = simpleEmail({
    preheader: `New opening on InEdX: ${o.title}`,
    badge: { text: "New opening", tone: "brand" },
    title: o.title,
    intro: `Hi ${first(r.full_name) ?? "there"}, the InEdX team has posted a new opening for experts. Here are the details.`,
    quote: o.body,
    cta: { href: `/expert/openings/${o.id}`, label: r.paid ? "View and respond" : "View opening" },
    footnote: r.paid
      ? "Interested? Open it in the InEdX app and tap \"I'm interested\" so the team can reach you."
      : "To respond in the app, activate your InEdX expert membership.",
    reason: "You're receiving this because you're an expert on InEdX.",
  });
  return { subject: `New opening: ${o.title}`.slice(0, 140), html, text };
}

type BatchResult = "ok" | "retry" | "stop";

async function sendBatch(items: { to: string; subject: string; html: string; text: string }[], key: string): Promise<{ result: BatchResult; note?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { result: "stop", note: "Email is not set up on this server (RESEND_API_KEY missing)." };
  try {
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify(items.map(({ to, ...m }) => ({ from: FROM, to: [to], reply_to: SITE.supportEmail, ...m }))),
      cache: "no-store",
    });
    if (res.ok || res.status === 409) return { result: "ok" }; // 409: this exact batch was already sent
    const body = await res.text().catch(() => "");
    if (res.status === 429 && !/quota/i.test(body)) return { result: "retry", note: "Sending too fast" };
    if (/quota/i.test(body)) return { result: "stop", note: "The email service's sending limit was reached. Press \"Send remaining\" tomorrow, or upgrade the Resend plan." };
    return { result: "stop", note: `Email service error ${res.status}: ${body.slice(0, 160)}` };
  } catch (e) {
    return { result: "stop", note: `Email service could not be reached: ${(e as Error).message?.slice(0, 160)}` };
  }
}

/** Email an opening to every paid expert who hasn't had it yet. Never throws. */
export async function sendOpeningEmails(openingId: string) {
  const admin = createAdminClient();
  try {
    const { data: o } = await admin.from("openings").select("id, title, body, status").eq("id", openingId).maybeSingle();
    if (!o || o.status !== "open") return;

    const { data: experts } = await admin
      .from("expert_profiles")
      .select("membership_status, profile:profiles!inner(id, email, full_name, status, role)")
      .eq("profile.status", "active")
      .eq("profile.role", "expert");
    const everyone: Recipient[] = ((experts ?? []) as unknown as { membership_status: string; profile: { id: string; email: string | null; full_name: string | null } }[])
      .filter((e) => e.profile?.email && e.membership_status === "active") // paid members only
      .map((e) => ({ id: e.profile.id, email: e.profile.email!, full_name: e.profile.full_name, paid: e.membership_status === "active" }));

    const { data: done } = await admin.from("opening_emails").select("profile_id").eq("opening_id", openingId);
    const sent = new Set((done ?? []).map((d) => d.profile_id as string));
    const todo = everyone.filter((r) => !sent.has(r.id)).sort((a, b) => a.id.localeCompare(b.id));
    await admin.from("openings").update({ email_total: everyone.length, email_sent: everyone.length - todo.length, email_note: null }).eq("id", openingId);

    let count = everyone.length - todo.length;
    for (let i = 0; i < todo.length; i += BATCH) {
      const chunk = todo.slice(i, i + BATCH);
      const items = chunk.map((r) => ({ to: r.email, ...openingEmail(o, r) }));
      const key = `opening-${openingId}-${fingerprint(chunk.map((r) => r.id).join(","))}`;
      let out = await sendBatch(items, key);
      if (out.result === "retry") {
        await wait(2000);
        out = await sendBatch(items, key);
        if (out.result === "retry") out = { result: "stop", note: "The email service is busy. Press \"Send remaining\" in a few minutes." };
      }
      if (out.result === "stop") {
        await admin.from("openings").update({ email_sent: count, email_note: out.note ?? "Sending stopped." }).eq("id", openingId);
        await reportError({ where: "Opening emails stopped part-way", error: out.note ?? "stopped", details: { Opening: o.title, Sent: count, Total: everyone.length } });
        return;
      }
      await admin.from("opening_emails").upsert(chunk.map((r) => ({ opening_id: openingId, profile_id: r.id })), { ignoreDuplicates: true });
      count += chunk.length;
      await admin.from("openings").update({ email_sent: count }).eq("id", openingId);
      if (i + BATCH < todo.length) await wait(600); // stay under the service's per-second limit
    }
  } catch (e) {
    await reportError({ where: "Opening emails", error: e, details: { Opening: openingId } });
    await admin.from("openings").update({ email_note: "Sending stopped because of an error. Press \"Send remaining\" to try again." }).eq("id", openingId);
  }
}

/** An expert tapped "I'm interested" → the InEdX team. */
export async function sendOpeningInterestAlert(openingId: string, profileId: string) {
  try {
    const admin = createAdminClient();
    const [{ data: o }, { data: p }, { data: e }, { data: i }] = await Promise.all([
      admin.from("openings").select("title").eq("id", openingId).maybeSingle(),
      admin.from("profiles").select("email, full_name").eq("id", profileId).maybeSingle(),
      admin.from("expert_profiles").select("phone, city, years_experience, headline, slug").eq("profile_id", profileId).maybeSingle(),
      admin.from("opening_interests").select("note").eq("opening_id", openingId).eq("profile_id", profileId).maybeSingle(),
    ]);
    if (!o || !p) return;
    const name = p.full_name?.trim() || p.email;
    const { html, text } = simpleEmail({
      preheader: `${name} is interested in "${o.title}".`,
      badge: { text: "Interested", tone: "success" },
      title: `${name} is interested`,
      intro: `An expert responded to the opening "${o.title}".`,
      rows: [
        ["Name", name],
        ["Email", p.email],
        ["Phone", e?.phone],
        ["City", e?.city],
        ["Experience", e?.years_experience != null ? `${e.years_experience} years` : null],
        ["Headline", e?.headline],
      ],
      quote: i?.note || null,
      cta: { href: adminUrl(`openings/${openingId}`), label: "See everyone who responded" },
      reason: "You're receiving this as an InEdX admin.",
    });
    await Promise.all(
      signupAlertEmails().map((to) =>
        sendEmail({ to, subject: `Interested: ${name}, ${o.title}`.slice(0, 140), html, text, idempotencyKey: `opening-int-${openingId}-${profileId}-${to}` }),
      ),
    );
  } catch (e) {
    console.error("sendOpeningInterestAlert", e);
  }
}
