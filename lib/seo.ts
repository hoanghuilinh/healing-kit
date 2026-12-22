import type { Metadata } from "next";

import type { Entry } from "./catalog";
import { REPO_URL, SITE_URL } from "./site";

/** Địa chỉ chuẩn và ảnh chia sẻ của một trang. Ảnh do `npm run og` vẽ. */
export function share(path: string, image = "site", alt = "A wall of framed Healing Kit components"): Metadata {
  const images = [{ url: `/og/${image}.jpg`, width: 1200, height: 630, alt }];
  return {
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "Healing Kit", locale: "en_US", url: path, images },
    twitter: { card: "summary_large_image", images },
  };
}

const LICENSE = `${REPO_URL}/blob/main/LICENSE`;

export const siteData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Healing Kit",
  url: SITE_URL,
  description: "Free, open source React components for Tailwind CSS.",
  license: LICENSE,
};

export const componentData = ({ slug, title, kind, description, tags, addedAt }: Entry) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareSourceCode",
      name: title,
      alternateName: kind,
      description,
      url: `${SITE_URL}/components/${slug}`,
      image: `${SITE_URL}/og/${slug}.jpg`,
      codeRepository: `${REPO_URL}/tree/main/registry/kit/${slug}`,
      programmingLanguage: "TypeScript",
      runtimePlatform: "React",
      keywords: tags.join(", "),
      dateCreated: addedAt,
      isAccessibleForFree: true,
      license: LICENSE,
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Components", item: `${SITE_URL}/components` },
        { "@type": "ListItem", position: 2, name: title },
      ],
    },
  ],
});
