import type { Control, Stop, Values } from "./controls";

const channels = (color: string) => {
  const hex = color.replace("#", "");
  const full = hex.length < 6 ? [...hex].map((c) => c + c).join("") : hex;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
};
const hex = (rgb: number[]) => `#${rgb.map((n) => Math.round(n).toString(16).padStart(2, "0")).join("")}`;

/** Sáu số hex, dạng duy nhất ô chọn màu của trình duyệt nhận. */
export const solid = (color: string) => (color === "transparent" ? "#000000" : hex(channels(color)));
/** Hai số hex cuối nếu màu có độ trong suốt. */
export const alphaOf = (color: string) => (color.length === 9 ? color.slice(7) : "");
export const mix = (a: string, b: string, t: number) => {
  const [from, to] = [channels(a), channels(b)];
  return hex(from.map((n, i) => n + (to[i] - n) * t));
};
const light = (color: string) => channels(color).reduce((sum, n, i) => sum + (n / 255) ** 2.2 * [0.2126, 0.7152, 0.0722][i], 0);

export const inOrder = (stops: Stop[]) => [...stops].sort((a, b) => a.position - b.position);
/** Màu tại một điểm trên dải. */
export function colorAt(stops: Stop[], position: number) {
  const sorted = inOrder(stops);
  const next = sorted.findIndex((stop) => stop.position >= position);
  if (next <= 0) return solid(sorted.at(next)!.color);
  const [a, b] = [sorted[next - 1], sorted[next]];
  return mix(a.color, b.color, (position - a.position) / (b.position - a.position || 1));
}

// Mỗi bộ xếp từ tối tới sáng.
const PALETTES = [
  ["#0b2a3a", "#12606c", "#2ba394", "#f2c879", "#fff3df"],
  ["#2a100b", "#8f2f1a", "#e25a2b", "#f7a84c", "#ffeacb"],
  ["#17291c", "#3f6d38", "#91b24d", "#f1ca4f", "#fff8dc"],
  ["#2c1322", "#7d2c4c", "#d9536a", "#f59f80", "#fde6d3"],
  ["#0f1e3d", "#23538f", "#5b9ed3", "#f3b48c", "#fdf1e4"],
  ["#1f231b", "#5a6345", "#aba96c", "#db8c5c", "#f5e9d8"],
  ["#0e1020", "#2a3c8c", "#e4405c", "#ffb231", "#fff5d9"],
  ["#0d0d0e", "#3c3c3f", "#7e7e82", "#bfbfc2", "#f7f7f5"],
  ["#1e2a10", "#6a8f1f", "#c8d530", "#ffd545", "#fffce3"],
  ["#0b2130", "#2c6c8b", "#7dc5d1", "#d0eae6", "#ffffff"],
  ["#1e1512", "#7b3b22", "#ca753d", "#41918c", "#eaf0e7"],
  ["#231a3a", "#0f6e7a", "#f0607a", "#ffc36b", "#fdf6e9"],
];

/** Đổi cả bộ màu mà giữ nguyên chỗ nào tối, chỗ nào sáng. Trả về null khi shader không có đủ màu để đổi. */
export function recolor(controls: Control[], turn: number): Values | null {
  const slots = controls.flatMap((control) => {
    if (control.type === "color" && control.default !== "transparent") return [{ prop: control.prop, index: -1, color: control.default }];
    return control.type === "stops" && control.default ? control.default.map((stop, index) => ({ prop: control.prop, index, color: stop.color })) : [];
  });
  if (slots.length < 2) return null;
  const palette = PALETTES[turn % PALETTES.length].map((color, i, all) => ({ color, position: i / (all.length - 1) }));
  const values: Values = Object.fromEntries(controls.filter((c) => c.type === "stops" && c.default).map((c) => [c.prop, structuredClone(c.default as Stop[])]));
  [...slots]
    .sort((a, b) => light(a.color) - light(b.color))
    .forEach(({ prop, index, color }, rank) => {
      const next = colorAt(palette, rank / (slots.length - 1)) + alphaOf(color);
      if (index < 0) values[prop] = next;
      else (values[prop] as Stop[])[index].color = next;
    });
  return values;
}
export const PALETTE_COUNT = PALETTES.length;
