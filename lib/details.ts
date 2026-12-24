import { gzipSync } from "node:zlib";

import type { Control, Spots } from "./controls";
import data from "./generated/details.json";
import sources from "@/data/sources.json";
import type { Entry } from "./catalog";
import type { TileEntry } from "@/components/site/work";

export interface Detail {
  dependencies: string[];
  kitUses: string[];
  controls: Control[];
  spots: Spots;
  groups: { name: string; props: { name: string; type: string; required: boolean; description: string; default?: string }[] }[];
  code: string;
  usage: string;
  /** Vị trí những prop chỉnh được mà đoạn mẫu đã ghi sẵn. */
  usageSpots: Spots;
  origin: { id: string; url?: string; author?: string; relation?: "idea" };
}

const details = data as unknown as Record<string, Detail>;
export const detail = (slug: string) => details[slug];

/** Mọi component khác trong kho mà file này dùng tới, kể cả gián tiếp. */
export function partsOf(slug: string): string[] {
  const seen = new Set<string>();
  const walk = (at: string) => details[at].kitUses.forEach((next) => {
    if (!seen.has(next)) walk((seen.add(next), next));
  });
  walk(slug);
  return [...seen];
}

/** Dung lượng file component sau khi nén, là con số người dùng thật sự tải. */
export const sizeOf = (slug: string) => `${(gzipSync(details[slug].code).length / 1024).toFixed(1)} KB`;
export const tile = ({ slug, title, kind, engine, tile }: Entry): TileEntry => ({ slug, title, kind, engine, tile, size: sizeOf(slug) });

export function credit({ origin }: Detail) {
  if (origin.id === "original") return null;
  const source = sources.sources[origin.id as keyof typeof sources.sources] as { name: string; level: string };
  return { name: source.name.replace(/ \(.*\)$/, ""), url: origin.url!, author: origin.author, adapted: source.level === "adapt" && origin.relation !== "idea" };
}
