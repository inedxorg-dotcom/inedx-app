import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email";
import { alertEmail, reportError } from "@/lib/alerts";
import { SITE } from "@/lib/site";
import { ENGAGEMENT_TYPES, labelFor } from "@/lib/expert-constants";
import { DECLINE_REASONS, formatDay, formatInr } from "@/lib/request-constants";

/*
 * Emails for the institution network: requests, replies, team, verification.
 * Every sender looks the facts up itself (never trusts the caller), never throws,
 * and uses an idempotency key so a retry can't send the same email twice.
 */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const site = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "https://inedx.org").replace(/\/$/, "");
/** The admin console: admin.<domain> when ADMIN_HOST is set, otherwise /admin on the main site. */
const adminUrl = (path: string) =>
  process.env.ADMIN_HOST ? `https://${process.env.ADMIN_HOST}/${path}` : `${site()}/admin/${path}`;
const first = (name: string | null | undefined) => name?.trim().split(/\s+/)[0] || null;

export type Simple = {
  preheader: string;
  badge?: { text: string; tone: "success" | "warn" | "brand" | "danger" };
  title: string;
  intro: string;
  rows?: [string, string | null | undefined][];
  quote?: string | null;
  cta?: { href: string; label: string };
  footnote?: string;
  reason: string; // why they get this email
};

const TONES = {
  success: ["#ecfdf3", "#067647"],
  warn: ["#fffaeb", "#b54708"],
  brand: ["#eef2ff", "#203fbe"],
  danger: ["#fef3f2", "#b42318"],
} as const;

/** One clean template for every notification. */
export function simpleEmail(m: Simple) {
  const url = site();
  const rows = (m.rows ?? []).filter((r): r is [string, string] => Boolean(r[1]));
  const cta = m.cta ? { ...m.cta, href: m.cta.href.startsWith("http") ? m.cta.href : `${url}${m.cta.href}` } : null;
  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f3f5f9;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#101828;">
    <div style="display:none;max-height:0;overflow:hidden;">${esc(m.preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f9;padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #eaecf0;border-radius:16px;overflow:hidden;">
          <tr><td style="padding:28px 32px 0;">
            <img src="${url}/brand/inedx-logo.png" width="124" height="32" alt="InEdX" style="display:block;border:0;height:32px;width:124px;">
          </td></tr>
          <tr><td style="padding:28px 32px 8px;">
            ${m.badge ? `<p style="margin:0 0 12px;display:inline-block;padding:4px 10px;border-radius:999px;background:${TONES[m.badge.tone][0]};color:${TONES[m.badge.tone][1]};font-size:13px;font-weight:600;">${esc(m.badge.text)}</p>` : ""}
            <h1 style="margin:0 0 10px;font-size:22px;line-height:1.35;font-weight:700;color:#101828;">${esc(m.title)}</h1>
            <p style="margin:0;font-size:16px;line-height:1.6;color:#475467;">${esc(m.intro)}</p>
          </td></tr>
          ${
            rows.length
              ? `<tr><td style="padding:16px 32px 4px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f9;border-radius:12px;">
              ${rows
                .map(
                  ([k, v], i) => `<tr>
                <td valign="top" style="padding:${i === 0 ? 14 : 6}px 16px ${i === rows.length - 1 ? 14 : 6}px;font-size:14px;color:#667085;width:38%;">${esc(k)}</td>
                <td valign="top" style="padding:${i === 0 ? 14 : 6}px 16px ${i === rows.length - 1 ? 14 : 6}px;font-size:14px;font-weight:600;color:#101828;">${esc(v)}</td>
              </tr>`,
                )
                .join("")}
            </table>
          </td></tr>`
              : ""
          }
          ${m.quote ? `<tr><td style="padding:12px 32px 0;"><p style="margin:0;padding:12px 16px;border-left:3px solid #d0d5dd;font-size:15px;line-height:1.6;color:#344054;white-space:pre-line;">${esc(m.quote)}</p></td></tr>` : ""}
          ${cta ? `<tr><td style="padding:22px 32px 4px;"><a href="${esc(cta.href)}" style="display:inline-block;background:#203fbe;color:#ffffff;text-decoration:none;font-size:16px;font-weight:600;padding:13px 26px;border-radius:999px;">${esc(cta.label)}</a></td></tr>` : ""}
          <tr><td style="padding:20px 32px 28px;font-size:14px;line-height:1.6;color:#475467;">
            ${m.footnote ? `${esc(m.footnote)}<br><br>` : ""}Questions? Reply to this email or write to <a href="mailto:${SITE.supportEmail}" style="color:#203fbe;">${SITE.supportEmail}</a>.<br>Team InEdX
          </td></tr>
          <tr><td style="padding:16px 32px;border-top:1px solid #eaecf0;font-size:12px;line-height:1.6;color:#98a2b3;">
            InEdX · ${esc(SITE.tagline)}<br>${esc(m.reason)} <a href="${url}/privacy" style="color:#98a2b3;">Privacy</a>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
  const text = [
    m.title,
    "",
    m.intro,
    ...(rows.length ? ["", ...rows.map(([k, v]) => `${k}: ${v}`)] : []),
    ...(m.quote ? ["", `"${m.quote}"`] : []),
    ...(cta ? ["", `${cta.label}: ${cta.href}`] : []),
    ...(m.footnote ? ["", m.footnote] : []),
    "",
    `Questions? Write to ${SITE.supportEmail}.`,
    "Team InEdX",
  ].join("\n");
  return { html, text };
}

type RequestFacts = {
  id: string;
  status: string;
  engagement_type: string;
  topic: string;
  details: string | null;
  mode: string;
  location: string | null;
  preferred_date: string | null;
  date_note: string | null;
  duration: string | null;
  audience: string | null;
  audience_size: number | null;
  fee_offered_inr: number | null;
  expert_message: string | null;
  decline_reason: string | null;
  decline_note: string | null;
  institution: { name: string; city: string | null } | null;
  expert: { email: string; full_name: string | null } | null;
  requester: { email: string; full_name: string | null } | null;
};

async function loadRequest(id: string): Promise<RequestFacts | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("engagement_requests")
    .select(
      "id, status, engagement_type, topic, details, mode, location, preferred_date, date_note, duration, audience, audience_size, fee_offered_inr, expert_message, decline_reason, decline_note, institution:institutions(name, city), expert_row:expert_profiles(profile:profiles(email, full_name)), requester:profiles!engagement_requests_created_by_fkey(email, full_name)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const row = data as unknown as RequestFacts & { expert_row: { profile: RequestFacts["expert"] } | null };
  return { ...row, expert: row.expert_row?.profile ?? null };
}

function when(r: RequestFacts) {
  return [formatDay(r.preferred_date), r.date_note].filter(Boolean).join(" · ") || "To be agreed";
}

function requestRows(r: RequestFacts): [string, string | null][] {
  return [
    ["Type", labelFor(ENGAGEMENT_TYPES, r.engagement_type)],
    ["Topic", r.topic],
    ["When", when(r)],
    ["Format", r.mode === "online" ? "Online" : `In person${r.location ? `, ${r.location}` : ""}`],
    ["Duration", r.duration],
    ["Audience", [r.audience, r.audience_size ? `about ${r.audience_size} people` : null].filter(Boolean).join(", ") || null],
    ["Fee offered", r.fee_offered_inr != null ? formatInr(r.fee_offered_inr) : "To be discussed"],
  ];
}

/** New request → the expert. */
export async function sendNewRequestEmail(requestId: string) {
  try {
    const r = await loadRequest(requestId);
    if (!r?.expert?.email || r.status !== "sent") return;
    const inst = r.institution?.name ?? "An institution";
    const { html, text } = simpleEmail({
      preheader: `${inst} would like you for a ${labelFor(ENGAGEMENT_TYPES, r.engagement_type).toLowerCase()}.`,
      badge: { text: "New request", tone: "brand" },
      title: `${inst} sent you a request`,
      intro: `Hi ${first(r.expert.full_name) ?? "there"}, ${inst}${r.institution?.city ? `, ${r.institution.city}` : ""} would like to work with you. Please accept or decline so they can plan.`,
      rows: requestRows(r),
      quote: r.details,
      cta: { href: `/expert/requests/${r.id}`, label: "View and reply" },
      footnote: "Your phone number and email are shared with the institution only if you accept.",
      reason: "You're receiving this because an institution sent you a request on InEdX.",
    });
    await sendEmail({ to: r.expert.email, subject: `New request from ${inst}: ${r.topic}`.slice(0, 140), html, text, idempotencyKey: `req-new-${r.id}` });
  } catch (e) {
    console.error("sendNewRequestEmail", e);
  }
}

/** Expert accepted or declined → the person who sent the request. */
export async function sendRequestReplyEmail(requestId: string) {
  try {
    const r = await loadRequest(requestId);
    if (!r?.requester?.email || !["accepted", "declined"].includes(r.status)) return;
    const expert = r.expert?.full_name?.trim() || "The expert";
    const accepted = r.status === "accepted";
    const reason = DECLINE_REASONS.find((d) => d.key === r.decline_reason)?.label;
    const { html, text } = simpleEmail({
      preheader: accepted ? `${expert} accepted your request.` : `${expert} can't take this one.`,
      badge: accepted ? { text: "✓ Accepted", tone: "success" } : { text: "Declined", tone: "warn" },
      title: accepted ? `${expert} accepted your request` : `${expert} declined your request`,
      intro: accepted
        ? `Good news. ${expert} accepted "${r.topic}". Their phone number and email are now on the request page, so you can agree the details directly.`
        : `${expert} can't take "${r.topic}" this time.${reason ? ` Reason: ${reason}.` : ""} You can find other experts on InEdX.`,
      rows: accepted ? [["Type", labelFor(ENGAGEMENT_TYPES, r.engagement_type)], ["When", when(r)]] : [],
      quote: accepted ? r.expert_message : r.decline_note,
      cta: accepted ? { href: `/institution/requests/${r.id}`, label: "See contact details" } : { href: "/institution/experts", label: "Find another expert" },
      reason: "You're receiving this because you sent a request on InEdX.",
    });
    await sendEmail({
      to: r.requester.email,
      subject: (accepted ? `Accepted: ${r.topic}` : `Declined: ${r.topic}`).slice(0, 140),
      html,
      text,
      idempotencyKey: `req-${r.status}-${r.id}`,
    });
  } catch (e) {
    console.error("sendRequestReplyEmail", e);
  }
}

/** After an institution sign-up: tell the InEdX team; if a colleague joined, ask the owner to approve them. */
export async function sendInstitutionJoinedEmails(institutionId: string, profileId: string) {
  try {
    const admin = createAdminClient();
    const [{ data: inst }, { data: person }, { data: member }] = await Promise.all([
      admin.from("institutions").select("name, city, email_domain, status, auto_verified").eq("id", institutionId).maybeSingle(),
      admin.from("profiles").select("email, full_name").eq("id", profileId).maybeSingle(),
      admin.from("institution_members").select("designation, member_role, approved").eq("institution_id", institutionId).eq("profile_id", profileId).maybeSingle(),
    ]);
    if (!inst || !person || !member) return;
    const who = [person.full_name, member.designation].filter(Boolean).join(", ") || person.email;

    if (member.member_role === "owner") {
      // New institution → InEdX team.
      const needsReview = inst.status === "pending";
      const { html, text } = simpleEmail({
        preheader: `${inst.name} joined InEdX.`,
        badge: needsReview ? { text: "Needs your review", tone: "warn" } : { text: "Verified automatically", tone: "success" },
        title: `New institution: ${inst.name}`,
        intro: needsReview
          ? "A new institution signed up and is waiting for review in the admin console."
          : "A new institution signed up and was verified automatically because the official email domain matches. Check it in the admin console.",
        rows: [
          ["Institution", inst.name],
          ["City", inst.city],
          ["Signed up by", who],
          ["Email", person.email],
          ["Domain", `@${inst.email_domain}`],
        ],
        cta: { href: adminUrl(`institutions?status=${inst.status}`), label: "Open admin console" },
        reason: "You're receiving this as an InEdX admin.",
      });
      await sendEmail({ to: alertEmail(), subject: `${needsReview ? "Review" : "New"}: ${inst.name} joined InEdX`, html, text, idempotencyKey: `inst-new-${institutionId}` });
    } else if (!member.approved) {
      // Colleague waiting → every owner of this institution.
      const { data: owners } = await admin
        .from("institution_members")
        .select("profile:profiles(email, full_name)")
        .eq("institution_id", institutionId)
        .eq("member_role", "owner")
        .eq("approved", true);
      for (const o of (owners ?? []) as unknown as { profile: { email: string; full_name: string | null } | null }[]) {
        if (!o.profile?.email) continue;
        const { html, text } = simpleEmail({
          preheader: `${who} wants to join ${inst.name} on InEdX.`,
          badge: { text: "Approval needed", tone: "warn" },
          title: `${person.full_name?.trim() || "A colleague"} wants to join your team`,
          intro: `${who} (${person.email}) signed up for ${inst.name} on InEdX. Approve them if they work with you, so they can search experts and send requests.`,
          cta: { href: "/institution/team", label: "Review team" },
          reason: `You're receiving this because you manage ${inst.name} on InEdX.`,
        });
        await sendEmail({ to: o.profile.email, subject: `Approve ${person.full_name?.trim() || person.email} for ${inst.name}`, html, text, idempotencyKey: `team-${institutionId}-${profileId}` });
      }
    }
  } catch (e) {
    console.error("sendInstitutionJoinedEmails", e);
  }
}

/** Admin approved an institution → its owner. */
export async function sendInstitutionVerifiedEmail(institutionId: string) {
  try {
    const admin = createAdminClient();
    const { data: inst } = await admin.from("institutions").select("name, status").eq("id", institutionId).maybeSingle();
    if (inst?.status !== "verified") return;
    const { data: owners } = await admin
      .from("institution_members")
      .select("profile:profiles(email, full_name)")
      .eq("institution_id", institutionId)
      .eq("member_role", "owner");
    for (const o of (owners ?? []) as unknown as { profile: { email: string; full_name: string | null } | null }[]) {
      if (!o.profile?.email) continue;
      const { html, text } = simpleEmail({
        preheader: `${inst.name} is verified on InEdX.`,
        badge: { text: "✓ Verified", tone: "success" },
        title: `${inst.name} is verified`,
        intro: `Hi ${first(o.profile.full_name) ?? "there"}, our team has verified your institution. You can now search verified industry experts and send them requests for guest lectures, workshops, FDPs and more.`,
        cta: { href: "/institution/experts", label: "Find experts" },
        footnote: "You agree any fee directly with the expert. InEdX takes no commission.",
        reason: `You're receiving this because you registered ${inst.name} on InEdX.`,
      });
      await sendEmail({ to: o.profile.email, subject: `${inst.name} is verified on InEdX`, html, text, idempotencyKey: `inst-verified-${institutionId}` });
    }
  } catch (e) {
    console.error("sendInstitutionVerifiedEmail", e);
  }
}

/** Who hears about every new sign-up. SIGNUP_ALERT_EMAILS (comma-separated) overrides the default. */
export function signupAlertEmails() {
  return (process.env.SIGNUP_ALERT_EMAILS || "ramanpushkar@gmail.com,ariartech@gmail.com")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** New sign-up (expert or institution) → the InEdX founders. Sent once per person and type. */
export async function sendSignupAlert(profileId: string, kind: "expert" | "institution") {
  try {
    const admin = createAdminClient();
    const { data: person } = await admin.from("profiles").select("email, full_name, created_at").eq("id", profileId).maybeSingle();
    if (!person) return;

    let rows: [string, string | null | undefined][] = [
      ["Name", person.full_name],
      ["Email", person.email],
      ...(kind === "expert" ? ([["Payment", "Not paid yet (₹299). You'll get another email when they pay."]] as [string, string][]) : []),
    ];
    let title = `New expert: ${person.full_name?.trim() || person.email}`;
    let intro = "A new industry expert just signed up on InEdX. They still need to pay ₹299 to activate.";

    if (kind === "institution") {
      const { data: m } = await admin
        .from("institution_members")
        .select("designation, phone, member_role, approved, institution:institutions(name, city, status)")
        .eq("profile_id", profileId)
        .maybeSingle();
      const inst = (m as unknown as { institution: { name: string; city: string | null; status: string } | null } | null)?.institution;
      const member = m as { designation?: string | null; phone?: string | null; member_role?: string } | null;
      title = `New institution sign-up: ${inst?.name ?? person.email}`;
      intro =
        member?.member_role === "owner"
          ? inst?.status === "pending"
            ? "A new institution signed up on InEdX and is waiting for review in the admin console."
            : "A new institution signed up on InEdX and was verified automatically (official email domain)."
          : `A colleague joined ${inst?.name ?? "an institution"} that is already on InEdX.`;
      rows = [
        ["Institution", inst?.name],
        ["City", inst?.city],
        ...rows,
        ["Designation", member?.designation],
        ["Phone", member?.phone],
      ];
    }

    const when = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
    const { html, text } = simpleEmail({
      preheader: title,
      badge: { text: kind === "expert" ? "New expert" : "New institution", tone: "brand" },
      title,
      intro,
      rows: [...rows, ["Signed up", `${when} IST`]],
      cta: {
        href: adminUrl(kind === "expert" ? "experts?filter=all" : "institutions"),
        label: "Open admin console",
      },
      reason: "You're receiving this because you're on the InEdX sign-up alert list.",
    });
    for (const to of signupAlertEmails()) {
      await sendEmail({ to, subject: title, html, text, idempotencyKey: `signup-${kind}-${profileId}-${to}` });
    }
  } catch (e) {
    await reportError({ where: "Founder alert email failed (sendSignupAlert)", error: e });
  }
}

/** An expert's ₹299 went through → the InEdX founders. Sent once per order. */
export async function sendPaidAlert(orderId: string) {
  try {
    const admin = createAdminClient();
    const { data: pay } = await admin
      .from("payments")
      .select("profile_id, amount_paise, receipt_no, razorpay_payment_id, paid_at, status, purpose, created_at")
      .eq("razorpay_order_id", orderId)
      .maybeSingle();
    if (!pay || pay.status !== "paid" || pay.purpose !== "expert_membership" || !pay.profile_id) return;

    const [{ data: person }, { count: paidExperts }] = await Promise.all([
      admin.from("profiles").select("email, full_name, created_at").eq("id", pay.profile_id).maybeSingle(),
      admin.from("expert_profiles").select("profile_id", { count: "exact", head: true }).eq("membership_status", "active"),
    ]);
    if (!person) return;

    const ist = (iso: string | null | undefined) =>
      iso ? `${new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })} IST` : null;
    const amount = `₹${Math.round(pay.amount_paise / 100).toLocaleString("en-IN")}`;
    const name = person.full_name?.trim() || person.email;

    const { html, text } = simpleEmail({
      preheader: `${name} paid ${amount}.`,
      badge: { text: `Paid ${amount}`, tone: "success" },
      title: `✅ Expert paid: ${name}`,
      intro: `${name} paid the ${amount} membership. Their account is now active and they can build their profile.`,
      rows: [
        ["Name", person.full_name],
        ["Email", person.email],
        ["Payment", `Paid ${amount}`],
        ["Receipt no.", pay.receipt_no],
        ["Razorpay payment ID", pay.razorpay_payment_id],
        ["Paid on", ist(pay.paid_at)],
        ["Signed up on", ist(person.created_at)],
        ["Paid experts so far", paidExperts != null ? String(paidExperts) : null],
      ],
      cta: { href: adminUrl("payments"), label: "Open payments" },
      reason: "You're receiving this because you're on the InEdX sign-up alert list.",
    });
    for (const to of signupAlertEmails()) {
      await sendEmail({ to, subject: `✅ Paid ${amount}: ${name}`, html, text, idempotencyKey: `paid-${orderId}-${to}` });
    }
  } catch (e) {
    await reportError({ where: "Founder alert email failed (sendPaidAlert)", error: e });
  }
}
