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
  // Always use the secure https:// address (browsers remember this for 2 years).
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // Keeps other windows from reaching into InEdX; still allows the payment popup.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  // This folder is the project root (there is another package-lock.json in the home folder).
  turbopack: { root: __dirname },
  // Don't advertise the framework in every response.
  poweredByHeader: false,
  compress: true,
  images: { formats: ["image/avif", "image/webp"] },
  // Institution logos (up to 1 MB) are uploaded through a server action.
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
