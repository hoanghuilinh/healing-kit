// Mọi shader xếp lớp được trong Shader Mixer, cùng các núm mà lớp nào cũng có.
import { parse, type Control, type Tuned, type Values } from "./controls";
import data from "./generated/layers.json" with { type: "json" };
import type { Layer } from "./mix-link";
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
  /** Biến đổi những lớp ở dưới, hoặc những lớp nằm trong nó. Một mình thì không vẽ gì. */
  needs?: boolean;
  /** Chứa được lớp khác mà không phải hiệu ứng: nhóm thì chỉ có những gì nằm trong nó, còn lại thì tự vẽ được. */
  holds?: "only" | "also";
  /** Vẽ lại cho vừa một cái khung nhỏ hơn. Không có thì chỉ bị cắt ở mép khung. */
  fits?: boolean;
  /** Thông số nào là chỗ của nó trên khung hình. Xếp thành hàng thì hàng lo việc đó. */
  sits?: string[];
  /** Đi theo con trỏ. */
  pointer?: boolean;
  /** Đợi người ta bấm. */
  press?: boolean;
  /** Xin dùng camera của người xem. */
  camera?: boolean;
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

/** Tên và thứ tự như trong Figma. Hai kiểu cuối chỉ khác "Normal" ở chỗ lớp trong mờ: OKLab trộn đều tay, OKLCH đi vòng theo bánh xe màu nên xanh dương trên vàng ra xanh lá chứ không ra xám. */
export const BLENDS: Record<string, string> = { normal: "Normal", darken: "Darken", multiply: "Multiply", colorBurn: "Color burn", linearBurn: "Plus darker", lighten: "Lighten", screen: "Screen", colorDodge: "Color dodge", linearDodge: "Plus lighter", overlay: "Overlay", softLight: "Soft light", hardLight: "Hard light", difference: "Difference", exclusion: "Exclusion", hue: "Hue", saturation: "Saturation", color: "Color", luminosity: "Luminosity", "normal-oklab": "Normal in OKLab", "normal-oklch": "Normal in OKLCH" };
/** Cách một lớp nằm trên các lớp dưới. */
const laid = (start: Tuned): Control[] => [
  { prop: "opacity", label: "Opacity", group: "Layer", type: "range", min: 0, max: 1, step: 0.01, percent: true, default: (start.opacity as number) ?? 1, still: true },
  { prop: "blendMode", label: "Blend", group: "Layer", type: "select", options: Object.keys(BLENDS), labels: Object.values(BLENDS), default: (start.blendMode as string) ?? "normal" },
];
export const PLACING = "Layer position";
/** Chín chỗ để neo, tên của gói shaders. */
export const PINS: Record<string, string> = { "top-left": "Top left", "top-center": "Top", "top-right": "Top right", "center-left": "Left", center: "Center", "center-right": "Right", "bottom-left": "Bottom left", "bottom-center": "Bottom", "bottom-right": "Bottom right" };
const pins = { type: "select" as const, options: Object.keys(PINS), labels: Object.values(PINS), default: "center" };
const PART = { room: ["part"] };
const FIXED = { room: ["fixed"] };
/** Chỗ, cỡ và góc của cả lớp, hoặc cái khung nhỏ mà nó nằm trong. Tên không trùng với thông số của shader nào. */
const placed: Control[] = [
  { prop: "room", label: "Covers", group: PLACING, type: "select", options: ["frame", "part", "fixed"], labels: ["The whole frame", "A part of the frame", "A box measured in pixels"], default: "frame" },
  { prop: "pin", label: "Held to", group: PLACING, ...pins, when: FIXED },
  { prop: "place", label: "Center", group: PLACING, type: "point", default: { x: 0.5, y: 0.5 }, still: true, when: { room: { not: ["fixed"] } } },
  { prop: "away", label: "From the side", group: PLACING, type: "range", min: -400, max: 800, step: 1, unit: "px", default: 0, still: true, when: FIXED },
  { prop: "down", label: "From the top or bottom", group: PLACING, type: "range", min: -400, max: 800, step: 1, unit: "px", default: 0, still: true, when: FIXED },
  { prop: "grow", label: "Size", group: PLACING, type: "range", min: 0.05, max: 3, step: 0.01, percent: true, default: 1, still: true, when: { room: ["frame"] } },
  { prop: "wide", label: "Width", group: PLACING, type: "range", min: 0.02, max: 1.5, step: 0.01, percent: true, default: 0.6, still: true, when: PART },
  { prop: "high", label: "Height", group: PLACING, type: "range", min: 0.02, max: 1.5, step: 0.01, percent: true, default: 0.6, still: true, when: PART },
  { prop: "across", label: "Width", group: PLACING, type: "range", min: 8, max: 1600, step: 1, unit: "px", default: 320, still: true, when: FIXED },
  { prop: "tall", label: "Height", group: PLACING, type: "range", min: 8, max: 1200, step: 1, unit: "px", default: 200, still: true, when: FIXED },
  { prop: "corners", label: "Corners", group: PLACING, type: "range", min: 0, max: 240, step: 1, unit: "px", default: 0, still: true, when: { room: { not: ["frame"] } } },
  { prop: "turn", label: "Rotation", group: PLACING, type: "range", min: -180, max: 180, step: 1, default: 0, still: true },
  { prop: "beyond", label: "Edges", group: PLACING, type: "select", options: ["transparent", "stretch", "mirror", "wrap"], labels: ["Transparent", "Stretch", "Mirror", "Wrap"], default: "transparent", when: { room: ["frame"] } },
];
const LINED = { lines: { not: ["none"] } };
/** Cách một nhóm xếp những gì nằm trong nó. */
const flow: Control[] = [
  { prop: "lines", label: "Arrange", group: "Group", type: "select", options: ["none", "row", "column"], labels: ["Free", "In a row", "In a column"], default: "none" },
  { prop: "apart", label: "Gap", group: "Group", type: "range", min: 0, max: 200, step: 1, unit: "px", default: 0, still: true, when: LINED },
  { prop: "level", label: "Align", group: "Group", type: "select", options: ["start", "center", "end"], labels: ["Start", "Center", "End"], default: "center", when: LINED },
  { prop: "hang", label: "Held to", group: "Group", ...pins, when: LINED },
  { prop: "side", label: "From the side", group: "Group", type: "range", min: -400, max: 400, step: 1, unit: "px", default: 0, still: true, when: LINED },
  { prop: "drop", label: "From the top or bottom", group: "Group", type: "range", min: -400, max: 400, step: 1, unit: "px", default: 0, still: true, when: LINED },
];
export const NONE = "none";
/** Những thông số chỉ có ở đây. Khi vẽ và khi viết code thì chúng thành `transform`, `boundingBox`, `flow`, `maskSource`, `maskType`. */
export const HERE = [...[...placed, ...flow].map(({ prop }) => prop), "mask", "maskType", "loose", "holds"];
/** Mọi thông số nói về cả lớp chứ không về shader nằm trong đó. */
export const LAID = ["opacity", "blendMode", ...HERE.filter((prop) => !flow.some((c) => c.prop === prop))];

export const layerKinds = Object.fromEntries(Object.entries(data as unknown as Record<string, LayerKind>).map(([id, kind]) => [id, { ...kind, controls: [...laid(kind.start), ...placed, ...(kind.holds === "only" ? flow : []), ...kind.controls] }]));

/** Mọi giá trị của một lớp, kể cả những thông số chỉ có khi nó nằm trong một chồng. */
export const layerValues = ({ id, set }: Layer): Values => ({ ...Object.fromEntries(layerKinds[id].controls.map((c) => [c.prop, parse(c, set[c.prop] ?? null)])), mask: set.mask ?? NONE, maskType: set.maskType ?? "alpha", loose: set.loose === "true" });
