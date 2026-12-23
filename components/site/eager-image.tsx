"use client";

import type { ComponentProps } from "react";

/**
 * A picture at the top of its page, which should not wait. It has to be a client component: links are fetched ahead, and for an
 * image from a server component React sends the order to preload it along, so every page with a link to this one loads it too.
 */
export function EagerImage({ alt, ...props }: ComponentProps<"img">) {
  return <img alt={alt} {...props} />;
}
