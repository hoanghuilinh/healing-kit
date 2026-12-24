// Khung bao của một lớp trên khung hình Mixer: đổi qua lại giữa chỗ, cỡ, góc của lớp và điểm ảnh trên màn hình.
import type { Point } from "./controls";

/** Lớp nằm thế nào trong khung: tâm, cỡ, và góc tính ngược chiều kim đồng hồ như gói shaders. */
export interface Lie {
  place: Point;
  grow: number;
  turn: number;
}
export interface Size {
  width: number;
  height: number;
}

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
export const outOf = (lie: Lie, size: Size, { x, y }: Point): Point => plus(middle(lie, size), spin({ x: (x - 0.5) * size.width * lie.grow, y: (y - 0.5) * size.height * lie.grow }, lie.turn));
/** Ngược lại: chỗ này trong khung là điểm nào của lớp. */
export function into(lie: Lie, size: Size, at: Point): Point {
  const { x, y } = spin(plus(at, middle(lie, size), -1), -lie.turn);
  return { x: x / size.width / lie.grow + 0.5, y: y / size.height / lie.grow + 0.5 };
}

/** Một chỗ đáng dừng lại, và đường kẻ báo cho người dùng biết mình đang dừng ở đó. */
export type Stop = [to: number, line: number];
/** Chỗ dừng gần nhất trong tầm `reach`, nếu có. */
export function catchOn(n: number, stops: Stop[], reach: number): { to: number; line: number | null } {
  const near = stops.filter(([to]) => Math.abs(n - to) <= reach).sort(([a], [b]) => Math.abs(n - a) - Math.abs(n - b))[0];
  return near ? { to: near[0], line: near[1] } : { to: n, line: null };
}
/** Tâm lớp dừng ở giữa khung, hoặc ở chỗ cạnh của lớp chạm cạnh của khung. Lớp nằm nghiêng thì chỉ có giữa khung. */
export function stopsOf({ grow, turn }: Lie, { width, height }: Size): { x: Stop[]; y: Stop[] } {
  const middles = { x: [[width / 2, width / 2]] as Stop[], y: [[height / 2, height / 2]] as Stop[] };
  if (turn % 90) return middles;
  const [across, down] = (turn % 180 ? [height, width] : [width, height]).map((n) => (n * grow) / 2);
  return { x: [...middles.x, [across, 0], [width - across, width]], y: [...middles.y, [down, 0], [height - down, height]] };
}
