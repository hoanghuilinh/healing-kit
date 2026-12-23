import { categories, type Category } from "./categories";

/** Thứ tìm được: một component, hoặc cả một bộ. */
export interface Findable {
  title: string;
  kind: string;
  description?: string;
  tags: string[];
  category?: Category;
}

/** Số lần gõ sai giữa hai từ: thêm, bớt, đổi, hoặc đảo hai chữ cạnh nhau. */
function distance(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

const split = (text: string) => text.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
const FILLER = new Set(["a", "an", "the", "for", "to", "with", "of", "in", "component", "components", "react", "ui"]);

const room = (entry: Findable) => split(entry.category ? categories[entry.category] : "");

function rank(entry: Findable, term: string) {
  const words = split(entry.title);
  // "A shop" được tìm bằng chữ "shop".
  const name = words.length > 1 && words[0] === "a" ? words.slice(1) : words;
  const kind = split(entry.kind);
  const tags = [...split(entry.tags.join(" ")), ...room(entry)];
  const text = split(entry.description ?? "");
  if (name[0].startsWith(term)) return 100;
  if (name.some((w) => w.startsWith(term))) return 90;
  // Loại component là chữ người ta hay gõ nhất, nên đứng trên thẻ.
  if (kind.includes(term)) return 80;
  if (tags.includes(term)) return 75;
  if (kind.some((w) => w.startsWith(term))) return 70;
  if (tags.some((w) => w.startsWith(term))) return 65;
  if (text.some((w) => w.startsWith(term))) return 40;
  const slack = term.length > 6 ? 2 : term.length > 3 ? 1 : 0;
  // Gõ sai tên thì món mang tên đó vẫn đứng trên những món chỉ có chữ ấy trong thẻ.
  const off = (words: string[]) => Math.min(...words.map((w) => distance(term, w.length > term.length + 2 ? w.slice(0, term.length) : w)));
  if (off(name) <= slack) return 35 - off(name) * 5;
  if (off(kind) <= slack) return 27 - off(kind) * 5;
  return off(tags) <= slack ? 20 - off(tags) * 5 : 0;
}

/** Kết quả tìm kiếm. Không có gì khớp thì `exact` là false và trả về vài mục gần nhất. */
export function search<T extends Findable>(entries: T[], query: string): { exact: boolean; entries: T[] } {
  const all = split(query);
  const terms = all.filter((t) => !FILLER.has(t));
  const used = terms.length ? terms : all;
  if (!used.length) return { exact: true, entries };
  const scored = entries
    .map((entry) => ({ entry, scores: used.map((t) => rank(entry, t)) }))
    .filter(({ scores }) => scores.every(Boolean))
    .map(({ entry, scores }) => ({ entry, score: scores.reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.score - a.score);
  if (scored.length) return { exact: true, entries: scored.map((s) => s.entry) };
  const near = entries
    .map((entry) => ({
      entry,
      off: Math.min(...used.flatMap((t) => [...split(entry.title), ...split(entry.tags.join(" ")), ...room(entry)].map((w) => distance(t, w) / Math.max(t.length, w.length)))),
    }))
    .sort((a, b) => a.off - b.off);
  return { exact: false, entries: near.slice(0, 3).map((n) => n.entry) };
}
