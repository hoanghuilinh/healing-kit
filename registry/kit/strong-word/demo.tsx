"use client";

import * as React from "react";

import { StrongWord, type StrongWordProps } from "@/components/ui/strong-word";

export default function StrongWordDemo(props: Partial<StrongWordProps>) {
  const [strong, setStrong] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  return (
    <div className="flex min-h-svh items-center justify-center p-5">
      <form
        className="w-full max-w-sm"
        onSubmit={(event) => {
          event.preventDefault();
          setSaved(strong);
        }}
      >
        <h2 className="text-2xl font-semibold tracking-tight">Pick a new password</h2>
        <p className="mt-2 mb-5 text-muted-foreground">For hanh@kiln.example. The old one stops working right away.</p>
        <StrongWord
          defaultValue="summer1234"
          known={["Hạnh", "hanh@kiln.example"]}
          onValueChange={(_, enough) => {
            setStrong(enough);
            setSaved(false);
          }}
          {...props}
        />
        <button type="submit" aria-disabled={!strong} className="mt-3 h-12 w-full rounded-full bg-primary font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring aria-disabled:bg-secondary aria-disabled:text-secondary-foreground">
          {saved ? "Saved" : strong ? "Save it" : "Not strong enough yet"}
        </button>
      </form>
    </div>
  );
}
