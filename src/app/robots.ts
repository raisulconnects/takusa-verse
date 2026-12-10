import type { MetadataRoute } from "next";
import { SITE_URL } from "../../lib/site";

// Only the public pages are for search engines. Login, register, profile,
// Explore and posts say so themselves with a noindex tag; they aren't
// blocked here, because a blocked page can't be read, so its noindex would
// never be seen. The API is for the app.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: "/api/",
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
