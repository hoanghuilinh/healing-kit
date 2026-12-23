"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { REPO_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

import { Finder } from "./finder";
import { ThemeToggle } from "./theme-toggle";

const links = [
  ["/components", "Components"],
  ["/shaders", "Shaders"],
  ["/sets", "Sets"],
  ["/docs", "Docs"],
  ["/changelog", "Changelog"],
];

export function Header() {
  const path = usePathname();
  return (
    <header className="mx-auto flex h-18 w-full max-w-[96rem] items-center gap-1 px-5 text-label md:px-10">
      <a href="#main" className="sr-only rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:z-50">
        Skip to content
      </a>
      <Link href="/" className="mr-2 flex min-h-11 items-center whitespace-nowrap text-body font-semibold tracking-tight md:mr-5">
        Healing Kit
      </Link>
      <nav aria-label="Main" className="flex">
        {links.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            aria-current={path.startsWith(href) ? "page" : undefined}
            className={cn("flex h-11 items-center rounded-full px-2.5 text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground md:px-3", !["/components", "/shaders"].includes(href) && "max-sm:hidden")}
          >
            {label}
          </Link>
        ))}
        <a href={REPO_URL} className="flex h-11 items-center rounded-full px-3 text-muted-foreground hover:text-foreground max-md:hidden">
          GitHub
        </a>
      </nav>
      <div className="ml-auto flex items-center gap-1">
        <Finder />
        <ThemeToggle />
      </div>
    </header>
  );
}
