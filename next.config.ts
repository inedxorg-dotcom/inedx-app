import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This folder is the project root (there is another package-lock.json in the home folder).
  turbopack: { root: __dirname },
};

export default nextConfig;
