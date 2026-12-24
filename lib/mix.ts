// Shader Mixer: một chồng lớp nằm gọn trong địa chỉ trang, và viết ra được thành code.
import { inPlay, parse, readColor, resolve, same, written, type Control, type Point, type Tuned, type Values } from "./controls";
import { attribute, openTag } from "./jsx.mjs";
import { BLENDS, HERE, layerKinds } from "./layer-kinds";
import { maskOf, tidy } from "./masks";
import type { Layer, Mix } from "./mix-link";
import { command } from "./site";

/** Nhiều hơn nữa thì điện thoại không theo kịp. */
export const MOST = 12;

/** Chồng mới từ một lớp: có màu nền nếu nó không vẽ kín khung, có một ảnh ở dưới nếu nó chỉ biến đổi thứ khác. */
export const mixFrom = (id: string): Mix => ({ layers: [...(layerKinds[id].needs ? [{ id: "image-texture", set: {} }] : []), { id, set: {} }], bg: layerKinds[id].bg ?? "transparent" });

/** Đọc lại chồng lớp từ địa chỉ trang, bỏ qua những gì không có. */
export function readMix(params: URLSearchParams): Mix {
  const names = (params.get("mix") ?? "").split(".");
  const known = [...names.keys()].filter((i) => Object.hasOwn(layerKinds, names[i])).slice(0, MOST);
  const layers = known.map((i): Layer => {
    const read = (prop: string) => params.get(`${i + 1}.${prop}`);
    const set = [...layerKinds[names[i]].controls.map(({ prop }) => prop), "mask", "maskType"].flatMap((prop) => (read(prop) === null ? [] : [[prop, read(prop)!]]));
    const mask = Number(read("mask"));
    return { id: names[i], set: { ...Object.fromEntries(set), ...(mask && { mask: String(known.indexOf(mask - 1) + 1) }) }, ...(read("off") !== null && { off: true }) };
  });
  return { layers: tidy(layers), bg: readColor(params.get("bg") ?? "") ?? "transparent" };
}
/** Vài chữ về cách lớp này nằm trên các lớp dưới, khi nó không nằm bình thường. */
export function laidAs(layer: Layer) {
  const { opacity, blendMode } = layerValues(layer);
  return [blendMode !== "normal" && BLENDS[blendMode as string], opacity !== 1 && `${Math.round((opacity as number) * 100)}%`].filter(Boolean).join(", ");
}
/** Mục này trong địa chỉ có thuộc về chồng lớp không. */
export const inMix = (key: string) => key === "mix" || key === "bg" || /^\d+\./.test(key);

export const layerValues = ({ id, set }: Layer): Values => ({ ...Object.fromEntries(layerKinds[id].controls.map((c) => [c.prop, parse(c, set[c.prop] ?? null)])), mask: set.mask ?? "none", maskType: set.maskType ?? "alpha" });

const near = (n: number) => Math.round(n * 1000) / 1000;
/** Chỗ, cỡ và góc của lớp, viết theo cách của gói shaders. Neo đặt ngay tâm lớp thì nó phóng và xoay quanh chính nó. */
function transformOf({ place, grow, turn, beyond }: Values) {
  const { x, y } = place as Point;
  const turned = grow !== 1 || turn !== 0;
  if (!turned && x === 0.5 && y === 0.5) return {};
  return {
    transform: {
      ...(x !== 0.5 && { offsetX: near(x - 0.5) }),
      ...(y !== 0.5 && { offsetY: near(y - 0.5) }),
      ...(grow !== 1 && { scale: grow }),
      ...(turn !== 0 && { rotation: turn }),
      ...(turned && x !== 0.5 && { anchorX: x }),
      ...(turned && y !== 0.5 && { anchorY: y }),
      ...(beyond !== "transparent" && { edges: beyond }),
    },
  };
}
const tuned = (layer: Layer, write: (control: Control, value: Values[string]) => unknown): Tuned => {
  const values = layerValues(layer);
  const changed = inPlay(layerKinds[layer.id].controls, values).filter((c) => !HERE.includes(c.prop) && (c.type === "picture" || !same(c, values[c.prop])));
  return { ...transformOf(values), ...Object.fromEntries(changed.map((c) => [c.prop, write(c, values[c.prop])])) };
};

/** Một lớp được vẽ ra. `at`: lớp thứ mấy trong chồng. `ties` nối nó với lớp che nó, hoặc với lớp nó che. */
export interface Shown extends Layer {
  at: number;
  ties: Tuned;
}
/** Mọi thông số truyền vào lớp này. */
export const layerProps = (layer: Shown): Tuned => ({ ...layerKinds[layer.id].start, ...tuned(layer, resolve), ...layer.ties });

/** Một mảnh code. `tuned`: người dùng đã chỉnh. */
export interface Piece {
  text: string;
  tuned?: boolean;
}

/** Những lớp được vẽ ra: bỏ lớp đang tắt, và bỏ hiệu ứng nằm dưới cùng vì nó chưa có gì để biến đổi. Lớp đang tắt mà che cho lớp khác thì vẫn có mặt. */
export function drawn(stack: Layer[]): Shown[] {
  const on = [...stack.keys()].filter((i) => !stack[i].off);
  const first = on.findIndex((i) => !layerKinds[stack[i].id].needs);
  if (first < 0) return [];
  const here = new Set(on.slice(first));
  const names = new Map<number, string>();
  // Đang duyệt mà thêm vào thì vẫn được duyệt tới, nên mask của mask cũng có mặt.
  for (const i of here) {
    const by = maskOf(stack[i]);
    if (by < 0) continue;
    here.add(by);
    names.set(by, "");
  }
  const taken: Record<string, number> = {};
  for (const i of [...names.keys()].sort((a, b) => a - b)) {
    const name = stack[i].id.replace(/-(.)/g, (_, letter: string) => letter.toUpperCase());
    taken[name] = (taken[name] ?? 0) + 1;
    names.set(i, taken[name] > 1 ? `${name}${taken[name]}` : name);
  }
  return [...here]
    .sort((a, b) => a - b)
    .map((i) => {
      const { id, set, off } = stack[i];
      const by = names.get(maskOf(stack[i]));
      // Hiệu ứng ở kiểu "normal" thay hết những gì nằm dưới nó. Có mask thì phải trộn, nếu không phần ngoài mask sẽ trống.
      const mixed = by && layerKinds[id].needs && layerValues(stack[i]).blendMode === "normal";
      return { ...stack[i], at: i, ties: { ...(names.has(i) && { id: names.get(i), ...(off && { visible: false }) }), ...(by && { maskSource: by, ...(set.maskType && { maskType: set.maskType }) }), ...(mixed && { blendMode: "normal-oklab" }) } };
    });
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
    const { ties, set } = layer;
    const props = Object.entries({ ...ties, ...start, ...tuned(layer, written), ...ties });
    const pieces = openTag(name, props.map(([prop, value]) => (at: number) => attribute(prop, value, at)), pad, false);
    const mine = (prop: string) => prop in ties || prop === "transform" || prop in set;
    return [{ text: `${i ? "\n" : ""}${space}` }, ...pieces.map((text, j) => ({ text, tuned: j % 2 === 0 && j > 0 && j < pieces.length - 1 && mine(props[j / 2 - 1][0]) }))];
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
