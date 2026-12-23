import Link from "next/link";
import { ArrowRightIcon } from "@healing-icons/react";

import { SetGrid } from "@/components/site/set-grid";
import { ShaderWall } from "@/components/site/shader-wall";
import { TryIt } from "@/components/site/try-it";
import { StructuredData } from "@/components/site/structured-data";
import { Work } from "@/components/site/work";
import wall from "@/data/wall.json";
import { catalog, categories, type Category } from "@/lib/catalog";
import { tile } from "@/lib/details";
import { share, siteData } from "@/lib/seo";
import { sets } from "@/lib/sets";

// Treo kiểu salon: ba cột rộng khác nhau, mép dưới không thẳng hàng. Trên màn hình nhỏ các cột tan ra thành một dãy theo `order`.
const LEFT = ["command-bar", "dock", "stay-picker"];
const MIDDLE = ["dither-sky", "image-accordion"];
const RIGHT = ["tear-ticket", "stack-deck"];
const BASE = ["studio-dashboard", "lane-board"];
const ORDER: Record<string, string> = {
  "dither-sky": "max-lg:order-1 max-lg:sm:col-span-2",
  "command-bar": "max-lg:order-2",
  "tear-ticket": "max-lg:order-3",
  dock: "max-lg:order-4 max-sm:hidden",
  "stack-deck": "max-lg:order-5 max-sm:hidden",
  "image-accordion": "max-lg:order-6 max-lg:sm:col-span-2 max-sm:hidden",
  "studio-dashboard": "max-lg:order-7 max-lg:sm:col-span-2",
  "lane-board": "max-lg:order-8 max-lg:sm:col-span-2 max-sm:hidden",
  "stay-picker": "max-lg:order-9 max-lg:sm:col-span-2",
};

export const metadata = share("/");

export default function HomePage() {
  const hang = (slugs: string[]) =>
    slugs.map((slug) => {
      const entry = catalog.find((e) => e.slug === slug)!;
      const { width, height } = wall.find((w) => w.slug === slug)!;
      return <Work key={slug} entry={tile(entry)} width={width} height={height} still="/thumbs/wall" run="seen" eager={slug === "dither-sky"} heading="h2" className={ORDER[slug]} />;
    });
  // Mới nhất trước, mỗi danh mục một cái để sáu ô không giống nhau.
  const fresh = [...catalog]
    .filter((e) => !wall.some((w) => w.slug === e.slug))
    .sort((a, b) => b.batch - a.batch)
    .filter((e, i, all) => all.findIndex((other) => other.category === e.category) === i)
    .slice(0, 6);
  const used = (Object.keys(categories) as Category[]).map((key) => ({ key, entries: catalog.filter((e) => e.category === key) })).filter((c) => c.entries.length);

  return (
    <main id="main" className="mx-auto max-w-[96rem] px-5 md:px-10">
      <StructuredData data={siteData} />
      <div className="grid gap-x-8 gap-y-12 pt-8 sm:grid-cols-2 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_minmax(0,3fr)] lg:gap-x-10 lg:gap-y-14 lg:pt-10">
        <div className="contents lg:flex lg:flex-col lg:gap-14">
          <div className="relative sm:col-span-2 lg:pb-2">
            <h1 className="text-display font-medium text-balance">React components you can take home</h1>
            <p className="mt-6 max-w-md text-lead text-pretty text-muted-foreground">Free and open source, for Tailwind CSS. Try one, tune it, then copy the code or install it with the shadcn CLI.</p>
            <Link href="/components" className="mt-8 inline-flex h-12 items-center gap-2.5 rounded-full bg-primary px-6 text-body font-medium text-primary-foreground hover:bg-primary/85">
              Browse all {catalog.length}
              <ArrowRightIcon size={18} />
            </Link>
          </div>
          {hang(LEFT)}
        </div>
        <div className="contents lg:col-span-2 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)] lg:content-start lg:gap-x-10 lg:gap-y-14">
          <div className="contents lg:flex lg:flex-col lg:gap-14">{hang(MIDDLE)}</div>
          <div className="contents lg:flex lg:flex-col lg:gap-14">{hang(RIGHT)}</div>
          <div className="contents lg:col-span-2 lg:flex lg:flex-col lg:gap-14">{hang(BASE)}</div>
        </div>
      </div>

      <TryIt />

      <ShaderWall />

      <section aria-labelledby="making" className="relative mt-32">
        <h2 id="making" className="text-title font-medium">What are you making?</h2>
        <p className="mt-4 mb-12 max-w-md text-lead text-pretty text-muted-foreground">Take a whole set with one command, or go through it piece by piece.</p>
        <SetGrid limit={8} />
        <Link href="/sets" className="group mt-14 inline-flex min-h-11 items-center gap-2.5 text-lead font-medium underline-offset-4 hover:underline">
          See all {sets.length} sets
          <ArrowRightIcon size={20} className="transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none" />
        </Link>
      </section>

      <section aria-labelledby="rooms" className="relative mt-32 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <h2 id="rooms" className="text-title font-medium">Or look for one thing</h2>
        <ul className="flex flex-wrap gap-x-7 gap-y-1">
          {used.map(({ key, entries }) => (
            <li key={key}>
              <Link href={`/components?category=${key}`} className="group flex min-h-11 items-start gap-1.5 text-title font-medium underline-offset-4 hover:underline">
                {categories[key]}
                <span className="pt-0.5 text-label font-normal text-muted-foreground">{entries.length}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {fresh.length > 2 && (
        <section aria-labelledby="new" className="relative mt-32">
          <h2 id="new" className="text-title font-medium">New on the wall</h2>
          <div className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {fresh.map((entry) => (
              <Work key={entry.slug} entry={tile(entry)} describe />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
