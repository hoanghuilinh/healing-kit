"use client";

import * as React from "react";

import { TrueCrop, type TrueCropHandle, type TrueCropProps } from "@/components/ui/true-crop";

export default function TrueCropDemo(props: Partial<TrueCropProps>) {
  const crop = React.useRef<TrueCropHandle>(null);
  const [cut, setCut] = React.useState<string | null>(null);
  return (
    <div className="grid min-h-svh place-items-center p-5">
      <div className="flex w-full max-w-3xl flex-wrap items-center justify-center gap-x-12 gap-y-6">
        <TrueCrop ref={crop} src="/art/tide.webp" alt="A low sun over the sea" className="max-w-sm" {...props} />
        <div className="w-64">
          <h2 className="text-2xl font-semibold tracking-tight">Cover photo</h2>
          <p className="mt-2 leading-7 text-muted-foreground">Pull the picture until it sits right. The scale below sets the horizon straight.</p>
          <button
            type="button"
            onClick={async () => {
              const blob = await crop.current!.crop(600);
              if (blob) setCut(URL.createObjectURL(blob));
            }}
            className="mt-5 h-11 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Use this crop
          </button>
          {cut && <img src={cut} alt="Your crop" className="mt-5 max-h-40 rounded-lg" />}
        </div>
      </div>
    </div>
  );
}
