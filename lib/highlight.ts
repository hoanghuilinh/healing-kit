import { codeToHtml } from "shiki";

import { USAGE_MARK, type Spots, type Tag } from "./controls";

const base = { lang: "tsx", themes: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" }, defaultColor: false } as const;

/**
 * Tô màu code trước khi gửi trang, và đánh dấu những chỗ trang sẽ viết lại khi người dùng chỉnh:
 * `data-spot` là giá trị mặc định, `data-tag` là các dòng của một thẻ JSX, `data-part` là từng thuộc tính trong thẻ đó.
 */
export const highlight = (code: string, spots: Spots = {}, tag?: Tag) => {
  const lineOf = (at: number) => code.slice(0, at).split("\n").length;
  const mark = (name: string, key: string, [start, end]: number[]) => ({ start, end, properties: { [name]: key } });
  return codeToHtml(code, {
    ...base,
    decorations: [
      ...Object.entries(spots).map(([prop, at]) => mark("data-spot", prop, at)),
      ...(tag ? [mark("data-part", "<", [tag.at[0], tag.at[0] + 1 + tag.name.length]), ...tag.parts.map(([key, ...at]) => mark("data-part", key, at))] : []),
    ],
    transformers: [
      {
        pre: (node) => void delete node.properties.tabindex,
        // Mỗi dòng là một khối, nên bỏ dấu xuống dòng ở giữa. Nhờ vậy ẩn được cả dòng.
        code: (node) => void (node.children = node.children.filter((child) => child.type !== "text")),
        line: (node, line) => void (tag && line >= lineOf(tag.at[0]) && line <= lineOf(tag.at[1]) && (node.properties["data-tag"] = "")),
      },
    ],
  });
};

export async function highlightUsage(code: string) {
  const html = await highlight(code);
  return html.replace(new RegExp(`(<span[^>]*>)(\\s*)${USAGE_MARK}`), `$1$2<span data-usage></span>`);
}
