import Link from "next/link";

import { catalog, categories, type Category } from "@/lib/catalog";
import { REPO_URL } from "@/lib/site";

const link = "inline-flex min-h-11 items-center underline-offset-4 hover:underline md:min-h-8";

export function Footer() {
  const used = (Object.keys(categories) as Category[]).filter((key) => catalog.some((entry) => entry.category === key));
  return (
    <footer className="relative mx-auto mt-24 w-full max-w-[96rem] px-5 pb-28 text-label md:px-10 lg:pb-14">
      <div className="grid gap-x-8 gap-y-10 border-t pt-8 md:grid-cols-[minmax(0,1.4fr)_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <p className="max-w-xs text-pretty text-muted-foreground">
          <span className="font-medium text-foreground">Healing Kit</span> is a community project. Everything here is free under the MIT license, in personal and commercial work.
        </p>
        <nav aria-label="Categories">
          <ul className="grid grid-cols-2 gap-x-8 sm:grid-cols-3">
            {used.map((key) => (
              <li key={key}>
                <Link href={`/components?category=${key}`} className={link}>{categories[key]}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Site">
          <ul>
            <li><Link href="/shaders" className={link}>Shaders</Link></li>
            <li><Link href="/shaders/mix" className={link}>Shader Mixer</Link></li>
            <li><Link href="/sets" className={link}>Sets by project</Link></li>
            <li><Link href="/docs" className={link}>How to install</Link></li>
            <li><Link href="/changelog" className={link}>Changelog</Link></li>
            <li><a href={REPO_URL} className={link}>Source on GitHub</a></li>
            <li><a href={`${REPO_URL}/issues/new`} className={link}>Report a problem</a></li>
          </ul>
        </nav>
        <nav aria-label="Sister projects">
          <ul>
            <li><a href="https://healing-ui.vercel.app" className={link}>Healing UI, the design system</a></li>
            <li><a href="https://healing-icons.vercel.app" className={link}>Healing Icons, the icon set</a></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
