import type { Metadata } from "next";

import { Browser } from "@/components/site/browser";
import { catalog } from "@/lib/catalog";
import { sizeOf } from "@/lib/details";

export const metadata: Metadata = {
  title: "All components",
  description: "Free React components for Tailwind CSS: forms, navigation, overlays, data, AI interfaces, motion, blocks and pages.",
  alternates: { canonical: "/components" },
};

export default function ComponentsPage() {
  return (
    <main id="main" className="mx-auto max-w-[96rem] px-5 pt-4 md:px-10 md:pt-8">
      <h1 className="text-title font-medium">Components</h1>
      <Browser entries={catalog.map((entry) => ({ ...entry, size: sizeOf(entry.slug) }))} />
    </main>
  );
}
