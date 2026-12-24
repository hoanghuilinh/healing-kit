import type { Piece } from "./mix";

// Tô màu code ngay trong trình duyệt, cho code vừa viết ra ở đó. Màu lấy đúng của shiki, bộ tô màu lúc build.
export const INKS: Record<string, [string, string]> = {
  note: ["#59636E", "#9198A1"],
  text: ["#032563", "#ADDCFF"],
  word: ["#A0111F", "#FF9492"],
  tag: ["#023B95", "#72F088"],
  prop: ["#023B95", "#91CBFF"],
  value: ["#023B95", "#91CBFF"],
  name: ["#512598", "#DBB7FF"],
  type: ["#702C00", "#FFB757"],
};
const TOKENS = /(?<note>\/\*\*.*?\*\/|\/\/.*)|(?<text>"(?:[^"\\]|\\.)*")|(?<word>\b(?:import|from|export|default|function|return|const)\b)|(?<=<\/?)(?<tag>[A-Z]\w*)|(?<prop>\b[a-zA-Z]\w*)(?==[{"])|(?<value>(?<![\w.])-?\d+(?:\.\d+)?\b|\b(?:true|false|null)\b)|(?<=function )(?<name>\w+)|(?<type>\b[A-Z]\w+)/g;

export const escapeHtml = (text: string) => text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
/** Đánh dấu phần đã chỉnh. Giá trị nhiều dòng thì đánh dấu từng dòng, không kèm khoảng trắng đầu dòng. */
export const mark = (text: string) => text.split("\n").map((line, i, all) => `${/^ */.exec(line)![0]}<span data-tuned${all.length > 1 ? '="many"' : ""}>${escapeHtml(line.trimStart())}</span>`).join("\n");

function ink(code: string) {
  let html = "";
  let at = 0;
  for (const match of code.matchAll(TOKENS)) {
    const [kind] = Object.entries(match.groups!).find(([, text]) => text !== undefined)!;
    const [light, dark] = INKS[kind];
    html += `${escapeHtml(code.slice(at, match.index))}<span style="--shiki-light:${light};--shiki-dark:${dark}">${escapeHtml(match[0])}</span>`;
    at = match.index + match[0].length;
  }
  return html + escapeHtml(code.slice(at));
}

export const paint = (pieces: Piece[]) => {
  const html = pieces.map(({ text, tuned }) => (tuned ? mark(text) : ink(text))).join("");
  return `<pre class="shiki" style="--shiki-light:#010409;--shiki-dark:#ffffff"><code>${html.trimEnd().split("\n").map((line) => `<span class="line">${line}</span>`).join("")}</code></pre>`;
};
