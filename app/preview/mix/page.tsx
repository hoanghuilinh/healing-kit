import type { Metadata } from "next";

import { MixPreview } from "@/components/site/mix-preview";

export const metadata: Metadata = { title: "Preview", robots: { index: false } };

/** Runs the mix on /shaders/mix. By itself it takes the same address, `?mix=aurora.film-grain`. */
export default function MixPreviewPage() {
  return <MixPreview />;
}
