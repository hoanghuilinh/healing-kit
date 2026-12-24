import { attribute, literal, openTag } from "./jsx.mjs";
import { isMotion, originOf, readFollow, readMotion, spanOf, writeMotion, type Follow, type Lean, type Motion, type Swing } from "./motion";
import { isSample, pictureOnline, pictureSrc } from "./pictures";
import { readShape, SVG_SHAPES, writeShape } from "./shapes";

export interface Point {
  x: number;
  y: number;
}
export interface Stop {
  color: string;
  position: number;
}
/** Hình trong shader: tên hình cùng các số của nó. */
export interface Shape {
  type: string;
  [param: string]: unknown;
}
export type Value = number | boolean | string | null | Point | Stop[] | Shape | Motion;

interface Common {
  prop: string;
  /** Tên trên trang. Không có thì viết lại từ tên prop. */
  label?: string;
  group?: string;
  /** Tên ngắn khi núm nằm ngay dưới tiêu đề nhóm cùng tên với nó. */
  within?: string;
  /** Chỉ có tác dụng khi thông số khác đang mang một trong các giá trị này, hoặc đang khác các giá trị này. Hình thì so bằng tên hình. */
  when?: Record<string, Value[] | { not: Value[] }>;
  /** Không tự chạy hay đi theo con trỏ được: gói shaders chỉ đọc số này lúc dựng chương trình, hoặc nó chính là tốc độ. */
  still?: boolean;
  /** Trang đang tự kéo nó để ngắm, không viết vào code. `default` là null. */
  preview?: boolean;
}
export type Control = Common &
  (
    | { type: "range"; min: number; max: number; step: number; default: number | Swing | Lean | null; unit?: string; percent?: boolean }
    | { type: "switch"; default: boolean }
    | { type: "select"; options: (string | number)[]; labels?: string[]; default: string | number }
    | { type: "text" | "font" | "color"; default: string }
    | { type: "palette"; options: Record<string, string | string[]>; default: string }
    | { type: "point"; default: Point | Follow }
    | { type: "stops"; default: Stop[] | null }
    | { type: "shape" | "form"; default: Shape }
    /** Tên một ảnh mẫu, hoặc "own" là ảnh của người dùng. */
    | { type: "picture"; default: string }
  );
export type Values = Record<string, Value>;

const HEX = /^(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i;
/** Màu người dùng gõ hoặc màu trên URL, có hay không có dấu #. */
export const readColor = (text: string) => (text === "transparent" ? text : HEX.test(text.replace("#", "")) ? `#${text.replace("#", "").toLowerCase()}` : null);
const numbers = (text: string) => text.split(" ").map((word) => (word ? Number(word) : NaN));
/** Chuyển động viết trên địa chỉ trang thì bắt đầu bằng một chữ, số đứng yên thì không. */
const moves = (text: string) => /^[a-z]/.test(text);

/** Đọc thông số từ URL. Giá trị lạ hoặc ngoài khoảng thì về mặc định. */
export function parse(control: Control, raw: string | null): Value {
  if (raw === null) return control.default;
  switch (control.type) {
    case "range": {
      if (moves(raw)) return (!control.still && !control.preview && readMotion(raw, spanOf(control))) || control.default;
      const [n] = numbers(raw);
      return Number.isFinite(n) ? Math.min(control.max, Math.max(control.min, n)) : control.default;
    }
    case "switch":
      return raw === "true";
    case "select":
      return control.options.find((option) => String(option) === raw) ?? control.default;
    case "palette":
      return raw in control.options ? raw : control.default;
    case "color":
      return readColor(raw) ?? control.default;
    case "point": {
      if (moves(raw)) return (!control.still && readFollow(raw)) || control.default;
      const [x, y] = numbers(raw);
      return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : control.default;
    }
    case "stops": {
      const list = raw.split(" ").map((word) => ({ color: readColor(word.split("_")[0]), position: Number(word.split("_")[1]) }));
      return list.length > 1 && list.every((stop) => stop.color && Number.isFinite(stop.position)) ? (list as Stop[]) : control.default;
    }
    case "shape":
    case "form":
      return readShape(control.default, raw);
    case "picture":
      return raw === "own" || isSample(raw) ? raw : control.default;
    default:
      return raw;
  }
}

/** Ngược lại với `parse`: giá trị viết gọn để nằm trên URL. */
export function encode(control: Control, value: Value): string {
  if (value === null) return "";
  if (isMotion(value)) return writeMotion(value);
  switch (control.type) {
    case "color":
      return (value as string).replace("#", "");
    case "point":
      return `${(value as Point).x} ${(value as Point).y}`;
    case "stops":
      return (value as Stop[]).map((stop) => `${stop.color.replace("#", "")}_${stop.position}`).join(" ");
    case "shape":
    case "form":
      return writeShape(control.default, value as Shape);
    default:
      return String(value);
  }
}

export const same = (control: Control, value: Value) => encode(control, value) === encode(control, control.default);
const plain = (value: Value) => (value && typeof value === "object" && "type" in value ? value.type : value);
/** Thông số này có đang tác dụng không, hay thông số khác đã tắt nó đi. */
export const applies = (control: Control, values: Values) => Object.entries(control.when ?? {}).every(([prop, test]) => (Array.isArray(test) ? test.includes(plain(values[prop])) : !test.not.includes(plain(values[prop]))));
/** Những thông số đang có tác dụng. Dải nhiều màu thì thay chỗ cho hai màu lẻ. */
export function inPlay(controls: Control[], values: Values) {
  const listed = controls.some((c) => c.type === "stops" && values[c.prop]);
  return controls.filter((c) => applies(c, values) && !(listed && ["colorA", "colorB"].includes(c.prop)));
}

/** Chỗ của một vị trí trên khung. Đang đi theo con trỏ thì là chỗ nó đứng khi chưa có con trỏ. */
export const placeOf = (value: Value) => (isMotion(value) ? originOf(value as Follow) : (value as Point));

/** Giá trị thật truyền vào component. */
export const resolve = (control: Control, value: Value): unknown => (control.type === "palette" ? control.options[value as string] : control.type === "picture" ? pictureSrc(value === "own" ? control.default : (value as string)) : value);
/** Giá trị để viết thành code: file SVG của người dùng chỉ có ở trình duyệt của họ, trong code là chỗ để điền. */
export function written(control: Control, value: Value) {
  const real = resolve(control, value);
  if (control.type === "picture") return pictureOnline(value as string);
  return control.type === "shape" && SVG_SHAPES.includes((value as Shape).type) ? { ...(value as Shape), svgUrl: "/your-logo.svg" } : real;
}

/** Vị trí giá trị mặc định của từng thông số trong code. */
export type Spots = Record<string, [number, number]>;
/** Một thẻ JSX trong code. Mỗi phần là tên thuộc tính cùng vị trí, "..." là chỗ thông số mới được chen vào trước. */
export interface Tag {
  name: string;
  at: [number, number];
  pad: number;
  kids: boolean;
  parts: [string, number, number][];
}
export type Tuned = Record<string, unknown>;

/** Một mảnh của thẻ. Mảnh mang thuộc tính thì có `prop`, mảnh vừa được viết lại thì `tuned`. */
export interface TagPiece {
  text: string;
  prop?: string;
  tuned?: boolean;
}
/** Thẻ sau khi chỉnh, cắt thành mảnh. */
export function tuneTag(code: string, tag: Tag, tuned: Tuned): TagPiece[] {
  const keys = tag.parts.map(([key]) => key);
  const at = keys.indexOf("...");
  keys.splice(at < 0 ? keys.length : at, 0, ...Object.keys(tuned).filter((key) => !keys.includes(key)));
  const parts = keys.map((key) => (pad: number) => {
    if (key in tuned) return attribute(key, tuned[key], pad);
    const [, start, end] = tag.parts.find(([name]) => name === key)!;
    return code.slice(start, end);
  });
  return openTag(tag.name, parts, tag.pad, tag.kids).map((text, i) => {
    const prop = i > 1 && i % 2 === 0 ? keys[i / 2 - 1] : undefined;
    return prop ? { text, prop, tuned: prop in tuned } : { text };
  });
}

/** File component với giá trị đang chỉnh. `more`: những chỗ khác trong file cũng đã đổi. */
export function tuneSource(code: string, spots: Spots, tuned: Tuned, tag?: Tag, more: { at: [number, number]; text: string }[] = []) {
  const inTag = Object.fromEntries(Object.entries(tuned).filter(([prop]) => !(prop in spots)));
  const edits = Object.entries(tuned)
    .filter(([prop]) => prop in spots)
    .map(([prop, value]) => ({ at: spots[prop], text: literal(value) }))
    .concat(more);
  if (tag && Object.keys(inTag).length) edits.push({ at: tag.at, text: tuneTag(code, tag, inTag).map((piece) => piece.text).join("") });
  return edits.sort((a, b) => b.at[0] - a.at[0]).reduce((out, { at, text }) => out.slice(0, at[0]) + text + out.slice(at[1]), code);
}

export const USAGE_MARK = "data-kit-props";
/** Các props đã chỉnh, viết thành JSX trên một dòng. */
export const writeProps = (tuned: Tuned) => Object.entries(tuned).map(([prop, value]) => attribute(prop, value, -1000)).join(" ");
export const tuneUsage = (usage: string, props: string) => usage.replace(props ? USAGE_MARK : new RegExp(`\\s+${USAGE_MARK}`), () => props);
