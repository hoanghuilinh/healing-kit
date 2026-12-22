import type { Metadata } from "next";

import { SetGrid } from "@/components/site/set-grid";
import { share } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Component sets by project",
  description: "React components grouped by what you are making: a landing page, a web app, an AI chat, a shop. One command installs a whole set.",
  ...share("/sets"),
};

export default function SetsPage() {
  return (
    <main id="main" className="mx-auto max-w-[96rem] px-5 pt-4 md:px-10 md:pt-8">
      <h1 className="text-title font-medium">What are you making?</h1>
      <p className="mt-4 mb-14 max-w-xl text-lead text-pretty text-muted-foreground">Each set holds the parts one kind of project needs, in the order you will need them. One command installs all of it.</p>
      <SetGrid heading="h2" first />
    </main>
  );
}
