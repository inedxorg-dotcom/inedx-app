/**
 * Error alerts: when something breaks on the live site, email the InEdX team.
 *
 * - One email per distinct problem per hour (Resend idempotency key), so a
 *   bug hit by 500 visitors sends one email, not 500.
 * - At most MAX_PER_HOUR alert emails per server instance per hour, so the
 *   public browser-error endpoint can't be used to flood the inbox.
 * - Only on the live site (Vercel production). Never throws.
 *
 * Uses fetch only (no Node-only modules) so it also works in edge code.
 */

const FROM = "InEdX Alerts <noreply@inedx.org>";
const MAX_PER_HOUR = 30;

export function alertEmail() {
  return process.env.ALERT_EMAIL || "inedx.org@gmail.com";
}

let windowStart = 0;
let sentInWindow = 0;

/** Small stable hash, so the same error gets the same key. */
export function fingerprint(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Errors Next.js throws on purpose (redirects, 404s); not bugs. */
function isExpected(e: unknown) {
  const digest = (e as { digest?: unknown } | null)?.digest;
  return typeof digest === "string" && /^(NEXT_REDIRECT|NEXT_NOT_FOUND|NEXT_HTTP_ERROR_FALLBACK|DYNAMIC_SERVER_USAGE)/.test(digest);
}

export type AlertInput = {
  /** Where it happened, in plain words, e.g. "Payment webhook". */
  where: string;
  error: unknown;
  /** Extra facts: page path, order id, … (no passwords or card data). */
  details?: Record<string, string | number | null | undefined>;
};

export function buildAlert({ where, error, details }: AlertInput, now = new Date()) {
  const err = error instanceof Error ? error : null;
  const message =
    (err?.message ||
      (typeof error === "string" ? error : (error as { message?: string } | null)?.message) ||
      JSON.stringify(error ?? "Unknown error"))?.slice(0, 500) ?? "Unknown error";
  const stack = (err?.stack ?? "").split("\n").slice(0, 12).join("\n");
  const when = now.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium" });
  const rows = Object.entries({ ...details, Time: `${when} IST` }).filter(([, v]) => v !== undefined && v !== null && v !== "");

  const subject = `🔴 InEdX error: ${where}`.slice(0, 140);
  const text = [
    `Something went wrong on inedx.org.`,
    ``,
    `Where: ${where}`,
    `Error: ${message}`,
    ...rows.map(([k, v]) => `${k}: ${v}`),
    ``,
    stack,
    ``,
    `You'll get at most one email per hour for this same problem.`,
  ].join("\n");

  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f3f5f9;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#101828;">
<div style="max-width:640px;margin:0 auto;background:#fff;border:1px solid #eaecf0;border-top:4px solid #d92d20;border-radius:12px;padding:24px;">
<p style="margin:0 0 4px;font-size:13px;font-weight:600;color:#d92d20;text-transform:uppercase;letter-spacing:.04em;">Error on inedx.org</p>
<h1 style="margin:0 0 16px;font-size:20px;line-height:1.35;">${esc(where)}</h1>
<p style="margin:0 0 16px;font-size:15px;line-height:1.5;background:#fef3f2;border-radius:8px;padding:12px 14px;color:#912018;">${esc(message)}</p>
<table style="font-size:14px;line-height:1.6;border-collapse:collapse;">
${rows.map(([k, v]) => `<tr><td style="padding:2px 16px 2px 0;color:#667085;vertical-align:top;">${esc(k)}</td><td style="padding:2px 0;word-break:break-all;">${esc(String(v))}</td></tr>`).join("")}
</table>
${stack ? `<pre style="margin:16px 0 0;padding:12px;background:#f9fafb;border-radius:8px;font-size:12px;line-height:1.5;white-space:pre-wrap;word-break:break-all;color:#344054;">${esc(stack)}</pre>` : ""}
<p style="margin:18px 0 0;font-size:13px;color:#667085;">You'll get at most one email per hour for this same problem. Forward this email to your developer to fix it.</p>
</div></body></html>`;

  const hour = Math.floor(now.getTime() / 3_600_000);
  const key = `alert-${fingerprint(`${where}|${message}`)}-${hour}`;
  return { subject, text, html, key };
}

/** Email the team about an error. Safe to call anywhere; never throws. */
export async function reportError(input: AlertInput): Promise<void> {
  try {
    console.error(`[alert] ${input.where}`, input.error, input.details ?? "");
    if (isExpected(input.error)) return;
    if (process.env.VERCEL_ENV !== "production") return; // no emails from previews or your laptop
    const apiKey = process.env.RESEND_API_KEY;

    const now = Date.now();
    if (now - windowStart > 3_600_000) {
      windowStart = now;
      sentInWindow = 0;
    }
    if (sentInWindow >= MAX_PER_HOUR) return;
    sentInWindow++;

    const { subject, text, html, key } = buildAlert(input);
    await saveProblem(input, key);
    if (!apiKey) return;
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify({ from: FROM, to: [alertEmail()], subject, html, text }),
      cache: "no-store",
    }).catch(() => undefined);
  } catch (e) {
    console.error("reportError failed", e);
  }
}

// The same problem is saved once per hour per server, like the email.
const savedKeys = new Set<string>();

/** Admin → Problems: keeps a list of what went wrong, so nothing depends on reading email. */
async function saveProblem(input: AlertInput, key: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey || savedKeys.has(key)) return;
  if (savedKeys.size > 500) savedKeys.clear();
  savedKeys.add(key);
  const err = input.error as { message?: unknown } | null;
  const message = String(
    input.error instanceof Error ? input.error.message : typeof input.error === "string" ? input.error : (err?.message ?? JSON.stringify(input.error ?? "")),
  ).slice(0, 1000);
  await fetch(`${url}/rest/v1/audit_log`, {
    method: "POST",
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ action: "problem", target_type: input.where.slice(0, 200), details: { message, ...input.details } }),
    cache: "no-store",
  }).catch(() => undefined);
}
