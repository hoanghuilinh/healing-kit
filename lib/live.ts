// Mã shader sửa ngay trên trang: lấy ra khỏi file, ghi lại vào file, và gói lên đường link.

/** Một đoạn WGSL trong file. */
export interface LivePart {
  /** Tên của nó trong file: "paint", "starfield.draw", "cloth.step.2". */
  key: string;
  /** Chỗ của nó trong `ir`. */
  path: (string | number)[];
  /** Vị trí trong code, không kể dòng mở và dòng đóng. */
  at: [number, number];
}
/** Một thay đổi mẫu: tìm chỗ này trong đoạn, thay bằng chỗ kia. */
export interface Try {
  name: string;
  part: string;
  from: string;
  to: string;
}
export interface Live {
  /** Bản mô tả để engine dựng lại shader mà không phải chạy file. */
  ir: unknown;
  parts: LivePart[];
  tries: Try[];
}
/** Những đoạn đã khác bản gốc, theo tên. */
export type Edits = Record<string, string>;
/** Một con số đang được kéo: nó tạm là một thông số, nên hình đổi theo mà không phải dịch lại. */
export interface Dial {
  key: string;
  /** Chỗ của con số trong đoạn. */
  at: number;
  /** Con số như đang viết trong code. */
  word: string;
}

const lines = (text: string) => text.split("\n").length;
export const partText = (code: string, { at }: LivePart) => code.slice(...at);
/** Bỏ những đoạn đã trở về y như bản gốc. */
export const realEdits = (code: string, parts: LivePart[], edits: Edits): Edits => Object.fromEntries(parts.filter((part) => part.key in edits && edits[part.key] !== partText(code, part)).map(({ key }) => [key, edits[key]]));

/** Dòng đầu của từng đoạn trong file đã sửa, đếm từ 1. */
export function firstLines(code: string, parts: LivePart[], edits: Edits) {
  let grown = 0;
  return Object.fromEntries(
    parts.map((part) => {
      const line = lines(code.slice(0, part.at[0])) + grown;
      if (part.key in edits) grown += lines(edits[part.key]) - lines(partText(code, part));
      return [part.key, line];
    }),
  );
}

/** Xoá trắng lời chú thích mà không xê dịch chữ nào, để đếm ngoặc và tìm chữ cho khỏi nhầm. */
export const withoutNotes = (text: string) => text.replace(/\/\/.*|\/\*[^]*?\*\//g, (note) => note.replace(/[^\n]/g, " "));

/** Một vòng lặp gõ dở có thể chạy mãi và làm treo cả card đồ hoạ, nên trên trang này vòng lặp nào cũng dừng sau ngần ấy lượt. */
export const GUARD = { count: "var rounds_ = 0; ", stop: " if (rounds_ > 1000) { break; } rounds_++;" };
function guarded(text: string) {
  const code = withoutNotes(text);
  const added = new Map<number, string>();
  for (const { index } of code.matchAll(/\b(?:for|while|loop)\b/g)) {
    let at = index;
    for (let deep = 0; at < code.length && (deep || code[at] !== "{"); at++) deep += code[at] === "(" ? 1 : code[at] === ")" ? -1 : 0;
    if (at === code.length) continue;
    added.set(at + 1, GUARD.stop);
    // Đếm ở đầu hàm chứa vòng lặp. Đoạn không có hàm nào thì cả đoạn là thân của một hàm.
    const start = Array.from(code.slice(0, index).matchAll(/\bfn\s[^{]*\{/g), (fn) => fn.index + fn[0].length).at(-1) ?? 0;
    added.set(start, GUARD.count);
  }
  return [...added].sort(([a], [b]) => b - a).reduce((all, [at, extra]) => all.slice(0, at) + extra + all.slice(at), text);
}

const DIAL = "dial_";
const NUMBER = /(?<![\w.])(?:\d+\.\d*|\.\d+|\d+)[iufh]?(?![\w.])/g;
/** Các con số trong một dòng. Số trong lời chú thích thì không tính. */
export const numbersIn = (line: string) => Array.from(line.replace(/\/\/.*/, "").matchAll(NUMBER), ({ index, 0: word }) => ({ at: index, word }));
/** Con số ở chỗ con trỏ, nếu có. */
export function numberAt(text: string, caret: number) {
  const start = text.lastIndexOf("\n", caret - 1) + 1;
  const found = numbersIn(text.slice(start).split("\n", 1)[0]).find(({ at, word }) => start + at <= caret && caret <= start + at + word.length);
  return found ? { at: start + found.at, word: found.word } : null;
}
/** Con số ấy viết theo kiểu gì: hậu tố, có phải số nguyên. */
function kindOf(word: string) {
  const [, digits, suffix] = /^([\d.]+)([iufh]?)$/.exec(word)!;
  return { value: Number(digits), suffix, whole: suffix === "u" || suffix === "i" || (!digits.includes(".") && !suffix) };
}
/** Thước cho một con số: từ 0 tới gấp đôi, vài trăm nấc, nấc nào cũng là số tròn. */
export function rulerOf(word: string) {
  const { value, whole } = kindOf(word);
  const max = whole ? Math.max(value ? value * 2 : 10, 4) : value * 2 || 1;
  const fine = Math.floor(Math.log10(max)) - 2;
  return { value, min: 0, max, step: Number(`1e${whole ? Math.max(fine, 0) : Math.min(fine, -1)}`) };
}
/** Viết một giá trị mới theo đúng kiểu của con số cũ. */
export function writeNumber(word: string, value: number, step: number) {
  const { suffix, whole } = kindOf(word);
  if (whole) return `${Math.max(0, Math.round(value))}${suffix}`;
  // Số bé tí thì String viết thành 1e-7, WGSL vẫn đọc được nhưng người thì khó.
  const text = Math.max(0, value).toFixed(Math.min(12, Math.max(1, -Math.round(Math.log10(step))))).replace(/(\.\d+?)0+$/, "$1");
  return text + suffix;
}

/** Bật hoặc tắt một thay đổi mẫu. Cái khác đang chiếm chỗ của nó thì trả chỗ ấy về trước. Dòng ấy đã bị sửa tay thì không làm gì được, trả về null. */
export function toggleTry(one: Try, tries: Try[], text: string) {
  if (text.includes(one.to)) return text.replace(one.to, () => one.from);
  const put = (at: string) => (at.includes(one.from) ? at.replace(one.from, () => one.to) : null);
  const others = tries.filter((other) => other !== one && other.part === one.part && text.includes(other.to));
  const without = (some: Try[]) => some.reduce((at, other) => at.replace(other.to, () => other.from), text);
  return put(text) ?? others.map((other) => put(without([other]))).find((next) => next !== null) ?? put(without(others));
}

/** Chỗ khác nhau giữa hai bản, tính trong bản sau: để đặt con trỏ và đưa đúng dòng ấy vào tầm mắt. */
export function changeIn(before: string, after: string): [number, number] {
  const short = Math.min(before.length, after.length);
  let start = 0;
  while (start < short && before[start] === after[start]) start++;
  let end = 0;
  while (end < short - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end++;
  return [start, after.length - end];
}
/** Những dòng không có trong bản gốc, đếm từ 0. */
export function newRows(was: string[], now: string[]) {
  const same = was.map(() => new Array<number>(now.length + 1).fill(0));
  same.push(new Array<number>(now.length + 1).fill(0));
  for (let i = was.length - 1; i >= 0; i--) for (let j = now.length - 1; j >= 0; j--) same[i][j] = was[i] === now[j] ? same[i + 1][j + 1] + 1 : Math.max(same[i + 1][j], same[i][j + 1]);
  const found = new Set<number>();
  for (let i = 0, j = 0; j < now.length; j++) {
    while (i < was.length && was[i] !== now[j] && same[i + 1][j] >= same[i][j + 1]) i++;
    if (i < was.length && was[i] === now[j]) i++;
    else found.add(j);
  }
  return found;
}

/** Bản mô tả với các đoạn đã sửa. `line` là dòng của dấu mở trong file đã sửa, để lời báo lỗi chỉ đúng dòng đang hiện. */
export function editedIr({ ir, parts }: Live, code: string, edits: Edits, dial?: Dial | null): unknown {
  const next = structuredClone(ir) as { definition: { props?: Record<string, unknown> } };
  const first = firstLines(code, parts, edits);
  for (const part of parts) {
    const node = part.path.reduce<unknown>((at, word) => (at as Record<string | number, unknown>)[word], next) as { $wgsl: string; line: number };
    let text = edits[part.key] ?? partText(code, part);
    if (dial?.key === part.key) {
      const { value, whole, suffix } = kindOf(dial.word);
      text = text.slice(0, dial.at) + (whole ? `${suffix || "i"}32(${DIAL})` : DIAL) + text.slice(dial.at + dial.word.length);
      next.definition.props = { ...next.definition.props, [DIAL]: { default: value, description: "", ui: { type: "range", min: 0, max: 1 } } };
    }
    node.$wgsl = `\n${part.key in edits ? guarded(text) : text}\n`;
    node.line = first[part.key] - 1;
  }
  return next;
}
/** Giá trị của con số đang kéo, viết thành thông số cho shader. */
export const dialProps = (dial: Dial): Record<string, number> => ({ [DIAL]: kindOf(dial.word).value });

/** Các đoạn đã sửa, viết để ghi vào file. Dấu nháy ngược mà lọt vào thì phần sau nó thành code chạy thật, nên phải chặn. */
export const editsIn = (parts: LivePart[], edits: Edits) => parts.filter(({ key }) => key in edits).map(({ key, at }) => ({ at, text: edits[key].replace(/[`\\]|\$\{/g, "\\$&") }));

const LIMIT = 40_000;
/** Gói các đoạn đã sửa thành một chữ ngắn để nằm trên đường link. */
export async function pack(edits: Edits) {
  const stream = new Blob([JSON.stringify(edits)]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}
/** Mở gói. Link lạ, hỏng, hay phình ra quá lớn thì coi như không có gì. */
export async function unpack(text: string, code: string, parts: LivePart[]): Promise<Edits> {
  try {
    const bytes = Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).pipeThrough(new TextDecoderStream()).getReader();
    let all = "";
    for (let piece = await reader.read(); !piece.done; piece = await reader.read()) {
      all += piece.value;
      if (all.length > LIMIT) return void reader.cancel(), {};
    }
    const found = JSON.parse(all) as Record<string, unknown>;
    return realEdits(code, parts, Object.fromEntries(Object.entries(found).filter((entry): entry is [string, string] => typeof entry[1] === "string")));
  } catch {
    return {};
  }
}
