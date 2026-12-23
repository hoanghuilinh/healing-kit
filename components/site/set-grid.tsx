import Link from "next/link";

import { sets } from "@/lib/sets";

import { EagerImage } from "./eager-image";
import { picture } from "./load";

// Ba khung treo chồng mép, khung đầu lớn nhất. Hai kiểu xếp thay phiên để dãy không đều tăm tắp.
const HANGS = [
  ["top-0 left-0 w-[78%]", "right-0 bottom-[2%] w-[52%]", "bottom-0 left-[5%] w-[40%]"],
  ["top-0 right-0 w-[78%]", "bottom-[2%] left-0 w-[52%]", "right-[5%] bottom-0 w-[40%]"],
];

/** `first`: the grid opens the page, so its first picture should not wait. */
export function SetGrid({ heading: Tag = "h3", limit = sets.length, first = false }: { heading?: "h2" | "h3"; limit?: number; first?: boolean }) {
  return (
    <ul className="grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
      {sets.slice(0, limit).map((set, i) => (
        <li key={set.slug} className="group relative">
          <div aria-hidden className="relative aspect-[4/3.4]">
            {HANGS[i % 2].map((place, at) => (
              <span key={place} className={`absolute block overflow-hidden rounded-[3px] shadow-work transition-transform duration-300 ease-out motion-reduce:transition-none ${place} ${["group-hover:-translate-y-1", "group-hover:-translate-y-2.5", "group-hover:-translate-y-1.5"][at]}`}>
                {(["light", "dark"] as const).map((theme) => {
                  const now = first && !i && !at && theme === "light";
                  const Image = now ? EagerImage : "img";
                  return <Image key={theme} {...picture("/thumbs", set.cover[at], theme)} sizes="(min-width: 1024px) 20vw, (min-width: 640px) 36vw, 74vw" alt="" width={480} height={360} loading={now ? "eager" : "lazy"} fetchPriority={now ? "high" : undefined} decoding="async" className={`aspect-[4/3] w-full object-cover ${theme === "light" ? "dark:hidden" : "not-dark:hidden"}`} />;
                })}
              </span>
            ))}
          </div>
          <Tag className="mt-6 text-lead font-medium">
            <Link href={`/sets/${set.slug}`} className="rounded-sm underline-offset-4 outline-offset-4 after:absolute after:inset-0 group-hover:underline">
              {set.title}
            </Link>
          </Tag>
          <p className="mt-1 text-label text-pretty text-muted-foreground">{set.line}</p>
        </li>
      ))}
    </ul>
  );
}
