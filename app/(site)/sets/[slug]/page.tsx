import type { Metadata } from "next";

import { SetBench } from "@/components/site/set-bench";
import { share } from "@/lib/seo";
import { sets } from "@/lib/sets";

export const dynamicParams = false;
export const generateStaticParams = () => sets.map(({ slug }) => ({ slug }));

type Props = PageProps<"/sets/[slug]">;
const find = (slug: string) => sets.find((set) => set.slug === slug)!;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, title, line, items } = find((await params).slug);
  return { title: `${title}: ${items.length} React components`, description: `${line} Free, for Tailwind CSS, installed with one command.`, ...share(`/sets/${slug}`, `set-${slug}`, `${title}, three of its components`) };
}

export default async function SetPage({ params }: Props) {
  const { title, line, items } = find((await params).slug);
  return (
    <main id="main" className="mx-auto max-w-[96rem] px-5 pt-4 md:px-10 md:pt-8">
      <SetBench title={title} line={line} items={items} />
    </main>
  );
}
