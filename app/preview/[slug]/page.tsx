import type { Metadata } from "next";

import { PreviewStage } from "@/components/site/preview-stage";
import { catalog } from "@/lib/catalog";

export const dynamicParams = false;
export const metadata: Metadata = { title: "Preview", robots: { index: false } };

export function generateStaticParams() {
  return catalog.map(({ slug }) => ({ slug }));
}

export default async function PreviewPage({ params }: PageProps<"/preview/[slug]">) {
  const { slug } = await params;
  return <PreviewStage slug={slug} page={catalog.some((item) => item.slug === slug && item.category === "pages")} />;
}
