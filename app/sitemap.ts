import type { MetadataRoute } from "next";

import { catalog } from "@/lib/catalog";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...["", "/components", "/docs", "/changelog"].map((path) => ({ url: `${SITE_URL}${path}` })),
    ...catalog.map((entry) => ({ url: `${SITE_URL}/components/${entry.slug}`, lastModified: entry.addedAt })),
  ];
}
