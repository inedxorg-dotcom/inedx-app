import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * For the uptime monitor: 200 when the site and the database both work,
 * 503 when something is down. Shows no private data.
 */
export async function GET() {
  const checks: Record<string, boolean> = { site: true, database: false };
  try {
    const { error } = await createAdminClient().from("profiles").select("id").limit(1);
    checks.database = !error;
  } catch {
    checks.database = false;
  }
  const ok = Object.values(checks).every(Boolean);
  return NextResponse.json(
    { ok, checks, time: new Date().toISOString() },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
