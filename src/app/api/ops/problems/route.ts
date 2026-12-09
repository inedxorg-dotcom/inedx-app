import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Read-only list of recent problems for the automatic checker (a scheduled Claude agent).
 * Protected by OPS_TOKEN. Personal details (emails, names, file paths, user ids) are removed,
 * so this token can only ever reveal error messages.
 *
 * GET /api/ops/problems?hours=14   Authorization: Bearer <OPS_TOKEN>
 */
const PRIVATE_KEY = /(e-?mail|expert|user|name|phone|file|path|id)$/i;
const scrub = (s: string) =>
  s
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]")
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "[id]");

function authorized(request: Request) {
  const token = process.env.OPS_TOKEN;
  if (!token || token.length < 32) return false;
  const given = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(given);
  const b = Buffer.from(token);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Not allowed." }, { status: 401 });

  const hours = Math.min(Math.max(Number(new URL(request.url).searchParams.get("hours")) || 14, 1), 24 * 7);
  const since = new Date(Date.now() - hours * 3_600_000).toISOString();

  const { data, error } = await createAdminClient()
    .from("audit_log")
    .select("created_at, target_type, details")
    .eq("action", "problem")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const problems = (data ?? []).map((r) => {
    const details = Object.fromEntries(
      Object.entries((r.details ?? {}) as Record<string, unknown>)
        .filter(([k]) => !PRIVATE_KEY.test(k))
        .map(([k, v]) => [k, scrub(String(v)).slice(0, 1500)]),
    );
    return { at: r.created_at, where: r.target_type, ...details };
  });
  return NextResponse.json({ since, count: problems.length, problems }, { headers: { "Cache-Control": "no-store" } });
}
