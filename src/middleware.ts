import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * app.inedx.org   → experts and institutions
 * admin.inedx.org → admin console (served from /admin)
 * On localhost both work: open /admin directly.
 */
export async function middleware(request: NextRequest) {
  const adminHost = process.env.ADMIN_HOST; // e.g. admin.inedx.org
  const host = (request.headers.get("host") ?? "").toLowerCase();
  const { pathname } = request.nextUrl;

  if (adminHost) {
    const onAdminHost = host === adminHost.toLowerCase();

    // The admin console is not reachable from the public app domain.
    if (!onAdminHost && pathname.startsWith("/admin")) {
      return new NextResponse("Not found", { status: 404 });
    }

    // admin.inedx.org/anything → /admin/anything
    if (onAdminHost && !pathname.startsWith("/admin") && !pathname.startsWith("/auth") && !pathname.startsWith("/api")) {
      const url = request.nextUrl.clone();
      url.pathname = pathname === "/" ? "/admin" : `/admin${pathname}`;
      return updateSession(request, url);
    }
  }

  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|brand/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
