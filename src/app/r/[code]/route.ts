import { NextResponse, type NextRequest } from "next/server";
import { findReferrer, REF_COOKIE } from "@/lib/referrals";

/** inedx.org/r/abc12345 → remember who invited this visitor for 30 days, then show the home page. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const clean = code.toLowerCase();
  const res = NextResponse.redirect(new URL("/?invited=1", request.url));
  if (await findReferrer(clean)) {
    res.cookies.set(REF_COOKIE, clean, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
    });
  }
  return res;
}
