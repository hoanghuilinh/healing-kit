// Shader Mixer: một chồng lớp nằm gọn trong địa chỉ trang, và viết ra được thành code.
import { inPlay, readColor, resolve, same, written, type Control, type Point, type Tuned, type Values } from "./controls";
import { attribute, openTag } from "./jsx.mjs";
import { BLENDS, HERE, layerKinds, layerValues } from "./layer-kinds";
import type { Layer, Mix } from "./mix-link";
import { isMotion } from "./motion";
import { holdersOf, isGroup, kidsOf } from "./nest";
import { command } from "./site";
import { lineOf, maskOf, retie, tidy, tiesOf } from "./ties";
import { TONES } from "./tones";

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
    const set = Object.fromEntries([...layerKinds[names[i]].controls.map(({ prop }) => prop), "mask", "maskType", "loose"].flatMap((prop) => (read(prop) === null ? [] : [[prop, read(prop)!]])));
    const deep = Math.trunc(Number(read("in"))) || 0;
    // Bỏ một lớp không có thật thì các số thứ tự phía sau dồn lại.
    return retie({ id: names[i], set, ...(read("off") !== null && { off: true }), ...(deep > 0 && { deep }) }, (at) => known.indexOf(at));
  });
  const tone = params.get("tone") ?? "";
  return { layers: tidy(layers), bg: readColor(params.get("bg") ?? "") ?? "transparent", ...(Object.hasOwn(TONES, tone) && tone !== "linear" && { tone }), ...(params.has("p3") && { p3: true }) };
}
/** Vài chữ về cách lớp này nằm trên các lớp dưới, khi nó không nằm bình thường. */
export function laidAs(layer: Layer) {
  const { opacity, blendMode, lines } = layerValues(layer);
  return [isGroup(layer) && lines !== "none" && (lines === "row" ? "In a row" : "In a column"), blendMode !== "normal" && BLENDS[blendMode as string], opacity !== 1 && `${Math.round((opacity as number) * 100)}%`].filter(Boolean).join(", ");
}
/** Mục này trong địa chỉ có thuộc về chồng lớp không. */
export const inMix = (key: string) => ["mix", "bg", "tone", "p3"].includes(key) || /^\d+\./.test(key);

const near = (n: number) => Math.round(n * 1000) / 1000;
const percent = (n: number) => `${near(n * 100)}%`;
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
/** Lớp chỉ nằm trong một ô của khung. Gói shaders xoay ô thuận chiều kim đồng hồ, còn xoay lớp thì ngược lại. */
function boxOf({ room, place, wide, high, pin, away, down, across, tall, corners, turn }: Values) {
  const { x, y } = place as Point;
  const spun = { ...(corners !== 0 && { cornerRadius: corners }), ...(turn !== 0 && { rotation: -(turn as number) }) };
  if (room === "fixed") return { boundingBox: { ...(away !== 0 && { x: away }), ...(down !== 0 && { y: down }), width: across, height: tall, origin: pin, ...spun } };
  return { boundingBox: { ...(x !== 0.5 && { x: percent(x - 0.5) }), ...(y !== 0.5 && { y: percent(y - 0.5) }), width: percent(wide as number), height: percent(high as number), origin: "center", ...spun } };
}
/** Nhóm xếp những gì nằm trong nó thành hàng ngang hay hàng dọc. */
const flowOf = ({ lines, apart, level, hang, side, drop }: Values) =>
  lines === "none"
    ? {}
    : { flow: { mode: lines, ...(apart !== 0 && { gap: apart }), ...(level !== "center" && { align: level }), ...(hang !== "center" && { anchor: hang }), ...((side !== 0 || drop !== 0) && { anchorOffset: { x: side, y: drop } }) } };
const laid = (layer: Layer, values: Values): Tuned => ({ ...(values.room === "frame" ? transformOf(values) : boxOf(values)), ...(isGroup(layer) && flowOf(values)) });

/** Một lớp được vẽ ra. `at`: lớp thứ mấy trong chồng. `ties` nối nó với lớp che nó, hoặc với lớp nó che. `reads`: những thông số đi theo lớp khác. */
export interface Shown extends Layer {
  at: number;
  ties: Tuned;
  reads: Tuned;
  /** Đang đứng trong một hàng, nên hàng lo chỗ của nó. */
  lined: boolean;
  /** Những lớp nằm trong nó, từ dưới lên. */
  kids: Shown[];
}
/** Mọi thông số truyền vào lớp này: những gì nó luôn mang theo, rồi những gì đã đổi. */
function propsOf(layer: Shown, write: (control: Control, value: Values[string]) => unknown): Tuned {
  const { start, controls, sits = [] } = layerKinds[layer.id];
  const values = layerValues(layer);
  const changed = inPlay(controls, values).filter((c) => !HERE.includes(c.prop) && c.type !== "layer" && (["picture", "video"].includes(c.type) || !same(c, values[c.prop])));
  const all = Object.entries({ ...start, ...laid(layer, values), ...Object.fromEntries(changed.map((c) => [c.prop, write(c, values[c.prop])])) });
  return { ...layer.ties, ...Object.fromEntries(layer.lined ? all.filter(([prop]) => !sits.includes(prop)) : all), ...layer.ties, ...layer.reads };
}
export const layerProps = (layer: Shown) => propsOf(layer, resolve);
/** Cả cây, kể ra từng lớp một. */
export const flat = (shown: Shown[]): Shown[] => shown.flatMap((layer) => [layer, ...flat(layer.kids)]);

/** Một mảnh code. `tuned`: người dùng đã chỉnh. */
export interface Piece {
  text: string;
  tuned?: boolean;
}

/**
 * Những lớp được vẽ ra, thành cây. Bỏ lớp đang tắt, bỏ nhóm và hiệu ứng không có gì để vẽ, và bỏ hiệu ứng nằm dưới cùng vì ở dưới nó chưa có gì để biến đổi.
 * Lớp đang tắt mà lớp khác cần đọc thì vẫn có mặt, chỉ là không hiện.
 */
export function drawn(stack: Layer[]): Shown[] {
  const kind = (i: number) => layerKinds[stack[i].id];
  /** Hiệu ứng không chứa lớp nào: nó tác động lên mọi thứ ở dưới. */
  const washes = (i: number) => Boolean(kind(i).needs) && !kidsOf(stack, i).length;
  const draws = (i: number): boolean => {
    const kids = kidsOf(stack, i);
    if (!kids.length) return !kind(i).needs && kind(i).holds !== "only";
    return kind(i).holds === "also" || seen(kids).length > 0;
  };
  const seen = (row: number[]) => {
    const on = row.filter((i) => !stack[i].off && (washes(i) || draws(i)));
    const first = on.findIndex((i) => !washes(i));
    return first < 0 ? [] : on.slice(first);
  };
  const outside = kidsOf(stack, stack.length);
  // Đang duyệt mà thêm vào thì vẫn được duyệt tới, nên lớp mà lớp nguồn cần cũng có mặt.
  const here = new Set(seen(outside));
  /** Những lớp chỉ có mặt vì đang chứa một lớp nguồn. */
  const around = new Set<number>();
  const names = new Map<number, string>();
  for (const i of here) {
    for (const kid of seen(kidsOf(stack, i))) here.add(kid);
    for (const { at } of tiesOf(stack[i])) {
      here.add(at);
      names.set(at, "");
      for (const holder of holdersOf(stack, at)) around.add(holder);
    }
  }
  const taken: Record<string, number> = {};
  for (const i of [...names.keys()].sort((a, b) => a - b)) {
    const name = stack[i].id.replace(/-(.)/g, (_, letter: string) => letter.toUpperCase());
    taken[name] = (taken[name] ?? 0) + 1;
    names.set(i, taken[name] > 1 ? `${name}${taken[name]}` : name);
  }
  const grown = (row: number[]): Shown[] => {
    const shown = new Set(seen(row));
    return row
      .filter((i) => here.has(i) || around.has(i))
      .map((i) => {
        const { set } = stack[i];
        const values = layerValues(stack[i]);
        const by = names.get(maskOf(stack[i]));
        // Hiệu ứng ở kiểu "normal" thay hết những gì nằm dưới nó. Có mask thì phải trộn, nếu không phần ngoài mask sẽ trống.
        const mixed = by && washes(i) && values.blendMode === "normal";
        const lined = lineOf(stack, i) >= 0;
        const reads = tiesOf(stack[i]).flatMap(({ prop, at }) => (prop === "mask" ? [] : [[prop, isMotion(values[prop]) ? { ...values[prop], source: names.get(at) } : names.get(at)]]));
        return {
          ...stack[i],
          at: i,
          ties: {
            ...(names.has(i) && { id: names.get(i) }),
            ...(!shown.has(i) && { visible: false }),
            ...(by && { maskSource: by, ...(set.maskType && { maskType: set.maskType }) }),
            ...(mixed && { blendMode: "normal-oklab" }),
            ...(lined && set.loose === "true" && { absolute: true }),
          },
          lined: lined && set.loose !== "true",
          reads: Object.fromEntries(reads),
          kids: grown(kidsOf(stack, i)),
        };
      });
  };
  return grown(outside);
}
/** Những file phải mang về cùng: khung chạy, và mã của các lớp mà gói shaders không có. */
export const filesOf = (stack: Layer[]) => ["shader-stage", ...new Set(flat(drawn(stack)).flatMap(({ id }) => layerKinds[id].from ?? []).sort())];

const listed = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
/** Kể tên từ dưới lên, như thứ tự trong code khi các lớp nằm cạnh nhau. Nhóm thì không vẽ gì nên không kể. */
export const describeMix = (stack: Layer[]) =>
  listed(
    flat(drawn(stack))
      .filter((layer) => !isGroup(layer))
      .sort((a, b) => a.at - b.at)
      .map(({ id }) => layerKinds[id].title),
  );

/** Cả chồng thành một file component, chỉ gồm những lớp được vẽ ra. */
/** Tên người ta gõ thành tên component và tên file. Trùng với thứ mà đoạn code mang vào thì thêm chữ Mix, để không có hai thứ cùng tên. */
export function nameMix(typed = "") {
  const words = typed.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").match(/[a-z0-9]+/gi) ?? ["shader", "mix"];
  const plain = words.map((word) => word[0].toUpperCase() + word.slice(1)).join("").replace(/^(?=\d)/, "Mix");
  const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Z])([A-Z][a-z])/g, "$1-$2").toLowerCase();
  const taken = ["ShaderStage", "ShaderStageProps", "Suspense", "Example"].includes(plain) || Object.entries(layerKinds).some(([id, kind]) => kind.name === plain || id === kebab(plain));
  const name = taken ? `${plain}Mix` : plain;
  return { name, file: kebab(name) };
}

export function mixCode({ layers: stack, bg, tone, p3 }: Mix, poster?: string, { name } = nameMix()): Piece[] {
  const shown = drawn(stack);
  const every = flat(shown);
  const files = filesOf(stack);
  const kinds = [...new Map(every.map(({ id }) => [id, layerKinds[id]])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const names = kinds.filter(({ from }) => !from).map(({ name }) => name);
  const brought = kinds.filter(({ from }) => from).map(({ name, from }) => `import { ${name} } from "@/components/ui/${from}";\n`);
  const print = (layer: Shown, pad: number): Piece[] => {
    const { name } = layerKinds[layer.id];
    const { ties, set, kids } = layer;
    const props = Object.entries(propsOf(layer, written));
    const pieces = openTag(name, props.map(([prop, value]) => (at: number) => attribute(prop, value, at)), pad, kids.length > 0);
    const mine = (prop: string) => prop in ties || prop in set || ["transform", "boundingBox", "flow"].includes(prop);
    const space = " ".repeat(pad);
    return [
      { text: space },
      ...pieces.map((text, j) => ({ text, tuned: j % 2 === 0 && j > 0 && j < pieces.length - 1 && mine(props[j / 2 - 1][0]) })),
      ...(kids.length ? [...kids.flatMap((kid) => [{ text: "\n" }, ...print(kid, pad + 2)]), { text: `\n${space}</${name}>` }] : []),
    ];
  };
  const single = shown.length === 1;
  const layers = shown.flatMap((layer, i) => [...(i ? [{ text: "\n" }] : []), ...print(layer, single ? 8 : 10)]);
  const warmup = Math.max(0, ...every.map(({ id }) => layerKinds[id].warmup ?? 0));
  const words = every.flatMap((layer) => {
    const { says } = layerKinds[layer.id];
    return says ? [String(layerValues(layer)[says])] : [];
  });
  const filled = bg !== "transparent";
  const body = layers.length ? [{ text: single ? "" : "        <>\n" }, ...layers, { text: single ? "" : "\n        </>" }] : [{ text: "        null" }];
  return [
    {
      text: `"use client";

// ${files.length > 1 ? "Needs the files it imports from components/ui" : "Runs in Shader Stage"}. Bring ${files.length > 1 ? "them" : "it"} along with: ${command(files)}
${names.length ? `import { ${names.join(", ")} } from "shaders/react";\n\n` : ""}${brought.join("")}import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
${filled ? 'import { cn } from "@/lib/utils";\n' : ""}
${poster ? `/** What is there before the shader is. */\nconst poster = "${poster}";\n\n` : ""}/** ${describeMix(stack) || "Nothing yet"}, mixed in Healing Kit. */
export function ${name}({ ${[...(filled ? ["className"] : []), ...(words.length ? ["children"] : []), "...props"].join(", ")} }: Omit<ShaderStageProps, "layers">) {
  return (
    <ShaderStage
${filled ? `      className={cn("bg-[${bg}]", className)}\n` : ""}${poster ? "      poster={poster}\n" : ""}${warmup ? `      warmup={${warmup}}\n` : ""}${tone ? `      toneMapping="${tone}"\n` : ""}${p3 ? '      colorSpace="p3-linear"\n' : ""}      {...props}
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
    { text: `\n// For React.lazy and next/dynamic, which load the shader engine after the page.\nexport default ${name};\n` },
  ];
}

export const mixUsage = ({ name, file } = nameMix()) => `import { lazy, Suspense } from "react";

// The shader engine is about 300 KB, so it loads after the rest of the page.
const ${name} = lazy(() => import("@/components/ui/${file}"));

export default function Example() {
  return (
    <Suspense fallback={<div className="h-svh" />}>
      <${name} className="grid h-svh place-items-center">
        <h1 className="text-5xl font-medium text-white">Your words here</h1>
      </${name}>
    </Suspense>
  );
}
`;
