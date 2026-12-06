import type { NextConfig } from "next";

/** Standard security headers for every page. */
const securityHeaders = [
  // No other site may show InEdX inside a frame (stops click-jacking tricks).
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  // Browsers must trust the declared file type.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites see only "inedx.org", never full page addresses.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // InEdX never needs the camera, microphone or location.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
];

const nextConfig: NextConfig = {
  // This folder is the project root (there is another package-lock.json in the home folder).
  turbopack: { root: __dirname },
  // Institution logos (up to 1 MB) are uploaded through a server action.
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
