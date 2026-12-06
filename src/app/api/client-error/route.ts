import { NextResponse } from "next/server";
import { z } from "zod";
import { reportError } from "@/lib/alerts";

const Body = z.object({
  message: z.string().max(1000),
  digest: z.string().max(100).optional(),
  path: z.string().max(300).optional(),
  stack: z.string().max(4000).optional(),
});

/** The error screens in the browser post here so the team gets an email. */
export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 204 });
  const { message, digest, path, stack } = parsed.data;

  const error = new Error(message);
  error.stack = stack ? `${message}\n${stack}` : "";
  await reportError({
    where: "Screen error in a visitor's browser",
    error,
    details: {
      Page: path?.split("?")[0],
      "Error id": digest,
      Browser: request.headers.get("user-agent")?.slice(0, 200),
    },
  });
  return new NextResponse(null, { status: 204 });
}
