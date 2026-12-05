import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: "https://transportinparis.com/sitemap.xml",
    host: "https://transportinparis.com",
  };
}
