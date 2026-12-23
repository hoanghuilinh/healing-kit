// Phần của Shader Mixer mà trang nào cũng dùng được, không kéo theo dữ liệu của 196 lớp.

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

/** Một chồng mới bắt đầu từ một shader: có màu nền nếu nó không vẽ kín khung, có một ảnh ở dưới nếu nó chỉ biến đổi thứ khác. */
export const startMix = (id: string, { needs, bg = "transparent" }: { needs?: boolean; bg?: string }, set: Layer["set"] = {}, picture?: string): Mix => ({
  layers: [...(needs ? [{ id: "image-texture", set: (picture ? { url: picture } : {}) as Layer["set"] }] : []), { id, set }],
  bg,
});
