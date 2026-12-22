"use client";

import * as React from "react";
import Link from "next/link";

import type { Entry } from "@/lib/categories";

import { picture } from "./load";

/** For an address with nothing behind it: the components whose names come closest to it. */
export function Nearest() {
  const [found, setFound] = React.useState<{ last: string; entries: Entry[] }>();
  // Next sends this page along with every other one, so the collection only comes once somebody is really lost.
  React.useEffect(() => {
    const last = decodeURIComponent(window.location.pathname.split("/").filter(Boolean).at(-1) ?? "").replace(/\.\w+$/, "");
    if (last) void Promise.all([import("@/lib/catalog"), import("@/lib/search")]).then(([{ catalog }, { search }]) => setFound({ last, entries: search(catalog, last).entries.slice(0, 3) }));
  }, []);
  if (!found) return null;
  return (
    <section aria-labelledby="nearest" className="mt-16">
      <h2 id="nearest" className="text-lead font-medium">Closest to “{found.last.slice(0, 40)}”</h2>
      <ul className="mt-5 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {found.entries.map((entry) => (
          <li key={entry.slug} className="relative text-label">
            {(["light", "dark"] as const).map((theme) => (
              <img key={theme} {...picture("/thumbs", entry.slug, theme)} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" alt="" className={`aspect-[4/3] w-full rounded-[3px] object-cover shadow-work ${theme === "light" ? "dark:hidden" : "not-dark:hidden"}`} />
            ))}
            <Link href={`/components/${entry.slug}`} className="mt-4 inline-block rounded-sm font-medium underline-offset-4 outline-offset-4 after:absolute after:inset-0 hover:underline">
              {entry.title}
            </Link>
            <p className="text-muted-foreground first-letter:uppercase">{entry.kind}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
