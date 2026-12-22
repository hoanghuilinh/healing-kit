import Link from "next/link";

import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { Nearest } from "@/components/site/nearest";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="wall flex min-h-svh flex-col overflow-x-clip">
      <Header />
      <main id="main" className="mx-auto w-full max-w-[96rem] flex-1 px-5 pt-16 md:px-10">
        <h1 className="text-title font-medium">This spot on the wall is empty</h1>
        <p className="mt-4 max-w-md text-lead text-pretty text-muted-foreground">The address may have a typo, or the component moved. Try the search, by name or by purpose.</p>
        <Link href="/components" className="mt-8 inline-flex h-12 items-center rounded-full bg-primary px-6 text-body font-medium text-primary-foreground hover:bg-primary/85">Browse components</Link>
        <Nearest />
      </main>
      <Footer />
    </div>
  );
}
