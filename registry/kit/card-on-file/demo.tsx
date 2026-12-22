"use client";

import * as React from "react";

import { CardOnFile, type CardOnFileProps } from "@/components/ui/card-on-file";

export default function CardOnFileDemo(props: Partial<CardOnFileProps>) {
  const [ready, setReady] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  return (
    <div className="grid min-h-svh place-items-center px-5 py-10">
      <form
        className="w-full max-w-100"
        onSubmit={(event) => {
          event.preventDefault();
          if (ready) setSaved(true);
        }}
      >
        <h2 className="mb-5 text-3xl font-semibold tracking-tight">{saved ? "All set for Friday" : "Which card should we use?"}</h2>
        <CardOnFile issuer="Harbor Bikes" known={{ brand: "Visa", last: "4242", until: "04 / 29", name: "Mira Oduya" }} saved={saved} onEdit={() => setSaved(false)} onCardChange={(_, complete) => setReady(complete)} {...props} />
        <button disabled={!ready} aria-disabled={saved} className="mt-1 h-13 w-full rounded-full bg-primary font-medium text-primary-foreground outline-offset-2 outline-ring focus-visible:outline-3 disabled:bg-secondary disabled:text-secondary-foreground/75 aria-disabled:bg-secondary aria-disabled:text-secondary-foreground/75">
          {saved ? "Saved" : "Save card"}
        </button>
        <p className="mt-3 text-center text-sm text-muted-foreground">24 € a month, and the first bill is on Friday.</p>
      </form>
    </div>
  );
}
