import type { Metadata } from "next";
import Link from "next/link";

import changes from "@/data/changes.json";
import { catalog } from "@/lib/catalog";
import { share } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Changelog",
  description: "New components and fixes in Healing Kit, newest first.",
  ...share("/changelog"),
};

const format = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" });

export default function ChangelogPage() {
  const notes = changes as { date: string; slug?: string; href?: string; name?: string; text: string }[];
  const days = [...new Set([...catalog.map((e) => e.addedAt), ...notes.map((c) => c.date)])].sort().reverse();
  return (
    <main id="main" className="mx-auto max-w-[96rem] px-5 pt-4 md:px-10 md:pt-8">
      <h1 className="mb-12 text-title font-medium">Changelog</h1>
      {days.map((day) => {
        const added = catalog.filter((entry) => entry.addedAt === day).sort((a, b) => b.batch - a.batch);
        const fixed = notes.filter((note) => note.date === day);
        return (
          <section key={day} aria-labelledby={day} className="border-t py-10 md:grid md:grid-cols-[15rem_minmax(0,1fr)] md:gap-x-10">
            <h2 id={day} className="text-lead font-medium max-md:mb-4"><time dateTime={day}>{format.format(new Date(day))}</time></h2>
            <div className="space-y-8">
              {fixed.length > 0 && (
                <ul className="max-w-2xl space-y-2 text-body">
                  {fixed.map((note) => (
                    <li key={note.text}>
                      <p>
                        {(note.href || note.slug) && <Link href={note.href ?? `/components/${note.slug}`} className="font-medium underline underline-offset-4">{note.name ?? catalog.find((e) => e.slug === note.slug)?.title}</Link>}{(note.href || note.slug) && ": "}
                        {note.text}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              {added.length > 0 && (
                <ul className="grid gap-x-8 gap-y-1 xl:grid-cols-2">
                  {added.map((entry) => (
                    <li key={entry.slug}>
                      <Link href={`/components/${entry.slug}`} className="group -mx-3 flex items-center gap-4 rounded-xl p-3 hover:bg-secondary">
                        <span className="block w-22 shrink-0 overflow-hidden rounded-[3px] shadow-work">
                          <img src={`/thumbs/small/${entry.slug}-light.webp`} alt="" width={88} height={66} loading="lazy" className="dark:hidden" />
                          <img src={`/thumbs/small/${entry.slug}-dark.webp`} alt="" width={88} height={66} loading="lazy" className="not-dark:hidden" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-body font-medium">{entry.title}</span>
                          <span className="block text-label text-pretty text-muted-foreground">{entry.description}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        );
      })}
    </main>
  );
}
