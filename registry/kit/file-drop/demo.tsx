"use client";

import * as React from "react";

import { FileDrop, type FileDropProps } from "@/components/ui/file-drop";

const samples = ["/art/vase.webp", "/art/stones.webp"];

// Stands in for a real request. The second file fails once, so you can see the retry.
let fail = true;
async function pretend(file: File, report: (progress: number) => void) {
  const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (let at = 0; at < 1 && !quick; at += 0.04 + Math.random() * 0.08) {
    report(at);
    await new Promise((done) => setTimeout(done, 130));
    if (fail && file.name === "stones.webp" && at > 0.5) {
      fail = false;
      throw new Error("offline");
    }
  }
}

export default function FileDropDemo(props: Partial<FileDropProps>) {
  const [files, setFiles] = React.useState<File[]>();
  React.useEffect(() => {
    const load = async (url: string) => {
      const blob = await (await fetch(url)).blob();
      return new File([blob], url.split("/").pop()!, { type: "image/webp" });
    };
    Promise.all(samples.map(load)).then(setFiles, () => {});
  }, []);

  return (
    <div className="flex min-h-svh justify-center p-5 pt-[10svh]">
      <div className="w-full max-w-lg">
        <h2 className="mb-5 text-xl font-semibold tracking-tight">Photos for your shop page</h2>
        <FileDrop upload={pretend} defaultFiles={files} {...props} />
      </div>
    </div>
  );
}
