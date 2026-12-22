import type { MetadataRoute } from "next";

import { catalog } from "@/lib/catalog";
import { sets } from "@/lib/sets";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...["", "/components", "/sets", "/docs", "/changelog"].map((path) => ({ url: `${SITE_URL}${path}` })),
    ...sets.map(({ slug }) => ({ url: `${SITE_URL}/sets/${slug}` })),
    ...catalog.map((entry) => ({ url: `${SITE_URL}/components/${entry.slug}`, lastModified: entry.addedAt })),
  ];
}
