// Tô màu WGSL. Dùng chung cho code dựng sẵn và ô sửa code, nên bấm vào sửa mà màu không đổi.
import { escapeHtml, INKS } from "./paint";

const TOKENS =
  /(?<note>\/\/.*|\/\*[^]*?(?:\*\/|$))|(?<value>(?:0[xX][\da-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)[iufh]?)|(?<word>\b(?:let|var|const|fn|return|if|else|for|while|loop|break|continue|switch|case|default|discard|struct|override)\b|\b(?:bool|f16|[iuf]32|vec[234][iufh]?|mat[234]x[234][fh]?|array|atomic|ptr)\b(?!\s*\()|[-+*/%=<>!&|^~.]+)|(?<name>[A-Za-z_]\w*(?=\s*\())|(?<type>\b[A-Z][A-Z\d_]+\b)|(?<plain>[A-Za-z_]\w*)/g;

/** Một mẩu chữ cùng màu của nó, sáng và tối. */
export type Bit = [text: string, inks?: [light: string, dark: string]];

/** Từng dòng, cắt thành mẩu. Lời chú thích dài nhiều dòng thì mỗi dòng một mẩu. */
export function shaderRows(code: string) {
  const rows: Bit[][] = [[]];
  const add = (text: string, ink?: string) =>
    text.split("\n").forEach((piece, i) => {
      if (i) rows.push([]);
      if (piece) rows[rows.length - 1].push(ink ? [piece, INKS[ink]] : [piece]);
    });
  let at = 0;
  for (const match of code.matchAll(TOKENS)) {
    const [ink] = Object.entries(match.groups!).find(([, text]) => text !== undefined)!;
    add(code.slice(at, match.index));
    add(match[0], ink === "plain" ? undefined : ink);
    at = match.index + match[0].length;
  }
  add(code.slice(at));
  return rows;
}

export const inkStyle = ([light, dark]: [string, string]) => `--shiki-light:${light};--shiki-dark:${dark}`;
export const paintRow = (row: Bit[]) => row.map(([text, inks]) => (inks ? `<span style="${inkStyle(inks)}">${escapeHtml(text)}</span>` : escapeHtml(text))).join("");
