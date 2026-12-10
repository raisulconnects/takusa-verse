import type { MetadataRoute } from "next";
import { SITE_URL } from "../../lib/site";

// The public pages; everything else needs a login (see robots.ts)
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/about/how-its-built`, changeFrequency: "monthly", priority: 0.5 },
  ];
}
