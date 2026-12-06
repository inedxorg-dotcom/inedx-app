import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { SITE } from "@/lib/site";
import { reportError } from "@/lib/alerts";

const FROM = "InEdX <noreply@inedx.org>";

/**
 * Sends one email through Resend (the same service that sends sign-in codes).
 * `idempotencyKey` makes Resend send it at most once, even if we ask twice.
 * Never throws: email problems must not break payments or sign-up.
 */
export async function sendEmail(opts: { to: string; subject: string; html: string; text: string; idempotencyKey?: string }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error("sendEmail: RESEND_API_KEY is not set; email skipped.");
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        ...(opts.idempotencyKey ? { "Idempotency-Key": opts.idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: FROM,
        to: [opts.to],
        reply_to: SITE.supportEmail,
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
      }),
      cache: "no-store",
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      // 409 = Resend already sent this exact email (idempotency): not a problem.
      if (res.status !== 409) {
        await reportError({ where: "Email to a user failed to send", error: `Resend ${res.status}: ${body.slice(0, 300)}`, details: { Subject: opts.subject } });
      }
      return false;
    }
    return true;
  } catch (e) {
    await reportError({ where: "Email to a user failed to send", error: e, details: { Subject: opts.subject } });
    return false;
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://inedx.org").replace(/\/$/, "");
}

/** Welcome + payment confirmation, after an expert's membership payment. Safe to call more than once per order. */
export async function sendWelcomeEmail(orderId: string) {
  try {
    const admin = createAdminClient();
    const { data: pay } = await admin
      .from("payments")
      .select("profile_id, amount_paise, receipt_no, razorpay_payment_id, paid_at, status, purpose")
      .eq("razorpay_order_id", orderId)
      .maybeSingle();
    if (!pay || pay.status !== "paid" || pay.purpose !== "expert_membership" || !pay.profile_id) return;

    const { data: person } = await admin.from("profiles").select("email, full_name").eq("id", pay.profile_id).maybeSingle();
    if (!person?.email) return;

    const { html, text, subject } = welcomeEmail({
      name: person.full_name,
      amountInr: Math.round(pay.amount_paise / 100),
      receiptNo: pay.receipt_no,
      paymentId: pay.razorpay_payment_id,
      paidAt: pay.paid_at ? new Date(pay.paid_at) : new Date(),
    });
    await sendEmail({ to: person.email, subject, html, text, idempotencyKey: `welcome-${orderId}` });
  } catch (e) {
    console.error("sendWelcomeEmail", e);
  }
}

export function welcomeEmail(d: {
  name: string | null;
  amountInr: number;
  receiptNo: string | null;
  paymentId: string | null;
  paidAt: Date;
}) {
  const url = siteUrl();
  const first = d.name?.trim().split(/\s+/)[0];
  const hello = first ? `Welcome to InEdX, ${esc(first)}` : "Welcome to InEdX";
  const date = d.paidAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const amount = `₹${d.amountInr.toLocaleString("en-IN")}`;

  const rows: [string, string][] = [
    ["Amount paid", amount],
    ["Date", date],
    ...(d.receiptNo ? ([["Receipt no.", d.receiptNo]] as [string, string][]) : []),
    ...(d.paymentId ? ([["Payment ID", d.paymentId]] as [string, string][]) : []),
  ];

  const steps: [string, string][] = [
    ["Build your profile", "Upload your resume and AI fills it in for you to check, or fill it in yourself."],
    ["Add what you can teach", "Topics, formats and availability are what institutions look for."],
    ["Share your profile link", "Add it to LinkedIn and your email signature."],
  ];

  const subject = "Welcome to InEdX: your membership is active";

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f3f5f9;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#101828;">
    <div style="display:none;max-height:0;overflow:hidden;">Your ${amount} payment is confirmed. Here's how to get your profile ready.</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f9;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #eaecf0;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:28px 32px 0;">
                <img src="${url}/brand/inedx-logo.png" width="124" height="32" alt="InEdX" style="display:block;border:0;height:32px;width:124px;">
              </td>
            </tr>
            <tr>
              <td style="padding:28px 32px 8px;">
                <p style="margin:0 0 10px;display:inline-block;padding:4px 10px;border-radius:999px;background:#ecfdf3;color:#067647;font-size:13px;font-weight:600;">&#10003; Payment confirmed</p>
                <h1 style="margin:12px 0 10px;font-size:24px;line-height:1.3;font-weight:700;color:#101828;">${hello}</h1>
                <p style="margin:0;font-size:16px;line-height:1.6;color:#475467;">
                  Thank you for joining. Your expert membership is active, and you can start building your profile now.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px 4px;">
                <a href="${url}/expert" style="display:inline-block;background:#203fbe;color:#ffffff;text-decoration:none;font-size:16px;font-weight:600;padding:13px 26px;border-radius:999px;">Build your profile</a>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 4px;">
                <p style="margin:0 0 12px;font-size:13px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:#667085;">Get started</p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  ${steps
                    .map(
                      ([t, b], i) => `<tr>
                    <td width="40" valign="top" style="padding:0 0 16px;">
                      <div style="width:28px;height:28px;border-radius:999px;background:#0b1f66;color:#ffffff;font-size:14px;font-weight:700;line-height:28px;text-align:center;">${i + 1}</div>
                    </td>
                    <td valign="top" style="padding:3px 0 16px;">
                      <p style="margin:0;font-size:15px;font-weight:600;color:#101828;">${t}</p>
                      <p style="margin:2px 0 0;font-size:14px;line-height:1.5;color:#475467;">${b}</p>
                    </td>
                  </tr>`,
                    )
                    .join("")}
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 8px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f9;border-radius:12px;">
                  <tr><td colspan="2" style="padding:16px 18px 6px;font-size:13px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:#667085;">Payment details</td></tr>
                  ${rows
                    .map(
                      ([k, v]) => `<tr>
                    <td style="padding:6px 18px;font-size:14px;color:#475467;">${k}</td>
                    <td align="right" style="padding:6px 18px;font-size:14px;font-weight:600;color:#101828;">${esc(v)}</td>
                  </tr>`,
                    )
                    .join("")}
                  <tr><td colspan="2" style="padding:6px 18px 16px;font-size:13px;line-height:1.5;color:#667085;">
                    On your bank or UPI statement this may appear as <strong>${esc(SITE.statementName)}</strong>.
                    <a href="${url}/expert/receipt" style="color:#203fbe;">View or print your receipt</a>
                  </td></tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px 28px;font-size:14px;line-height:1.6;color:#475467;">
                Questions? Just reply to this email or write to <a href="mailto:${SITE.supportEmail}" style="color:#203fbe;">${SITE.supportEmail}</a>.
                <br>Team InEdX
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px;border-top:1px solid #eaecf0;font-size:12px;line-height:1.6;color:#98a2b3;">
                InEdX · ${esc(SITE.tagline)}<br>
                You're receiving this because you paid for an InEdX expert membership.
                <a href="${url}/refunds" style="color:#98a2b3;">Refund policy</a> · <a href="${url}/privacy" style="color:#98a2b3;">Privacy</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `${first ? `Welcome to InEdX, ${first}` : "Welcome to InEdX"}!`,
    "",
    "Thank you for joining. Your expert membership is active, and you can start building your profile now:",
    `${url}/expert`,
    "",
    "Get started:",
    ...steps.map(([t, b], i) => `${i + 1}. ${t}: ${b}`),
    "",
    "Payment details:",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    `On your bank or UPI statement this may appear as ${SITE.statementName}.`,
    `Receipt: ${url}/expert/receipt`,
    "",
    `Questions? Reply to this email or write to ${SITE.supportEmail}.`,
    "Team InEdX",
  ].join("\n");

  return { subject, html, text };
}

// ---------------------------------------------------------------------
// Blue tick: "You're verified"
// ---------------------------------------------------------------------

/** Written to the audit log once the blue-tick email has actually gone out. */
const VERIFIED_SENT = "email.verified_sent";

/**
 * Sent when an admin gives an expert the blue tick. Each expert gets it once:
 * after it has gone out, removing and re-giving the tick sends nothing.
 */
export async function sendVerifiedEmail(profileId: string) {
  try {
    const admin = createAdminClient();
    const [{ data: person }, { data: expert }, { count }] = await Promise.all([
      admin.from("profiles").select("email, full_name, role, is_verified").eq("id", profileId).maybeSingle(),
      admin.from("expert_profiles").select("slug, is_public").eq("profile_id", profileId).maybeSingle(),
      admin
        .from("audit_log")
        .select("id", { count: "exact", head: true })
        .eq("action", VERIFIED_SENT)
        .eq("target_id", profileId),
    ]);
    if (!person?.email || !person.is_verified || person.role !== "expert") return;
    if ((count ?? 0) > 0) return; // already emailed once, never again

    const { subject, html, text } = verifiedEmail({
      name: person.full_name,
      publicPath: expert?.is_public && expert.slug ? `/e/${expert.slug}` : null,
    });
    // The key also stops a double-tap on "Give blue tick" sending two emails.
    const sent = await sendEmail({ to: person.email, subject, html, text, idempotencyKey: `verified-${profileId}` });
    if (sent) {
      await admin.from("audit_log").insert({ action: VERIFIED_SENT, target_type: "profile", target_id: profileId });
    }
  } catch (e) {
    console.error("sendVerifiedEmail", e);
  }
}

const TICK_SVG_ROW = (url: string) =>
  `<img src="${url}/brand/verified-tick.png" width="56" height="56" alt="Verified" style="display:block;border:0;width:56px;height:56px;">`;

export function verifiedEmail(d: { name: string | null; publicPath: string | null }) {
  const url = siteUrl();
  const first = d.name?.trim().split(/\s+/)[0];
  const hello = first ? `You're verified, ${esc(first)}` : "You're verified";
  const subject = "You're verified on InEdX ✓";
  const cta = d.publicPath
    ? { href: `${url}${d.publicPath}`, label: "See your verified profile" }
    : { href: `${url}/expert/profile#link`, label: "Make your profile public" };

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f3f5f9;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#101828;">
    <div style="display:none;max-height:0;overflow:hidden;">Our team reviewed your profile and added the InEdX blue tick.</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f9;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #eaecf0;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:28px 32px 0;">
                <img src="${url}/brand/inedx-logo.png" width="124" height="32" alt="InEdX" style="display:block;border:0;height:32px;width:124px;">
              </td>
            </tr>
            <tr>
              <td style="padding:32px 32px 8px;">
                ${TICK_SVG_ROW(url)}
                <h1 style="margin:18px 0 10px;font-size:24px;line-height:1.3;font-weight:700;color:#101828;">${hello}</h1>
                <p style="margin:0;font-size:16px;line-height:1.6;color:#475467;">
                  Our team has reviewed your profile and added the InEdX blue tick. It now appears next to your name
                  on your InEdX profile, so institutions can see that we've checked who you are.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:22px 32px 4px;">
                <a href="${cta.href}" style="display:inline-block;background:#203fbe;color:#ffffff;text-decoration:none;font-size:16px;font-weight:600;padding:13px 26px;border-radius:999px;">${cta.label}</a>
              </td>
            </tr>
            <tr>
              <td style="padding:22px 32px 8px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f9;border-radius:12px;">
                  <tr><td style="padding:16px 18px;font-size:14px;line-height:1.6;color:#475467;">
                    <strong style="color:#101828;">Tip:</strong> add your InEdX profile link to LinkedIn and your email signature, so people can see your verified profile.
                    ${d.publicPath ? "" : "<br><br>Your profile is hidden right now. Make it public so others can see your blue tick."}
                  </td></tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px 28px;font-size:14px;line-height:1.6;color:#475467;">
                Questions? Just reply to this email or write to <a href="mailto:${SITE.supportEmail}" style="color:#203fbe;">${SITE.supportEmail}</a>.
                <br>Team InEdX
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px;border-top:1px solid #eaecf0;font-size:12px;line-height:1.6;color:#98a2b3;">
                InEdX · ${esc(SITE.tagline)}<br>
                You're receiving this because you have an InEdX expert account.
                <a href="${url}/privacy" style="color:#98a2b3;">Privacy</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `${first ? `You're verified, ${first}` : "You're verified"}!`,
    "",
    "Our team has reviewed your profile and added the InEdX blue tick. It now appears next to your name on your InEdX profile, so institutions can see that we've checked who you are.",
    "",
    `${cta.label}: ${cta.href}`,
    "",
    "Tip: add your InEdX profile link to LinkedIn and your email signature.",
    ...(d.publicPath ? [] : ["Your profile is hidden right now. Make it public so others can see your blue tick."]),
    "",
    `Questions? Reply to this email or write to ${SITE.supportEmail}.`,
    "Team InEdX",
  ].join("\n");

  return { subject, html, text };
}
