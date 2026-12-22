import { codeToHtml } from "shiki";

import { USAGE_MARK, type Spots } from "./controls";

const base = { lang: "tsx", themes: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" }, defaultColor: false } as const;

export const highlight = (code: string, spots: Spots = {}) =>
  codeToHtml(code, {
    ...base,
    decorations: Object.entries(spots).map(([prop, [start, end]]) => ({ start, end, properties: { "data-spot": prop } })),
    transformers: [{ pre: (node) => void delete node.properties.tabindex }],
  });

export async function highlightUsage(code: string) {
  const html = await highlight(code);
  return html.replace(new RegExp(`(<span[^>]*>)(\\s*)${USAGE_MARK}`), `$1$2<span data-usage></span>`);
}
