import type { Metadata } from "next";
import Link from "next/link";

import { Bench } from "@/components/site/bench";
import { PropsTable } from "@/components/site/props-table";
import { StructuredData } from "@/components/site/structured-data";
import { Work } from "@/components/site/work";
import { catalog, categories, ENGINES } from "@/lib/catalog";
import { credit, detail, partsOf, sizeOf, tile } from "@/lib/details";
import { highlight, highlightUsage } from "@/lib/highlight";
import { componentData, share } from "@/lib/seo";
import { setsWith } from "@/lib/sets";

export const dynamicParams = false;
export const generateStaticParams = () => catalog.map(({ slug }) => ({ slug }));

type Props = PageProps<"/components/[slug]">;
const find = (slug: string) => catalog.find((entry) => entry.slug === slug)!;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = find((await params).slug);
  return { title: `${entry.title}: ${entry.kind} for React`, description: `${entry.description} Copy the code or install it with the shadcn CLI.`, ...share(`/components/${entry.slug}`, entry.slug, `${entry.title}, ${entry.kind}`) };
}

export default async function ComponentPage({ params }: Props) {
  const entry = find((await params).slug);
  const info = detail(entry.slug);
  const from = credit(info);
  const [codeHtml, usageHtml] = await Promise.all([highlight(info.code, info.spots), highlightUsage(info.usage, info.usageSpots)]);
  const parts = partsOf(entry.slug);
  const needs = [...new Set([entry.slug, ...parts].flatMap((slug) => detail(slug).dependencies))].sort();
  const facts = [ENGINES[entry.engine], sizeOf(entry.slug), needs.length ? `uses ${needs.join(" and ")}` : "no dependencies"].join(", ");
  const related = catalog
    .filter((other) => other.slug !== entry.slug)
    .map((other) => ({ other, score: (other.category === entry.category ? 3 : 0) + other.tags.filter((tag) => entry.tags.includes(tag)).length * 2 + (other.engine === entry.engine ? 0.5 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return (
    <main id="main" className="mx-auto max-w-[96rem] px-5 pt-4 pb-32 md:px-10 md:pt-8">
      <StructuredData data={componentData(entry)} />
      <Bench data={{ entry: { ...tile(entry), description: entry.description, category: entry.category, categoryName: categories[entry.category] }, facts, controls: info.controls, spots: info.spots, code: info.code, codeHtml, usage: info.usage, usageSpots: info.usageSpots, usageHtml, needs, parts: parts.map((slug) => ({ slug, title: find(slug).title })) }}>
        <div className="space-y-10">
          {info.groups.map((group) => (
            <PropsTable key={group.name} {...group} />
          ))}
          <p className="text-label text-muted-foreground">The root element also takes every standard HTML attribute, including className and ref.</p>
        </div>
      </Bench>

      <p className="mt-6 max-w-2xl text-label text-muted-foreground">
        {from ? (
          <>
            {from.adapted ? "Adapted from " : "The idea started with "}
            <a href={from.url} className="text-foreground underline underline-offset-4">{from.name}</a>
            {from.adapted ? `${from.author ? ` by ${from.author}` : ""}. The license is in the third-party notices.` : ". The design and the code were made for this kit."}
          </>
        ) : (
          "Designed and written for this kit."
        )}{" "}
        MIT license: use it anywhere, credit is optional.
      </p>

      {setsWith(entry.slug).map((set) => (
        <p key={set.slug} className="mt-2 text-label text-muted-foreground">
          One of {set.items.length} parts of{" "}
          <Link href={`/sets/${set.slug}`} className="text-foreground underline underline-offset-4">{set.title.toLowerCase().replace("ai", "AI")}</Link>.
        </p>
      ))}

      <section aria-labelledby="related" className="relative mt-24">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <h2 id="related" className="text-title font-medium">Related components</h2>
          <Link href={`/components?category=${entry.category}`} className="inline-flex min-h-11 items-center text-body underline-offset-4 hover:underline">
            All {catalog.filter((other) => other.category === entry.category).length} in {categories[entry.category]}
          </Link>
        </div>
        <div className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {related.map(({ other }) => (
            <Work key={other.slug} entry={tile(other)} describe />
          ))}
        </div>
      </section>
    </main>
  );
}
