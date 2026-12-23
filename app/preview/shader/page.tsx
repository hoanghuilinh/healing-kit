import type { Metadata } from "next";

import { ShaderPreview } from "@/components/site/shader-preview";

export const metadata: Metadata = { title: "Preview", robots: { index: false } };

/** One page for every shader, `?id=twirl`. The shader itself loads on its own. */
export default function ShaderPreviewPage() {
  return <ShaderPreview />;
}
