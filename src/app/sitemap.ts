import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const now = new Date();
  const pages: [string, number, MetadataRoute.Sitemap[number]["changeFrequency"]][] = [
    ["", 1, "weekly"],
    ["/signup?as=expert", 0.8, "monthly"],
    ["/signup?as=institution", 0.8, "monthly"],
    ["/contact", 0.6, "monthly"],
    ["/terms", 0.3, "yearly"],
    ["/privacy", 0.3, "yearly"],
    ["/refunds", 0.3, "yearly"],
    ["/shipping", 0.3, "yearly"],
    ["/cookies", 0.3, "yearly"],
  ];
  return pages.map(([p, priority, changeFrequency]) => ({ url: `${base}${p}`, lastModified: now, changeFrequency, priority }));
}
