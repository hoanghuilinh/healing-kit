// Shader Mixer: một chồng lớp nằm gọn trong địa chỉ trang, và viết ra được thành code.
import { inPlay, parse, readColor, resolve, same, written, type Control, type Tuned, type Values } from "./controls";
import data from "./generated/layers.json";
import { attribute, openTag } from "./jsx.mjs";
import type { Layer, Mix } from "./mix-link";
import type { ShaderGroup } from "./shader-groups";
import { command } from "./site";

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
  /** Những thông số được viết sẵn trong code khi mới thêm vào. */
  start: Tuned;
  controls: Control[];
}

/** Tên và thứ tự như trong Figma. */
const BLENDS: Record<string, string> = { normal: "Normal", darken: "Darken", multiply: "Multiply", colorBurn: "Color burn", linearBurn: "Plus darker", lighten: "Lighten", screen: "Screen", colorDodge: "Color dodge", linearDodge: "Plus lighter", overlay: "Overlay", softLight: "Soft light", hardLight: "Hard light", difference: "Difference", exclusion: "Exclusion", hue: "Hue", saturation: "Saturation", color: "Color", luminosity: "Luminosity" };
/** Cách một lớp nằm trên các lớp dưới. Lớp nào cũng có. */
const laid = (start: Tuned): Control[] => [
  { prop: "opacity", label: "Opacity", group: "Layer", type: "range", min: 0, max: 1, step: 0.01, percent: true, default: (start.opacity as number) ?? 1 },
  { prop: "blendMode", label: "Blend", group: "Layer", type: "select", options: Object.keys(BLENDS), labels: Object.values(BLENDS), default: (start.blendMode as string) ?? "normal" },
];

export const layerKinds = Object.fromEntries(Object.entries(data as unknown as Record<string, LayerKind>).map(([id, kind]) => [id, { ...kind, controls: [...laid(kind.start), ...kind.controls] }]));
/** Nhiều hơn nữa thì điện thoại không theo kịp. */
export const MOST = 12;

/** Chồng mới từ một lớp: có màu nền nếu nó không vẽ kín khung, có một ảnh ở dưới nếu nó chỉ biến đổi thứ khác. */
export const mixFrom = (id: string): Mix => ({ layers: [...(layerKinds[id].needs ? [{ id: "image-texture", set: {} }] : []), { id, set: {} }], bg: layerKinds[id].bg ?? "transparent" });

/** Đọc lại chồng lớp từ địa chỉ trang, bỏ qua những gì không có. */
export function readMix(params: URLSearchParams): Mix {
  const layers = (params.get("mix") ?? "")
    .split(".")
    .flatMap((id, i): Layer[] => {
      if (!Object.hasOwn(layerKinds, id)) return [];
      const set = layerKinds[id].controls.flatMap(({ prop }) => {
        const raw = params.get(`${i + 1}.${prop}`);
        return raw === null ? [] : [[prop, raw]];
      });
      return [{ id, set: Object.fromEntries(set), ...(params.has(`${i + 1}.off`) && { off: true }) }];
    })
    .slice(0, MOST);
  return { layers, bg: readColor(params.get("bg") ?? "") ?? "transparent" };
}
/** Vài chữ về cách lớp này nằm trên các lớp dưới, khi nó không nằm bình thường. */
export function laidAs(layer: Layer) {
  const { opacity, blendMode } = layerValues(layer);
  return [blendMode !== "normal" && BLENDS[blendMode as string], opacity !== 1 && `${Math.round((opacity as number) * 100)}%`].filter(Boolean).join(", ");
}
/** Mục này trong địa chỉ có thuộc về chồng lớp không. */
export const inMix = (key: string) => key === "mix" || key === "bg" || /^\d+\./.test(key);

export const layerValues = ({ id, set }: Layer): Values => Object.fromEntries(layerKinds[id].controls.map((c) => [c.prop, parse(c, set[c.prop] ?? null)]));
const tuned = (layer: Layer, write: (control: Control, value: Values[string]) => unknown): Tuned => {
  const values = layerValues(layer);
  const changed = inPlay(layerKinds[layer.id].controls, values).filter((c) => c.type === "picture" || !same(c, values[c.prop]));
  return Object.fromEntries(changed.map((c) => [c.prop, write(c, values[c.prop])]));
};
/** Mọi thông số truyền vào lớp này. */
export const layerProps = (layer: Layer): Tuned => ({ ...layerKinds[layer.id].start, ...tuned(layer, resolve) });

/** Một mảnh code. `tuned`: người dùng đã chỉnh. */
export interface Piece {
  text: string;
  tuned?: boolean;
}

/** Những lớp được vẽ ra: bỏ lớp đang tắt, và bỏ hiệu ứng nằm dưới cùng vì nó chưa có gì để biến đổi. */
export function drawn(stack: Layer[]) {
  const on = stack.filter(({ off }) => !off);
  const first = on.findIndex(({ id }) => !layerKinds[id].needs);
  return first < 0 ? [] : on.slice(first);
}

/** Những file phải mang về cùng: khung chạy, và mã của các lớp mà gói shaders không có. */
export const filesOf = (stack: Layer[]) => ["shader-stage", ...new Set(drawn(stack).flatMap(({ id }) => layerKinds[id].from ?? []).sort())];

const listed = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
export const describeMix = (stack: Layer[]) => listed(drawn(stack).map(({ id }) => layerKinds[id].title));

/** Cả chồng thành một file component, chỉ gồm những lớp được vẽ ra. */
export function mixCode({ layers: stack, bg }: Mix, poster?: string): Piece[] {
  const shown = drawn(stack);
  const files = filesOf(stack);
  const kinds = [...new Map(shown.map(({ id }) => [id, layerKinds[id]])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const names = kinds.filter(({ from }) => !from).map(({ name }) => name);
  const brought = kinds.filter(({ from }) => from).map(({ name, from }) => `import { ${name} } from "@/components/ui/${from}";\n`);
  const pad = shown.length === 1 ? 8 : 10;
  const space = " ".repeat(pad);
  const layers = shown.flatMap((layer, i): Piece[] => {
    const { name, start } = layerKinds[layer.id];
    const own = tuned(layer, written);
    const props = Object.entries({ ...start, ...own });
    const pieces = openTag(name, props.map(([prop, value]) => (at: number) => attribute(prop, value, at)), pad, false);
    return [{ text: `${i ? "\n" : ""}${space}` }, ...pieces.map((text, j) => ({ text, tuned: j % 2 === 0 && j > 0 && j < pieces.length - 1 && props[j / 2 - 1][0] in layer.set }))];
  });
  const warmup = Math.max(0, ...shown.map(({ id }) => layerKinds[id].warmup ?? 0));
  const words = shown.flatMap((layer) => {
    const { says } = layerKinds[layer.id];
    return says ? [String(layerValues(layer)[says])] : [];
  });
  const filled = bg !== "transparent";
  const body = layers.length ? [{ text: shown.length === 1 ? "" : "        <>\n" }, ...layers, { text: shown.length === 1 ? "" : "\n        </>" }] : [{ text: "        null" }];
  return [
    {
      text: `"use client";

// ${files.length > 1 ? "Needs the files it imports from components/ui" : "Runs in Shader Stage"}. Bring ${files.length > 1 ? "them" : "it"} along with: ${command(files)}
${names.length ? `import { ${names.join(", ")} } from "shaders/react";\n\n` : ""}${brought.join("")}import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
${filled ? 'import { cn } from "@/lib/utils";\n' : ""}
${poster ? `/** What is there before the shader is. */\nconst poster = "${poster}";\n\n` : ""}/** ${describeMix(stack) || "Nothing yet"}, mixed in Healing Kit. */
export function ShaderMix({ ${[...(filled ? ["className"] : []), ...(words.length ? ["children"] : []), "...props"].join(", ")} }: Omit<ShaderStageProps, "layers">) {
  return (
    <ShaderStage
${filled ? `      className={cn("bg-[${bg}]", className)}\n` : ""}${poster ? "      poster={poster}\n" : ""}${warmup ? `      warmup={${warmup}}\n` : ""}      {...props}
      layers={
`,
    },
    ...body,
    {
      text: words.length
        ? `
      }
    >
${words.map((text) => `      <span className="sr-only">${/^[^{}<>&\n]*$/.test(text) ? text : `{${JSON.stringify(text)}}`}</span>`).join("\n")}
      {children}
    </ShaderStage>
  );
}
`
        : `
      }
    />
  );
}
`,
    },
    { text: `\n// For React.lazy and next/dynamic, which load the shader engine after the page.\nexport default ShaderMix;\n` },
  ];
}

export const MIX_USAGE = `import { lazy, Suspense } from "react";

// The shader engine is about 300 KB, so it loads after the rest of the page.
const ShaderMix = lazy(() => import("@/components/ui/shader-mix"));

export default function Example() {
  return (
    <Suspense fallback={<div className="h-svh" />}>
      <ShaderMix className="grid h-svh place-items-center">
        <h1 className="text-5xl font-medium text-white">Your words here</h1>
      </ShaderMix>
    </Suspense>
  );
}
`;
