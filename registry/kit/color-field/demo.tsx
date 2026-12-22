"use client";

import * as React from "react";

import { ColorField, type ColorFieldProps } from "@/components/ui/color-field";

export default function ColorFieldDemo(props: Partial<ColorFieldProps>) {
  const [color, setColor] = React.useState("#2f6f5e");
  return (
    <div className="flex min-h-svh flex-wrap items-center justify-center gap-10 p-5">
      <ColorField value={color} onValueChange={setColor} {...props} />
      <div className="w-64 rounded-3xl p-6 text-white max-sm:hidden" style={{ background: color }}>
        <p className="text-sm">Tea shop, Huế</p>
        <h2 className="mt-24 text-3xl font-semibold tracking-tight text-balance">Open until the pot is empty</h2>
      </div>
    </div>
  );
}
