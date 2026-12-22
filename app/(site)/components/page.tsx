import type { Metadata } from "next";

import { Browser } from "@/components/site/browser";
import { catalog } from "@/lib/catalog";
import { sizeOf } from "@/lib/details";
import { share } from "@/lib/seo";
import { kits } from "@/lib/sets";

export const metadata: Metadata = {
  title: `${catalog.length} free React components`,
  description: "Free React components for Tailwind CSS: forms, navigation, overlays, data, AI interfaces, motion, blocks and pages.",
  ...share("/components"),
};

export default function ComponentsPage() {
  return (
    <main id="main" className="mx-auto max-w-[96rem] px-5 pt-4 md:px-10 md:pt-8">
      <h1 className="text-title font-medium">Components</h1>
      <Browser entries={catalog.map((entry) => ({ ...entry, size: sizeOf(entry.slug) }))} kits={kits} />
    </main>
  );
}
