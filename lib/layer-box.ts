// Khung bao của một lớp trên khung hình Mixer: đổi qua lại giữa chỗ, cỡ, góc của lớp và điểm ảnh trên màn hình.
import type { Point, Values } from "./controls";
import { across, gapOf, pinned, type Frame } from "./pixels";

/** Lớp nằm thế nào trong khung: tâm, phần chiều rộng và chiều cao mà nó chiếm, và góc tính ngược chiều kim đồng hồ như gói shaders. */
export interface Lie {
  place: Point;
  wide: number;
  high: number;
  turn: number;
}
export type Size = Frame;
/** Nằm đúng chỗ, phủ hết khung. */
export const FLAT: Lie = { place: { x: 0.5, y: 0.5 }, wide: 1, high: 1, turn: 0 };

const RAD = Math.PI / 180;
export const plus = (a: Point, b: Point, times = 1): Point => ({ x: a.x + b.x * times, y: a.y + b.y * times });
/** Góc của một đoạn trên màn hình, theo chiều kim đồng hồ, tính bằng độ. */
export const angleOf = ({ x, y }: Point) => Math.atan2(y, x) / RAD;
/** Xoay một đoạn theo góc của lớp. */
export function spin({ x, y }: Point, turn: number): Point {
  const [cos, sin] = [Math.cos(turn * RAD), Math.sin(turn * RAD)];
  return { x: x * cos + y * sin, y: y * cos - x * sin };
}
/** Đưa một góc về khoảng từ -180 tới 180. */
export const around = (turn: number) => turn - 360 * Math.ceil((turn - 180) / 360);

export const middle = ({ place }: Lie, { width, height }: Size): Point => ({ x: place.x * width, y: place.y * height });
/** Một điểm của lớp (từ 0 tới 1 mỗi chiều) nằm ở đâu trong khung. */
export const outOf = (lie: Lie, size: Size, { x, y }: Point): Point => plus(middle(lie, size), spin({ x: (x - 0.5) * size.width * lie.wide, y: (y - 0.5) * size.height * lie.high }, lie.turn));
/** Ngược lại: chỗ này trong khung là điểm nào của lớp. */
export function into(lie: Lie, size: Size, at: Point): Point {
  const { x, y } = spin(plus(at, middle(lie, size), -1), -lie.turn);
  return { x: x / size.width / lie.wide + 0.5, y: y / size.height / lie.high + 0.5 };
}

/** Lớp đang nằm thế nào, theo các núm của nó. `scale`: khung xem đang thu nhỏ bao nhiêu so với cỡ thật. */
export function lieOf(values: Values, { width, height }: Size, scale: number): Lie {
  const [place, turn] = [values.place as Point, values.turn as number];
  const n = (prop: string) => values[prop] as number;
  if (values.room === "frame") return { place, wide: n("grow"), high: n("grow"), turn };
  if (values.room === "part") return { place, wide: n("wide"), high: n("high"), turn };
  const side = pinned(values.pin);
  const [w, h] = [n("across") * scale, n("tall") * scale];
  return { place: { x: across(side.x, n("away") * scale, w, width) / width, y: across(side.y, n("down") * scale, h, height) / height }, wide: w / width, high: h / height, turn };
}
const fine = (n: number, step = 0.001) => Number((Math.round(n / step) * step).toFixed(4));
/** Ngược lại: các núm phải mang số nào để lớp nằm như thế. */
export function laidAt({ place, wide, high, turn }: Lie, { room, pin }: Values, { width, height }: Size, scale: number): Values {
  const at = { x: fine(place.x), y: fine(place.y) };
  if (room === "frame") return { place: at, grow: fine(wide, 0.01), turn };
  if (room === "part") return { place: at, wide: fine(wide), high: fine(high), turn };
  const side = pinned(pin);
  const [w, h] = [Math.round((wide * width) / scale), Math.round((high * height) / scale)];
  return { across: w, tall: h, away: Math.round(gapOf(side.x, (place.x * width) / scale, w, width / scale)), down: Math.round(gapOf(side.y, (place.y * height) / scale, h, height / scale)), turn };
}
/**
 * Đổi cách đo khung của một lớp mà lớp vẫn nằm yên: phần của khung hình ra điểm ảnh, và ngược lại. `size` là cỡ thật của khung hình.
 * Lớp đang phủ kín thì chưa có gì để giữ, nên khung của nó bắt đầu ở cỡ sẵn có. Còn chọn lại cả khung hình là phủ kín trở lại.
 */
export function remeasured(values: Values, room: string, size: Size): Values {
  if (room === "frame") return { room, place: FLAT.place, grow: 1, turn: FLAT.turn };
  const lie = lieOf(values, size, 1);
  return { room, ...(values.room === "frame" && lie.wide === 1 ? {} : laidAt(lie, { ...values, room }, size, 1)) };
}

/** Một chỗ đáng dừng lại, và đường kẻ báo cho người dùng biết mình đang dừng ở đó. */
export type Stop = [to: number, line: number];
/** Chỗ dừng gần nhất trong tầm `reach`, nếu có. */
export function catchOn(n: number, stops: Stop[], reach: number): { to: number; line: number | null } {
  const near = stops.filter(([to]) => Math.abs(n - to) <= reach).sort(([a], [b]) => Math.abs(n - a) - Math.abs(n - b))[0];
  return near ? { to: near[0], line: near[1] } : { to: n, line: null };
}
/** Hai mép và chính giữa của khung, theo một chiều. */
export const edges = (room: number): Stop[] => [0, room / 2, room].map((n) => [n, n]);
/** Tâm lớp dừng ở giữa khung, hoặc ở chỗ cạnh của lớp chạm cạnh của khung. Lớp nằm nghiêng thì chỉ có giữa khung. */
export function stopsOf({ wide, high, turn }: Lie, { width, height }: Size): { x: Stop[]; y: Stop[] } {
  const middles = { x: [[width / 2, width / 2]] as Stop[], y: [[height / 2, height / 2]] as Stop[] };
  if (turn % 90) return middles;
  const [x, y] = (turn % 180 ? [height * high, width * wide] : [width * wide, height * high]).map((n) => n / 2);
  return { x: [...middles.x, [x, 0], [width - x, width]], y: [...middles.y, [y, 0], [height - y, height]] };
}

/** Kéo một góc hay một cạnh của ô: phía đối diện đứng yên. `end` là góc hay cạnh đang kéo, từ -1 tới 1 mỗi chiều; `by` là đoạn đã kéo. */
export function stretched(lie: Lie, size: Size, end: Point, by: Point, { reach, least, most, keep }: { reach: number; least: number; most: Size; keep: boolean }) {
  const { x: dx, y: dy } = spin(by, -lie.turn);
  const [w, h] = [size.width * lie.wide, size.height * lie.high];
  const center = middle(lie, size);
  const pull = (side: number, long: number, more: number, room: number, at: number, limit: number) => {
    if (!side) return { long, line: null };
    const fixed = at - (side * long) / 2;
    const free = Math.min(limit, Math.max(least, long + side * more));
    // Ô nằm nghiêng thì cạnh của nó không chạm được cạnh của khung.
    const { to, line } = lie.turn ? { to: 0, line: null } : catchOn(fixed + side * free, edges(room), reach);
    const long2 = line === null ? free : side * (to - fixed);
    return long2 < least ? { long: free, line: null } : { long: long2, line };
  };
  const [x, y] = [pull(end.x, w, dx, size.width, center.x, most.width), pull(end.y, h, dy, size.height, center.y, most.height)];
  if (keep && end.x && end.y) {
    const by = Math.max(x.long / w, y.long / h);
    Object.assign(x, { long: w * by, line: null });
    Object.assign(y, { long: h * by, line: null });
  }
  const to = plus(center, spin({ x: (end.x * (x.long - w)) / 2, y: (end.y * (y.long - h)) / 2 }, lie.turn));
  return { lie: { ...lie, place: { x: to.x / size.width, y: to.y / size.height }, wide: x.long / size.width, high: y.long / size.height }, x: x.line, y: y.line };
}
