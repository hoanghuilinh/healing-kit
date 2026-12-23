import type { Metadata } from "next";

import type { Entry } from "./catalog";
import type { Shader } from "./shaders";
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

const codeData = ({ name, alternateName, description, path, image, repository, tags, addedAt, from }: { name: string; alternateName: string; description: string; path: string; image: string; repository: string; tags: string[]; addedAt?: string; from: { name: string; path: string } }) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareSourceCode",
      name,
      alternateName,
      description,
      url: `${SITE_URL}${path}`,
      image: `${SITE_URL}${image}`,
      codeRepository: `${REPO_URL}/${repository}`,
      programmingLanguage: "TypeScript",
      runtimePlatform: "React",
      keywords: tags.join(", "),
      ...(addedAt && { dateCreated: addedAt }),
      isAccessibleForFree: true,
      license: LICENSE,
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: from.name, item: `${SITE_URL}${from.path}` },
        { "@type": "ListItem", position: 2, name },
      ],
    },
  ],
});

export const componentData = ({ slug, title, kind, description, tags, addedAt }: Entry) =>
  codeData({ name: title, alternateName: kind, description, path: `/components/${slug}`, image: `/og/${slug}.jpg`, repository: `tree/main/registry/kit/${slug}`, tags, addedAt, from: { name: "Components", path: "/components" } });
export const shaderData = ({ id, slug, title, kind, description, tags }: Shader) =>
  codeData({ name: title, alternateName: `${kind} shader`, description, path: `/shaders/${id}`, image: `/og/shader-${id}.jpg`, repository: `blob/main/registry/shaders/${slug}.tsx`, tags, from: { name: "Shaders", path: "/shaders" } });
