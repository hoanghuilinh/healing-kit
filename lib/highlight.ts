import { getSingletonHighlighter } from "shiki";

import { USAGE_MARK, type Spots, type Tag } from "./controls";
import { partText, type LivePart } from "./live";
import { inkStyle, shaderRows } from "./paint-shader";

const base = { lang: "tsx", themes: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" }, defaultColor: false } as const;
const painter = () => getSingletonHighlighter({ langs: ["tsx"], themes: Object.values(base.themes) });

/**
 * Tô màu code trước khi gửi trang, và đánh dấu những chỗ trang sẽ viết lại khi người dùng chỉnh:
 * `data-spot` là giá trị mặc định, `data-tag` là các dòng của một thẻ JSX, `data-part` là từng thuộc tính trong thẻ đó, `data-live` là các dòng của một đoạn mã shader sửa được.
 */
export const highlight = async (code: string, spots: Spots = {}, tag?: Tag, live: LivePart[] = []) => {
  const lineOf = (at: number) => code.slice(0, at).split("\n").length;
  const mark = (name: string, key: string, [start, end]: number[]) => ({ start, end, properties: { [name]: key } });
  const shader = new Map(live.flatMap((part) => shaderRows(partText(code, part)).map((row, i) => [lineOf(part.at[0]) + i, { key: part.key, row }] as const)));
  return (await painter()).codeToHtml(code, {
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
        line: (node, line) => {
          if (tag && line >= lineOf(tag.at[0]) && line <= lineOf(tag.at[1])) node.properties["data-tag"] = "";
          const own = shader.get(line);
          if (!own) return;
          node.properties["data-live"] = own.key;
          node.children = own.row.map(([value, inks]) => (inks ? { type: "element", tagName: "span", properties: { style: inkStyle(inks) }, children: [{ type: "text", value }] } : { type: "text", value }));
        },
      },
    ],
  });
};

/** Chỗ sẽ chèn các props đã chỉnh giữ luôn khoảng trắng đứng trước nó: chưa có gì để chèn thì cả hai cùng vắng mặt, và dòng chỉ có mỗi nó thì ẩn. */
export async function highlightUsage(code: string, spots: Spots) {
  const html = await highlight(code, spots);
  const spot = `(<span style[^>]*>)(\\s*)${USAGE_MARK}`;
  return html.replace(new RegExp(`<span class="line">${spot}</span></span>`), `<span class="line" hidden>$1<span data-usage="$2"></span></span></span>`).replace(new RegExp(spot), `$1<span data-usage="$2"></span>`);
}
