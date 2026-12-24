import { attribute, Code, literal, openTag } from "./jsx.mjs";
import { isMotion, originOf, readFollow, readMotion, spanOf, steer, waysOf, writeMotion, type Drive, type Follow, type Lean, type Motion, type Swing } from "./motion";
import { FRAME, insetOf, isInset, isPx, measured, spotOf, type Ground, type Inset, type Ruler } from "./pixels";
import { isSample, pictureOnline, pictureSrc, VIDEOS, videoOnline, videoSrc } from "./pictures";
import { fileOf, readShape, writeShape } from "./shapes";

export interface Point {
  x: number;
  y: number;
}
export interface Stop {
  color: string;
  position: number;
}
/** Một ngọn đèn. */
export interface Light {
  position: Point | Follow;
  color: string;
  intensity: number;
}
/** Gói shaders nhận nhiều nhất chừng này đèn. */
export const MOST_LIGHTS = 6;
/** Hình trong shader: tên hình cùng các số của nó. */
export interface Shape {
  type: string;
  [param: string]: unknown;
}
/** Một vị trí: theo phần của khung, cách mép bao nhiêu điểm ảnh, hoặc đi theo con trỏ. */
export type Place = Point | Inset | Follow;
export type Value = number | boolean | string | null | Place | Stop[] | Light[] | Shape | Motion;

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
  /** Đo bằng điểm ảnh được, và đổi ra theo chiều nào. Vị trí thì đo từ mép mà thông số `origin` nêu. */
  px?: Ruler | "edge";
  /** Chữ đi sau số điểm ảnh, khi số đó không phải là chính thông số này: bán kính thì đo cả bề ngang của hình. */
  whole?: string;
  /** Gói shaders đọc được số đo này, nhưng kiểu TypeScript của nó chỉ ghi là một con số. Code phải ép kiểu thì dự án của người dùng mới build được. */
  untyped?: boolean;
  /** Đi theo một lớp khác được, từng điểm ảnh một. Chỉ có trong Shader Mixer. */
  maps?: boolean;
  /** Những lớp mà nó đi theo được: số thứ tự và tên. Tuỳ chồng, nên chỉ có khi núm đang nằm trên trang. */
  sources?: [string, string][];
  /** Một câu dưới núm. */
  note?: string;
  /** Trang đang tự kéo nó để ngắm, không viết vào code. `default` là null. */
  preview?: boolean;
}
export type Control = Common &
  (
    | { type: "range"; min: number; max: number; step: number; default: number | Swing | Lean | Drive | null; unit?: string; percent?: boolean }
    | { type: "switch"; default: boolean }
    | { type: "select"; options: (string | number)[]; labels?: string[]; default: string | number }
    | { type: "text" | "font" | "color"; default: string }
    | { type: "palette"; options: Record<string, string | string[]>; default: string }
    | { type: "point"; default: Point | Follow }
    | { type: "stops"; default: Stop[] | null }
    | { type: "lights"; default: Light[] }
    /** `models: false` là shader tự dựng khối từ đường bao, nên không nhận file 3D. `smooth` thì xem ở `isSmooth`. */
    | { type: "shape" | "form"; default: Shape; models?: false; smooth?: true | string }
    /** Tên một ảnh hay video mẫu, hoặc "own" là file của người dùng. */
    | { type: "picture" | "video"; default: string }
    /** Số thứ tự của một lớp khác trong chồng, hoặc "none". Những lớp chọn được thì tuỳ chồng. */
    | { type: "layer"; default: string }
  );
export type Values = Record<string, Value>;

/** Tên của núm trên trang. */
export const nameOf = ({ label, prop }: Control) => label ?? prop.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()).replace(/ ./g, (c) => c.toLowerCase());

const HEX = /^(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i;
/** Màu người dùng gõ hoặc màu trên URL, có hay không có dấu #. */
export const readColor = (text: string) => (text === "transparent" ? text : HEX.test(text.replace("#", "")) ? `#${text.replace("#", "").toLowerCase()}` : null);
const numbers = (text: string) => text.split(" ").map((word) => (word ? Number(word) : NaN));
/** Chuyển động viết trên địa chỉ trang thì bắt đầu bằng một chữ, số đứng yên thì không. */
const moves = (text: string) => /^[a-z]/.test(text);
function readPoint(text: string): Point | Follow | null {
  if (moves(text)) return readFollow(text);
  const [x, y] = numbers(text);
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
}
const writePoint = (value: Place) => (isMotion(value) ? writeMotion(value) : `${value.x} ${value.y}`);

/** Không màn hình nào cần hơn chừng này. */
const MOST_PIXELS = 4000;
/** Đọc thông số từ URL. Giá trị lạ hoặc ngoài khoảng thì về mặc định. */
export function parse(control: Control, raw: string | null): Value {
  if (raw === null) return control.default;
  switch (control.type) {
    case "range": {
      const px = control.px && raw.includes("px");
      const text = px ? raw.replaceAll("px", "") : raw;
      const [low, high] = px ? [control.px === "count-canvas-height" ? 1 : 0, MOST_PIXELS] : [control.min, control.max];
      const say = px ? measured : (value: Parameters<typeof measured>[0]) => value;
      if (moves(text)) {
        const motion = readMotion(text, px ? [low, high] : spanOf(control));
        return motion && (motion.type === "map" ? control.maps : !control.still && !control.preview) ? say(motion) : control.default;
      }
      const [n] = numbers(text);
      return Number.isFinite(n) ? say(Math.min(high, Math.max(low, n))) : control.default;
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
      const [x, y, ...more] = raw.split(" ");
      if (control.px && isPx(x) && isPx(y) && !more.length) return { x, y };
      return (!(control.still && moves(raw)) && readPoint(raw)) || control.default;
    }
    case "stops": {
      const list = raw.split(" ").map((word) => ({ color: readColor(word.split("_")[0]), position: Number(word.split("_")[1]) }));
      return list.length > 1 && list.every((stop) => stop.color && Number.isFinite(stop.position)) ? (list as Stop[]) : control.default;
    }
    case "lights": {
      const list = raw.split(" ").map((word) => {
        const [at, color, strength] = word.split("_");
        return { position: readPoint(at.replaceAll("~", " ")), color: readColor(color ?? ""), intensity: Math.min(8, Math.max(0, Number(strength))) };
      });
      return list.length <= MOST_LIGHTS && list.every(({ position, color, intensity }) => position && color && Number.isFinite(intensity)) ? (list as Light[]) : control.default;
    }
    case "shape":
    case "form":
      return readShape(control, raw);
    case "picture":
      return raw === "own" || isSample(raw) ? raw : control.default;
    case "video":
      return raw === "own" || Object.hasOwn(VIDEOS, raw) ? raw : control.default;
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
      return writePoint(value as Point);
    case "lights":
      return (value as Light[]).map(({ position, color, intensity }) => `${writePoint(position).replaceAll(" ", "~")}_${color.replace("#", "")}_${intensity}`).join(" ");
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
const plain = (value: Value) => (isPx(value) ? parseFloat(value) : value && typeof value === "object" && "type" in value ? value.type : value);
/** Thông số này có đang tác dụng không, hay thông số khác đã tắt nó đi. */
export const applies = (control: Control, values: Values) => Object.entries(control.when ?? {}).every(([prop, test]) => (Array.isArray(test) ? test.includes(plain(values[prop])) : !test.not.includes(plain(values[prop]))));
/** Mặt khối lúc này có trơn không: vật liệu không có vân, hoặc thông số tạo ra vân đang bằng 0. Quả cầu trơn thì xoay kiểu gì cũng như nhau. */
export function isSmooth(control: Control, values: Values) {
  const smooth = "smooth" in control && control.smooth;
  return smooth === true || (Boolean(smooth) && !values[smooth as string]);
}
/** Những thông số đang có tác dụng. Dải nhiều màu thì thay chỗ cho hai màu lẻ. */
export function inPlay(controls: Control[], values: Values) {
  const listed = controls.some((c) => c.type === "stops" && values[c.prop]);
  return controls.filter((c) => applies(c, values) && !(listed && ["colorA", "colorB"].includes(c.prop)));
}

/** Chỗ của một vị trí trên khung, từ 0 tới 1 mỗi chiều. Đang đi theo con trỏ thì là chỗ nó đứng khi chưa có con trỏ. */
export const placeOf = (value: Place, ground: Ground = FRAME) => (isMotion(value) ? originOf(value) : isInset(value) ? spotOf(value, ground) : value);
/** Mọi vị trí mà các núm này đặt ra trên khung, cả từng ngọn đèn. Tên của đèn là "lights.0". */
export const spotsOf = (controls: Control[], values: Values) =>
  controls.flatMap((c): { key: string; name: string; value: Place; color?: string }[] => {
    if (c.type === "point") return [{ key: c.prop, name: nameOf(c), value: values[c.prop] as Place }];
    return c.type === "lights" ? (values[c.prop] as Light[]).map(({ position, color }, i) => ({ key: `${c.prop}.${i}`, name: `Light ${i + 1}`, value: position, color })) : [];
  });
/** Chỗ mới của một vị trí. Đang đi theo con trỏ thì chỉ đổi chỗ xuất phát, đang đo bằng điểm ảnh thì vẫn đo bằng điểm ảnh. */
export const placed = <P extends Place>(value: P, to: Point, ground: Ground = FRAME) => (isMotion(value) ? steer(value, waysOf(value), to) : isInset(value) ? insetOf(to, ground) : to) as P | Point;
/** Đặt một hay nhiều vị trí vào chỗ mới. Trả về đúng những thông số phải đổi. */
export function spotted(values: Values, moves: Record<string, Place>): Values {
  const next: Values = {};
  for (const [key, position] of Object.entries(moves)) {
    const [prop, i] = key.split(".");
    next[prop] = i === undefined ? position : ((next[prop] ?? values[prop]) as Light[]).map((light, n) => (n === Number(i) ? { ...light, position: position as Light["position"] } : light));
  }
  return next;
}

/** Giá trị thật truyền vào component. File của người dùng chỉ có ở trình duyệt của họ, nên ở đây thay bằng file mẫu. */
export function resolve(control: Control, value: Value): unknown {
  if (control.type === "palette") return control.options[value as string];
  if (control.type !== "picture" && control.type !== "video") return value;
  const name = value === "own" ? control.default : (value as string);
  return control.type === "video" ? videoSrc(name) : pictureSrc(name);
}
/** Giá trị để viết thành code. Chỗ của file người dùng thì là chỗ để điền. */
export function written(control: Control, value: Value) {
  if (control.type === "picture") return pictureOnline(value as string);
  if (control.type === "video") return videoOnline(value as string);
  if (control.untyped && isPx(value)) return new Code(`"${value}" as never`);
  const file = control.type === "shape" && fileOf(value as Shape);
  return file ? { ...(value as Shape), [file.key]: file.yours } : resolve(control, value);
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

interface Edit {
  at: [number, number];
  text: string;
}
/** Sửa từ dưới lên, để những chỗ ở trên không bị xê dịch. */
const edited = (code: string, edits: Edit[]) => edits.toSorted((a, b) => b.at[0] - a.at[0]).reduce((out, { at, text }) => out.slice(0, at[0]) + text + out.slice(at[1]), code);

/** File component với giá trị đang chỉnh. `more`: những chỗ khác trong file cũng đã đổi. */
export function tuneSource(code: string, spots: Spots, tuned: Tuned, tag?: Tag, more: Edit[] = []) {
  const inTag = Object.fromEntries(Object.entries(tuned).filter(([prop]) => !(prop in spots)));
  const edits = Object.entries(tuned)
    .filter(([prop]) => prop in spots)
    .map(([prop, value]) => ({ at: spots[prop], text: literal(value) }))
    .concat(more);
  if (tag && Object.keys(inTag).length) edits.push({ at: tag.at, text: tuneTag(code, tag, inTag).map((piece) => piece.text).join("") });
  return edited(code, edits);
}

export const USAGE_MARK = "data-kit-props";
/** Các props đã chỉnh, viết thành JSX. `here`: đoạn mẫu đã ghi sẵn prop đó, nên sửa ngay tại chỗ. `more`: những prop chen vào chỗ đã chừa. */
export function writeProps(spots: Spots, tuned: Tuned) {
  const all = Object.entries(tuned).map(([prop, value]) => [prop, attribute(prop, value, -1000)]);
  return { here: Object.fromEntries(all.filter(([prop]) => prop in spots)) as Record<string, string>, more: all.filter(([prop]) => !(prop in spots)).map(([, text]) => text).join(" ") };
}
/** Đoạn mẫu với các props đã chỉnh. `spots`: vị trí của từng thuộc tính mà nó đã ghi sẵn. */
export function tuneUsage(usage: string, spots: Spots, tuned: Tuned) {
  const { here, more } = writeProps(spots, tuned);
  return edited(usage, Object.entries(here).map(([prop, text]) => ({ at: spots[prop], text }))).replace(more ? USAGE_MARK : new RegExp(`\\s+${USAGE_MARK}`), () => more);
}
