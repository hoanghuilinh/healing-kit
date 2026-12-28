// Cỡ và vị trí đo bằng điểm ảnh, thay vì theo phần của khung: khung co giãn thì chúng vẫn giữ nguyên. Gói shaders nhận thẳng những giá trị này, nên viết vào code được.
import type { Point } from "./controls";
import { isMotion, type Drive, type Lean, type Swing } from "./motion";

/** Khung mà shader vẽ kín, tính bằng điểm ảnh. */
export interface Frame {
  width: number;
  height: number;
}
/** Khung, và vị trí thì đo từ mép nào của nó: thông số `origin` của shader. */
export interface Ground extends Frame {
  origin?: unknown;
}
/** Cỡ tạm, lúc chưa đo được khung. */
export const FRAME: Frame = { width: 824, height: 608 };

/** Một số của shader đổi ra điểm ảnh theo chiều nào. Tên của gói shaders. "half": số đó là một nửa, điểm ảnh là cả bề. "count": số đó là bao nhiêu ô, điểm ảnh là cỡ một ô. */
export type Ruler = "canvas-height" | "half-canvas-height" | "canvas-width" | "count-canvas-height";
const longOf = (by: Ruler, { width, height }: Frame) => (by === "canvas-width" ? width : by === "half-canvas-height" ? height * 2 : height);
export const toPixels = (by: Ruler, n: number, frame: Frame) => Math.round(by === "count-canvas-height" ? frame.height / n : n * longOf(by, frame));
export const toParts = (by: Ruler, px: number, frame: Frame) => (by === "count-canvas-height" ? frame.height / Math.max(1, px) : px / longOf(by, frame));

export type Px = `${number}px`;
/** Hai đầu của một số đang chạy thì gói shaders chỉ nhận kiểu này. */
interface Length {
  value: number;
  unit: "px";
}
/** Cách mép bao nhiêu, mỗi chiều một số. */
export interface Inset {
  x: Px;
  y: Px;
}
export const isPx = (value: unknown): value is Px => typeof value === "string" && /^-?\d+(\.\d+)?px$/.test(value);
export const isInset = (value: unknown): value is Inset => typeof value === "object" && value !== null && "x" in value && isPx(value.x);
const isLength = (value: unknown): value is Length => typeof value === "object" && value !== null && "unit" in value;
type Run = Swing | Lean | Drive;
/** Số này đang đo bằng điểm ảnh, dù đứng yên hay đang chạy. */
export const inPixels = (value: unknown) => isPx(value) || (isMotion(value) && "outputMin" in value && isLength(value.outputMin));
/** Bỏ đơn vị đi để núm chỉnh làm việc với số trần, và gắn lại. Hai đầu của một số đang chạy thì cùng một đơn vị. */
export const bare = (value: unknown): number | Run => (isPx(value) ? parseFloat(value) : each(value as Run, (n) => (n as unknown as Length).value));
export const measured = (value: number | Run) => (typeof value === "number" ? (`${value}px` as Px) : each(value, (n) => ({ value: n, unit: "px" }) satisfies Length as unknown as number));
/** Làm một phép tính với một số, hoặc với hai đầu của nó khi nó đang chạy. */
export const each = <V extends number | Run>(value: V, change: (n: number) => number) => (typeof value === "number" ? change(value) : { ...(value as Run), outputMin: change(value.outputMin), outputMax: change(value.outputMax) }) as V;

/** Chín chỗ để neo, tên của gói shaders. */
export const PINS: Record<string, string> = { "top-left": "Top left", "top-center": "Top", "top-right": "Top right", "center-left": "Left", center: "Center", "center-right": "Right", "bottom-left": "Bottom left", "bottom-center": "Bottom", "bottom-right": "Bottom right" };
/** Neo vào phía nào của khung, theo mỗi chiều: -1 là phía đầu, 1 là phía cuối, 0 là chính giữa. */
export const pinned = (pin: unknown): Point => ({ x: String(pin).endsWith("left") ? -1 : String(pin).endsWith("right") ? 1 : 0, y: String(pin).startsWith("top") ? -1 : String(pin).startsWith("bottom") ? 1 : 0 });
/** Khoảng cách từ mép đang neo thành tâm của một vật dài `long`, và ngược lại. Hai chiều cùng một phép tính. */
export const across = (side: number, gap: number, long: number, room: number) => (side < 0 ? gap + long / 2 : side > 0 ? room - gap - long / 2 : room / 2 + gap);
export const gapOf = (side: number, center: number, long: number, room: number) => (side < 0 ? center - long / 2 : side > 0 ? room - center - long / 2 : center - room / 2);

export function insetOf({ x, y }: Point, { width, height, origin }: Ground): Inset {
  const side = pinned(origin);
  return { x: `${Math.round(gapOf(side.x, x * width, 0, width))}px`, y: `${Math.round(gapOf(side.y, y * height, 0, height))}px` };
}
export function spotOf({ x, y }: Inset, { width, height, origin }: Ground): Point {
  const side = pinned(origin);
  return { x: across(side.x, parseFloat(x), 0, width) / width, y: across(side.y, parseFloat(y), 0, height) / height };
}
