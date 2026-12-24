// Mọi shader xếp lớp được trong Shader Mixer, cùng các núm mà lớp nào cũng có.
import type { Control, Tuned } from "./controls";
import data from "./generated/layers.json";
import type { ShaderGroup } from "./shader-groups";

/** Một shader khi là một lớp. */
export interface LayerKind {
  title: string;
  kind: string;
  group: ShaderGroup;
  tags: string[];
  /** Tên trong gói shaders, hoặc trong file `from`. */
  name: string;
  /** Tên file mang theo cả mã shader, khi gói shaders không có sẵn lớp này. */
  from?: string;
  /** Thông số nào là chữ người ta đọc được. */
  says?: string;
  /** Biến đổi những lớp ở dưới, một mình thì không vẽ gì. */
  needs?: boolean;
  /** Đi theo con trỏ. */
  pointer?: boolean;
  /** Đợi người ta bấm. */
  press?: boolean;
  /** Mực, khói cần chừng này mili giây để loang. */
  warmup?: number;
  /** Màu đẹp nhất để nằm dưới nó, vì nó không vẽ kín khung. */
  bg?: string;
  /** Vẽ kín khung, không chừa chỗ nào trong suốt. */
  fills?: boolean;
  /** Những thông số được viết sẵn trong code khi mới thêm vào. */
  start: Tuned;
  controls: Control[];
}

/** Tên và thứ tự như trong Figma. */
export const BLENDS: Record<string, string> = { normal: "Normal", darken: "Darken", multiply: "Multiply", colorBurn: "Color burn", linearBurn: "Plus darker", lighten: "Lighten", screen: "Screen", colorDodge: "Color dodge", linearDodge: "Plus lighter", overlay: "Overlay", softLight: "Soft light", hardLight: "Hard light", difference: "Difference", exclusion: "Exclusion", hue: "Hue", saturation: "Saturation", color: "Color", luminosity: "Luminosity" };
/** Cách một lớp nằm trên các lớp dưới. */
const laid = (start: Tuned): Control[] => [
  { prop: "opacity", label: "Opacity", group: "Layer", type: "range", min: 0, max: 1, step: 0.01, percent: true, default: (start.opacity as number) ?? 1, still: true },
  { prop: "blendMode", label: "Blend", group: "Layer", type: "select", options: Object.keys(BLENDS), labels: Object.values(BLENDS), default: (start.blendMode as string) ?? "normal" },
];
export const PLACING = "Layer position";
/** Chỗ, cỡ và góc của cả lớp. Tên không trùng với thông số của shader nào. */
const placed: Control[] = [
  { prop: "place", label: "Center", group: PLACING, type: "point", default: { x: 0.5, y: 0.5 }, still: true },
  { prop: "grow", label: "Size", group: PLACING, type: "range", min: 0.05, max: 3, step: 0.01, percent: true, default: 1, still: true },
  { prop: "turn", label: "Rotation", group: PLACING, type: "range", min: -180, max: 180, step: 1, default: 0, still: true },
  { prop: "beyond", label: "Edges", group: PLACING, type: "select", options: ["transparent", "stretch", "mirror", "wrap"], labels: ["Transparent", "Stretch", "Mirror", "Wrap"], default: "transparent" },
];
/** Những thông số chỉ có ở đây. Khi vẽ và khi viết code thì chúng thành `transform`, `maskSource`, `maskType`. */
export const HERE = [...placed.map(({ prop }) => prop), "mask", "maskType"];
/** Mọi thông số nói về cả lớp chứ không về shader nằm trong đó. */
export const LAID = ["opacity", "blendMode", ...HERE];

export const layerKinds = Object.fromEntries(Object.entries(data as unknown as Record<string, LayerKind>).map(([id, kind]) => [id, { ...kind, controls: [...laid(kind.start), ...placed, ...kind.controls] }]));
