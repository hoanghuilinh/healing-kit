// Phần của Shader Mixer mà trang nào cũng dùng được, không kéo theo dữ liệu của hơn 200 lớp.

export interface Layer {
  id: string;
  /** Thông số đã đổi, viết gọn như trên địa chỉ trang. */
  set: Record<string, string>;
  /** Đang tắt. */
  off?: boolean;
}
export interface Mix {
  /** Lớp dưới cùng đứng đầu. */
  layers: Layer[];
  /** Màu của khung ở dưới mọi lớp, hoặc "transparent". */
  bg: string;
}

/** `mix=aurora.film-grain&2.strength=0.4&bg=050a18`: tên các lớp từ dưới lên, thông số theo số thứ tự, màu khung. */
export const writeMix = ({ layers, bg }: Mix) =>
  new URLSearchParams([
    ["mix", layers.map(({ id }) => id).join(".")],
    ...layers.flatMap(({ set, off }, i) => [...Object.entries(set).map(([prop, raw]) => [`${i + 1}.${prop}`, raw]), ...(off ? [[`${i + 1}.off`, "1"]] : [])]),
    ...(bg === "transparent" ? [] : [["bg", bg.slice(1)]]),
  ]);

/** Bố cục trên trang riêng của một shader, viết thành một chồng. */
export interface MixStart {
  text: string;
  /** Shader đó là lớp thứ mấy. */
  at: number;
  /** Lớp nào là ảnh. */
  picture?: number;
}
/** Đường từ trang riêng của một shader sang Shader Mixer, mang theo những gì đã chỉnh và ảnh đang dùng. */
export function toMixer({ text, at, picture }: MixStart, set: Layer["set"], shown?: string) {
  const mix = new URLSearchParams(text);
  for (const [prop, raw] of Object.entries(set)) mix.set(`${at}.${prop}`, raw);
  if (picture && shown) mix.set(`${picture}.url`, shown);
  return `/shaders/mix?${mix}`;
}
