import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const { origin, searchParams } = new URL(request.url);
  const to = searchParams.get("to") === "admin" ? "/admin/login" : "/login";
  return NextResponse.redirect(`${origin}${to}`, { status: 303 });
}
