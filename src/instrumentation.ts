import type { Instrumentation } from "next";
import { reportError } from "@/lib/alerts";

/**
 * Next.js calls this for every uncaught server error: pages, server actions,
 * API routes and middleware. We email the team (see lib/alerts.ts).
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const kind = { render: "Page", route: "API", action: "Form / button action", middleware: "Middleware" }[context.routeType];
  await reportError({
    where: `${kind} ${context.routePath}`,
    error,
    details: {
      // Path only: query strings can hold sign-in codes.
      Page: request.path.split("?")[0],
      Method: request.method,
      "Error id": (error as { digest?: string } | null)?.digest,
    },
  });
};
