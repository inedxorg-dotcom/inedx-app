import type { MetadataRoute } from "next";

/** Makes InEdX installable ("Add to Home screen") with its own icon and splash screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "InEdX",
    short_name: "InEdX",
    description:
      "Verified industry experts for universities, colleges and educational institutions: guest lectures, workshops, FDPs and mentoring.",
    start_url: "/home?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    categories: ["education", "business", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
