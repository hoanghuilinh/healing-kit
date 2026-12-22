"use client";

import * as React from "react";

import { demos } from "@/lib/generated/demos";

export type StageMessage =
  | { kit: "props"; props: Record<string, unknown> }
  | { kit: "theme"; dark: boolean }
  | { kit: "replay" };

/** Runs one demo alone in a frame, and takes orders from the page that holds the frame. */
export function PreviewStage({ slug }: { slug: string }) {
  const Demo = demos[slug as keyof typeof demos] as React.ComponentType<Record<string, unknown>>;
  const [props, setProps] = React.useState<Record<string, unknown>>({});
  const [run, setRun] = React.useState(0);

  React.useEffect(() => {
    const listen = (event: MessageEvent<StageMessage>) => {
      if (event.origin !== location.origin) return;
      if (event.data?.kit === "props") setProps(event.data.props);
      if (event.data?.kit === "theme") document.documentElement.classList.toggle("dark", event.data.dark);
      if (event.data?.kit === "replay") setRun((n) => n + 1);
    };
    window.addEventListener("message", listen);
    if (window.parent !== window) window.parent.postMessage({ kit: "ready", slug }, location.origin);
    return () => window.removeEventListener("message", listen);
  }, [slug]);

  return (
    <main>
      <h1 className="sr-only">Preview</h1>
      <Demo key={run} {...props} />
    </main>
  );
}
