// Thông số tự chạy, hoặc đi theo con trỏ. Giá trị chính là cấu hình của gói shaders, nên viết thẳng vào code được.
import type { Point } from "./controls";

/** Tên các kiểu nhịp, đúng như trong code. */
export const EASINGS = { sine: "Sine", linear: "Linear", quad: "Quad", expo: "Expo", bounce: "Bounce" };
export type Easing = keyof typeof EASINGS;

/** Tự chạy từ số này tới số kia: rồi quay lại, hoặc rồi bắt đầu lại từ đầu. */
export interface Swing {
  type: "auto-animate";
  mode: "ping-pong" | "loop";
  outputMin: number;
  outputMax: number;
  speed?: number;
  easing?: Easing;
}
/** Đi theo con trỏ: ở mép trái hay mép trên là số này, ở mép kia là số kia. */
export interface Lean {
  type: "mouse";
  axis: "x" | "y";
  outputMin: number;
  outputMax: number;
  smoothing?: number;
  momentum?: number;
  curve?: number;
}
/** Vị trí đi theo con trỏ. `x` hay `y` là số thì chiều đó đứng yên. */
export interface Follow {
  type: "mouse-position";
  x?: number;
  y?: number;
  reach?: number;
  originX?: number;
  originY?: number;
  smoothing?: number;
  momentum?: number;
  /** Con trỏ sang phải thì nó sang trái, con trỏ xuống thì nó lên. */
  invertX?: boolean;
  invertY?: boolean;
}
/** Đọc gì ở lớp kia: chỗ nào có hình, chỗ nào trống, chỗ nào sáng, chỗ nào tối. Tên của gói shaders. */
export const CHANNELS = { luminance: "Light", luminanceInverted: "Dark", alpha: "Filled", alphaInverted: "Empty" };
export type Channel = keyof typeof CHANNELS;
/** Đi theo một lớp khác, từng điểm ảnh một: chỗ nào lớp đó tối thì là số đầu, chỗ nào sáng thì là số sau. Chỉ có trong Shader Mixer. */
export interface Drive {
  type: "map";
  /** Lớp thứ mấy trong chồng, đếm từ 1. Lúc vẽ và lúc viết code thì thay bằng tên lớp. */
  source: string;
  channel: Channel;
  inputMin: number;
  inputMax: number;
  outputMin: number;
  outputMax: number;
  curve?: number;
}
export type Motion = Swing | Lean | Follow | Drive;

export const isMotion = (value: unknown): value is Motion => typeof value === "object" && value !== null && "type" in value && ["auto-animate", "mouse", "mouse-position", "map"].includes(value.type as string);
/** Giá trị này có cần một con trỏ để động đậy không. Hình khối thì từng số bên trong cũng tự chạy được. */
export const follows = (value: unknown): boolean => (isMotion(value) ? value.type.startsWith("mouse") : typeof value === "object" && value !== null && Object.values(value).some(follows));

/** Những gì gói shaders tự hiểu khi code không ghi. */
const TAKEN: Record<string, unknown> = { speed: 1, easing: "sine", smoothing: 0, momentum: 0, reach: 1, originX: 0.5, originY: 0.5, curve: 0, invertX: false, invertY: false };
/** Đổi vài thứ của một chuyển động, và chỉ giữ lại những gì code phải ghi ra. */
export const moved = <M extends Motion>(motion: M, change: { [K in keyof M]?: M[K] | undefined }): M => Object.fromEntries(Object.entries({ ...motion, ...change }).filter(([key, value]) => value !== undefined && value !== TAKEN[key])) as unknown as M;

const tidy = (n: number) => Number(n.toFixed(4));
/** Gói gốc chạy một vòng trong 5 giây khi `speed` là 1. Người ta nghĩ bằng giây. */
export const secondsOf = ({ speed = 1 }: Swing) => Number((5 / Math.abs(speed || 1)).toFixed(1));
export const speedFor = (seconds: number) => tidy(5 / seconds);
/** Những khoảng giây để chọn: ngắn thì sát nhau, dài thì thưa. */
export const PACES = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100, 120];
export const paceNear = (seconds: number) => PACES.reduce((best, pace, i) => (Math.abs(pace - seconds) < Math.abs(PACES[best] - seconds) ? i : best), 0);

interface Track {
  prop: string;
  min: number;
  max: number;
  step: number;
}
/** Góc xoay thì hết một vòng là về đúng chỗ cũ, chạy hoài không thấy mối nối. Độ mở của cung tròn thì không phải góc xoay. */
const circles = ({ prop, min, max }: Track) => max - min === 360 && !/aperture|sweep|twist/i.test(prop);
/** Hai đầu thước khi thông số chuyển động: góc thì luôn đủ chỗ cho một vòng từ 0. */
export const spanOf = (track: Track): [number, number] => [track.min, circles(track) ? 360 : track.max];

/** Bấm một cái là chạy, quanh chỗ đang để. */
export function startSwing(track: Track, value: number): Swing {
  if (circles(track)) return { type: "auto-animate", mode: "loop", outputMin: 0, outputMax: 360, speed: speedFor(20), easing: "linear" };
  const { min, max, step } = track;
  const room = max - min;
  const by = Math.max(step, Math.min(room / 4, Math.max(Math.abs(value) / 2, room / 10)));
  const near = (n: number) => tidy(Math.min(max, Math.max(min, Math.round(n / step) * step)));
  // Sát một đầu thước thì đi về phía còn trống.
  const from = near(value + by > max ? value - by * 2 : value - by);
  const to = near(value - by < min ? value + by * 2 : value + by);
  return { type: "auto-animate", mode: "ping-pong", outputMin: from, outputMax: to };
}
type Ends = Pick<Swing, "outputMin" | "outputMax">;
export const leanFrom = ({ outputMin, outputMax }: Ends): Lean => ({ type: "mouse", axis: "x", outputMin, outputMax, smoothing: 0.3 });
export const swingFrom = ({ outputMin, outputMax }: Ends): Swing => ({ type: "auto-animate", mode: "ping-pong", outputMin, outputMax });
export const driveFrom = ({ outputMin, outputMax }: Ends, source: string): Drive => ({ type: "map", source, channel: "luminance", inputMin: 0, inputMax: 1, outputMin, outputMax });
/** Chỗ đứng yên của một thông số vừa thôi chuyển động: chính giữa. Độ mạnh mà đứng ở 0 thì không còn gì để xem, nên lấy đầu sau. */
export function restOf(motion: Swing | Lean | Drive, { prop, step }: Track) {
  if (motion.type === "auto-animate" && motion.mode === "loop") return motion.outputMin;
  return tidy(Math.round((motion.outputMin + motion.outputMax) / 2 / step) * step) || (/angle|rotat/i.test(prop) ? 0 : motion.outputMax);
}

export const startFollow = (at: Point): Follow => moved<Follow>({ type: "mouse-position" }, { originX: at.x, originY: at.y, smoothing: 0.2 });
/** Vị trí đi theo con trỏ thì đứng ở đây khi chưa có con trỏ. */
export const originOf = ({ originX = 0.5, originY = 0.5 }: Follow): Point => ({ x: originX, y: originY });
export type Ways = "both" | "x" | "y";
export const waysOf = ({ x, y }: Follow): Ways => (y !== undefined ? "x" : x !== undefined ? "y" : "both");
/** Chiều đứng yên thì đứng ở điểm gốc. */
export const steer = (motion: Follow, ways: Ways, { x, y }: Point) => moved(motion, { x: ways === "y" ? x : undefined, y: ways === "x" ? y : undefined, originX: x, originY: y });

/** Chiều nào đi ngược với con trỏ. */
export type Against = "none" | "x" | "y" | "xy";
export const againstOf = ({ invertX, invertY }: Follow) => (`${invertX ? "x" : ""}${invertY ? "y" : ""}` || "none") as Against;
export const oppose = (motion: Follow, against: Against) => moved(motion, { invertX: against.includes("x"), invertY: against.includes("y") });

/** Một đầu của số đang chạy: số trần, hoặc đo bằng điểm ảnh. */
const endOf = (n: number | { value: number }) => (typeof n === "number" ? n : `${n.value}px`);
/** Viết gọn để nằm trên địa chỉ trang: "swing 0.2 0.5 1 sine", "loop 0 360 0.1 linear", "x 40px 80px 0.3", "follow 0.5 0.5 1 0.2 0 x", "by 2 luminance 0.1 0.6". Phần cuối giống mặc định thì bỏ. */
export function writeMotion(motion: Motion) {
  const { speed = 1, easing = "sine", smoothing = 0, momentum = 0, reach = 1, curve = 0 } = motion as Swing & Lean & Follow;
  const [words, taken] =
    motion.type === "auto-animate"
      ? [[motion.mode === "loop" ? "loop" : "swing", endOf(motion.outputMin), endOf(motion.outputMax), speed, easing], [1, "sine"]]
      : motion.type === "mouse"
        ? [[motion.axis, endOf(motion.outputMin), endOf(motion.outputMax), smoothing, momentum, curve], [0, 0, 0]]
        : motion.type === "map"
          ? [["by", motion.source, motion.channel, endOf(motion.outputMin), endOf(motion.outputMax), motion.inputMin, motion.inputMax, curve], [0, 1, 0]]
          : [[{ both: "follow", x: "followx", y: "followy" }[waysOf(motion)], originOf(motion).x, originOf(motion).y, reach, smoothing, momentum, againstOf(motion)], [1, 0, 0, "none"]];
  while (taken.length && words.at(-1) === taken.at(-1)) {
    words.pop();
    taken.pop();
  }
  return words.join(" ");
}

/** Đọc lại. Thiếu số hoặc không hiểu thì là null. */
export function readMotion(text: string, [low, high]: [number, number]): Swing | Lean | Drive | null {
  const [sign, ...words] = text.split(" ");
  const number = reader(words);
  if (sign === "by") {
    const [source, channel] = words;
    const [outputMin, outputMax] = [number(2, NaN, low, high), number(3, NaN, low, high)];
    if (!/^\d+$/.test(source ?? "") || !Object.hasOwn(CHANNELS, channel ?? "") || Number.isNaN(outputMin + outputMax)) return null;
    return moved<Drive>({ type: "map", source, channel: channel as Channel, inputMin: number(4, 0, 0, 1), inputMax: number(5, 1, 0, 1), outputMin, outputMax }, { curve: number(6, 0, -1, 1) });
  }
  const outputMin = number(0, NaN, low, high);
  const outputMax = number(1, NaN, low, high);
  if (Number.isNaN(outputMin + outputMax)) return null;
  if (sign === "swing" || sign === "loop") {
    const easing = (Object.hasOwn(EASINGS, words[3] ?? "") ? words[3] : "sine") as Easing;
    return moved<Swing>({ type: "auto-animate", mode: sign === "loop" ? "loop" : "ping-pong", outputMin, outputMax }, { speed: number(2, 1, 0.02, 10), easing });
  }
  if (sign !== "x" && sign !== "y") return null;
  return moved<Lean>({ type: "mouse", axis: sign, outputMin, outputMax }, { smoothing: number(2, 0, 0, 1), momentum: number(3, 0, 0, 1), curve: number(4, 0, -1, 1) });
}
export function readFollow(text: string): Follow | null {
  const [sign, ...words] = text.split(" ");
  const ways = ({ follow: "both", followx: "x", followy: "y" } as const)[sign];
  if (!ways) return null;
  const number = reader(words);
  // Link cũ viết chiều ngược bằng tầm đi âm.
  const reach = number(2, 1, -2, 2);
  const motion = moved<Follow>({ type: "mouse-position" }, { reach: Math.abs(reach), smoothing: number(3, 0, 0, 1), momentum: number(4, 0, 0, 1) });
  const against = reach < 0 ? "xy" : /^(x|y|xy)$/.test(words[5] ?? "") ? (words[5] as Against) : "none";
  return steer(oppose(motion, against), ways, { x: number(0, 0.5, -1, 2), y: number(1, 0.5, -1, 2) });
}
const reader = (words: string[]) => (i: number, base: number, min: number, max: number) => {
  const n = words[i] ? Number(words[i]) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : base;
};
