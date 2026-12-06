import type { MetadataRoute } from "next";
import { SITE_URL } from "../../lib/site";

// Only the public pages are for search engines. Explore, posts and profiles
// are behind a login, and the API is for the app.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/explore", "/profile", "/login", "/register"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
