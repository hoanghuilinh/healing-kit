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
    // On the narrowest screens, or zoomed in to 400%, the links take a row of their own.
    <header className="mx-auto flex h-18 w-full max-w-[96rem] items-center px-5 text-label max-[22.5rem]:h-auto max-[22.5rem]:flex-wrap max-[22.5rem]:pt-3.5 md:gap-1 md:px-10">
      <a href="#main" className="sr-only rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:z-50">
        Skip to content
      </a>
      <Link href="/" className="mr-2 flex min-h-11 items-center whitespace-nowrap text-body font-semibold tracking-tight md:mr-5">
        Healing Kit
      </Link>
      <nav aria-label="Main" className="flex max-[22.5rem]:order-1 max-[22.5rem]:-mx-2 max-[22.5rem]:w-full">
        {links.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            aria-current={path.startsWith(href) ? "page" : undefined}
            className={cn("flex h-11 items-center rounded-full px-2 text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground max-[23.5rem]:px-1.5 sm:px-2.5 md:px-3", !["/components", "/shaders"].includes(href) && "max-sm:hidden")}
          >
            {label}
          </Link>
        ))}
        <a href={REPO_URL} className="flex h-11 items-center rounded-full px-3 text-muted-foreground hover:text-foreground max-md:hidden">
          GitHub
        </a>
      </nav>
      <div className="-mr-3 ml-auto flex items-center md:gap-1">
        <Finder />
        <ThemeToggle />
      </div>
    </header>
  );
}
