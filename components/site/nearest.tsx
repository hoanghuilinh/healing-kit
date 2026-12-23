"use client";

import * as React from "react";
import Link from "next/link";

import { picture, shaderPicture } from "./load";

type Look = ReturnType<typeof shaderPicture>;
interface Match {
  title: string;
  kind: string;
  href: string;
  light: Look;
  dark: Look;
}

/** The three whose names come closest, shaders for a lost shader address and components for any other. */
async function closest(name: string, shader: boolean): Promise<Match[]> {
  const { search } = await import("@/lib/search");
  if (shader) {
    const [{ default: shaders }, { mixImage, MIXES }] = await Promise.all([import("@/lib/generated/shader-names.json"), import("@/lib/mixes")]);
    return search([...shaders, { id: "mix", title: "Shader Mixer", kind: "Stack shaders like layers", tags: ["layers"] }], name).entries.slice(0, 3).map(({ id, title, kind }) => {
      const look = shaderPicture(id === "mix" ? mixImage(MIXES[0].id) : id);
      return { title, kind, href: `/shaders/${id}`, light: look, dark: look };
    });
  }
  const { catalog } = await import("@/lib/catalog");
  return search(catalog, name).entries.slice(0, 3).map(({ slug, title, kind }) => ({ title, kind, href: `/components/${slug}`, light: picture("/thumbs", slug, "light"), dark: picture("/thumbs", slug, "dark") }));
}

/** For an address with nothing behind it: what comes closest to it. */
export function Nearest() {
  const [found, setFound] = React.useState<{ name: string; matches: Match[] }>();
  // Next sends this page along with every other one, so the collection only comes once somebody is really lost.
  React.useEffect(() => {
    const path = window.location.pathname.split("/").filter(Boolean);
    const name = decodeURIComponent(path.at(-1) ?? "").replace(/\.\w+$/, "");
    if (name) void closest(name, path[0] === "shaders").then((matches) => setFound({ name, matches }));
  }, []);
  if (!found) return null;
  return (
    <section aria-labelledby="nearest" className="mt-16">
      <h2 id="nearest" className="text-lead font-medium">Closest to “{found.name.slice(0, 40)}”</h2>
      <ul className="mt-5 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {found.matches.map((match) => (
          <li key={match.href} className="relative text-label">
            {(["light", "dark"] as const).map((theme) => (
              <img key={theme} {...match[theme]} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" alt="" className={`aspect-[4/3] w-full rounded-[3px] object-cover shadow-work ${theme === "light" ? "dark:hidden" : "not-dark:hidden"}`} />
            ))}
            <Link href={match.href} className="mt-4 inline-block rounded-sm font-medium underline-offset-4 outline-offset-4 after:absolute after:inset-0 hover:underline">
              {match.title}
            </Link>
            <p className="text-muted-foreground first-letter:uppercase">{match.kind}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
