// Phần của Shader Mixer mà trang nào cũng dùng được, không kéo theo dữ liệu của hơn 200 lớp.

export interface Layer {
  id: string;
  /** Thông số đã đổi, viết gọn như trên địa chỉ trang. */
  set: Record<string, string>;
  /** Đang tắt. */
  off?: boolean;
  /** Nằm sâu mấy bậc trong những lớp khác. Lớp chứa nó đứng ngay trên cả nhóm. Không có là nằm ngoài cùng. */
  deep?: number;
}
export interface Mix {
  /** Lớp dưới cùng đứng đầu. */
  layers: Layer[];
  /** Màu của khung ở dưới mọi lớp, hoặc "transparent". */
  bg: string;
  /** Cách nén những màu sáng quá mức màn hình, tên của gói shaders. Không có là để nguyên. */
  tone?: string;
  /** Dùng dải màu rộng của màn hình đời mới. */
  p3?: boolean;
}

/** `mix=aurora.film-grain&2.strength=0.4&bg=050a18`: tên các lớp từ dưới lên, thông số theo số thứ tự, màu khung. `1.in=1`: lớp 1 nằm trong lớp chứa nó. */
export const writeMix = ({ layers, bg, tone, p3 }: Mix) =>
  new URLSearchParams([
    ["mix", layers.map(({ id }) => id).join(".")],
    ...layers.flatMap(({ set, off, deep }, i) => [...Object.entries(set).map(([prop, raw]) => [`${i + 1}.${prop}`, raw]), ...(off ? [[`${i + 1}.off`, "1"]] : []), ...(deep ? [[`${i + 1}.in`, String(deep)]] : [])]),
    ...(bg === "transparent" ? [] : [["bg", bg.slice(1)]]),
    ...(tone ? [["tone", tone]] : []),
    ...(p3 ? [["p3", "1"]] : []),
  ]);

/** Bố cục trên trang riêng của một shader, viết thành một chồng. */
export interface MixStart {
  text: string;
  /** Shader đó là lớp thứ mấy. */
  at: number;
  /** Những lớp nào là ảnh. */
  pictures?: number[];
}
/** Đường từ trang riêng của một shader sang Shader Mixer, mang theo những gì đã chỉnh và ảnh đang dùng. */
export function toMixer({ text, at, pictures = [] }: MixStart, set: Layer["set"], shown?: string) {
  const mix = new URLSearchParams(text);
  for (const [prop, raw] of Object.entries(set)) mix.set(`${at}.${prop}`, raw);
  if (shown) for (const picture of pictures) mix.set(`${picture}.url`, shown);
  return `/shaders/mix?${mix}`;
}
