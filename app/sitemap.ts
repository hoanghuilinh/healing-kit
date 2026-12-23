import type { MetadataRoute } from "next";

import { catalog } from "@/lib/catalog";
import { sets } from "@/lib/sets";
import { shaders } from "@/lib/shaders";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...["", "/components", "/shaders", "/shaders/mix", "/sets", "/docs", "/changelog"].map((path) => ({ url: `${SITE_URL}${path}` })),
    ...sets.map(({ slug }) => ({ url: `${SITE_URL}/sets/${slug}` })),
    ...shaders.map(({ id }) => ({ url: `${SITE_URL}/shaders/${id}` })),
    ...catalog.map((entry) => ({ url: `${SITE_URL}/components/${entry.slug}`, lastModified: entry.addedAt })),
  ];
}
