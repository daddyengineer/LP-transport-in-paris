import type { MetadataRoute } from "next";
import { ROUTE_PAGES, SITE } from "@/lib/route-pages";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date("2026-12-05T00:00:00.000Z");
  return [
    { url: `${SITE}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    ...ROUTE_PAGES.map((route) => ({
      url: `${SITE}/${route.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
