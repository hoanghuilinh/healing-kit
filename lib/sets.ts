import data from "@/data/sets.json";

import { catalog } from "./catalog";
import { tile } from "./details";

/** Bộ sưu tập theo việc đang làm. Thứ tự trong bộ là thứ tự gặp trên trang thật. Tên sai thì build dừng ở đây. */
export const sets = data.map(({ slug, title, line, also, cover, items }) => ({
  slug,
  title,
  line,
  /** Chữ người ta hay gõ khi tìm bộ này mà tên bộ không có. */
  also,
  /** Ba component treo ở ảnh bìa, lấy trong chính bộ đó. */
  cover: cover.map((name) => {
    if (!items.some(([one]) => one === name)) throw new Error(`data/sets.json, bộ "${slug}": ảnh bìa "${name}" không nằm trong bộ`);
    return name;
  }),
  items: (items as [string, string][]).map(([name, note]) => {
    const entry = catalog.find((e) => e.slug === name);
    if (!entry) throw new Error(`data/sets.json, bộ "${slug}": không có component "${name}"`);
    return { entry: tile(entry), note };
  }),
}));

export const setsWith = (slug: string) => sets.filter((set) => set.items.some(({ entry }) => entry.slug === slug));

/** Bộ sưu tập ở dạng tìm được, không kèm danh sách component. */
export const kits = sets.map(({ slug, title, line, also, cover, items }) => ({ slug, title, kind: `Set of ${items.length} components`, description: line, tags: also, cover }));
export type Kit = (typeof kits)[number];
