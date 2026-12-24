import { readFileSync } from "node:fs";
import path from "node:path";

import { expect, test } from "@playwright/test";
import ts from "typescript";

import { parse, resolve, same, tuneSource, tuneUsage, written, type Control, type Spots, type Tag } from "../lib/controls";
import { BLENDS, layerKinds, PINS } from "../lib/layer-kinds";
import { mixCode, readMix } from "../lib/mix";
import { CHANNELS, EASINGS } from "../lib/motion";
import { shapesFor } from "../lib/shapes";
import { TONES } from "../lib/tones";

// Không cần trình duyệt: mọi đoạn code mà website cho chép, sau khi vặn hết các núm, phải đúng kiểu.
// Sai một kiểu là dự án Next.js của người dùng không build được, mà trên trang thì hình vẫn chạy như thường.

const ROOT = process.cwd();
const read = <T>(name: string) => JSON.parse(readFileSync(`lib/generated/${name}.json`, "utf8")) as Record<string, T>;

/** Vặn núm này khỏi chỗ cũ, viết như trên địa chỉ trang. `turn` là lượt thứ mấy: mỗi lượt vặn một kiểu, và một hình khác. */
type Way = "still" | "swing" | "lean" | "map";
function away(control: Control, way: Way, turn: number): string {
  const other = <T>(list: T[]) => String(list.filter((one) => String(one) !== String(control.default))[0]);
  switch (control.type) {
    case "range": {
      const [low, high] = control.px ? ["40px", "120px"] : [control.min, control.max];
      if (way === "map" && control.maps) return `by 1 alphaInverted ${low} ${high} 0.1 0.9 0.4`;
      if (way !== "still" && !control.still && !control.preview) return `${way === "lean" ? "lean y" : "swing"} ${low} ${high}`;
      return control.px ? "57px" : String(control.default === control.max ? control.min : control.max);
    }
    case "switch":
      return String(!control.default);
    case "select":
      return other(control.options);
    case "palette":
      return other(Object.keys(control.options));
    case "color":
      return "1f5f6b";
    case "point":
      return way !== "still" ? "follow" : control.px ? "24px 40px" : "0.2 0.7";
    case "stops":
      return "ff0000_0 00ff00_0.5 0000ff_1";
    case "lights":
      return "0.2~0.2_ff8a3c_4 follow_3cc8ff_3";
    case "shape":
    case "form": {
      const types = shapesFor(control).map(([type]) => type).filter((type) => type !== control.default.type);
      return types[turn % types.length];
    }
    case "picture":
    case "video":
      return "own";
    case "layer":
      return "1";
    default:
      return "Hello";
  }
}
const turned = (controls: Control[], way: Way, turn: number) => controls.map((control) => ({ control, value: parse(control, away(control, way, turn)) })).filter(({ control, value }) => !control.preview && !same(control, value));

test("mọi đoạn code cho chép đều đúng kiểu, dù vặn núm nào", () => {
  test.setTimeout(120_000);
  const files = new Map<string, string>();
  const put = (name: string, text: string) => files.set(path.join(ROOT, "__copied", `${name}.tsx`), text);

  const parts = read<{ controls: Control[]; spots: Spots; code: string; usage: string; usageSpots: Spots }>("details");
  for (const [id, { controls, spots, code, usage, usageSpots }] of Object.entries(parts)) {
    const props = Object.fromEntries(turned(controls, "still", 0).map(({ control, value }) => [control.prop, resolve(control, value)]));
    put(id, tuneSource(code, spots, props));
    put(`${id}-usage`, tuneUsage(usage, usageSpots, props));
  }
  const shaders = read<{ controls: Control[]; spots: Spots; tag: Tag; code: string; usage: string; usageTag: Tag }>("shader-details");
  for (const [turn, [id, { controls, spots, tag, code, usage, usageTag }]] of Object.entries(shaders).entries())
    for (const way of ["still", "swing", "lean"] as const) {
      const props = Object.fromEntries(turned(controls, way, turn).map(({ control, value }) => [control.prop, written(control, value)]));
      put(`${id}-shader-${way}`, tuneSource(code, spots, props, tag));
      put(`${id}-shader-${way}-usage`, tuneSource(usage, {}, props, usageTag));
    }
  // Shader Mixer: lớp nào cũng thử nằm trong một nhóm, ở giữa chồng, để có lớp khác mà đi theo.
  for (const [turn, [id, { controls }]] of Object.entries(layerKinds).entries())
    for (const way of ["still", "swing", "map"] as const) {
      const set = turned(controls, way, turn).filter(({ control }) => !["mask", "holds"].includes(control.prop));
      const params = new URLSearchParams({ mix: `radial-gradient.image-texture.${id}.group`, tone: "aces", p3: "1", "3.in": "1", "3.mask": "1", "4.lines": "row", "4.apart": "24" });
      for (const { control } of set) params.set(`3.${control.prop}`, away(control, way, turn));
      put(`mix-${id}-${way}`, mixCode(readMix(params)).map(({ text }) => text).join(""));
    }
  expect(files.size).toBeGreaterThan(2000);

  const { config } = ts.readConfigFile("tsconfig.json", ts.sys.readFile);
  const { options } = ts.parseJsonConfigFileContent({ ...config, include: [], files: ["next-env.d.ts"] }, ts.sys, ROOT);
  // Trong dự án của người dùng, mọi thứ cài về đều nằm chung ở components/ui.
  const kit = Object.fromEntries(Object.keys(parts).map((id) => [`@/components/ui/${id}`, [`./registry/kit/${id}/${id}.tsx`]]));
  Object.assign(options, { incremental: false, plugins: [], paths: { ...kit, "@/components/ui/*": ["./registry/shaders/*.tsx"], "@/*": ["./*"] } });
  const host = ts.createCompilerHost(options);
  const { fileExists, readFile, getSourceFile } = host;
  host.fileExists = (name) => files.has(name) || fileExists(name);
  host.readFile = (name) => files.get(name) ?? readFile(name);
  host.getSourceFile = (name, ...rest) => (files.has(name) ? ts.createSourceFile(name, files.get(name)!, ts.ScriptTarget.Latest, true) : getSourceFile(name, ...rest));
  const program = ts.createProgram({ rootNames: [...files.keys(), path.join(ROOT, "next-env.d.ts")], options, host });
  const wrong = [...files.keys()].flatMap((name) => {
    const file = program.getSourceFile(name)!;
    return [...program.getSyntacticDiagnostics(file), ...program.getSemanticDiagnostics(file)].map(({ start = 0, messageText }) => {
      const { line } = file.getLineAndCharacterOfPosition(start);
      return `${path.basename(name)}:${line + 1} ${ts.flattenDiagnosticMessageText(messageText, " ").slice(0, 200)}\n    ${file.text.split("\n")[line].trim().slice(0, 160)}`;
    });
  });
  expect(wrong.slice(0, 20), `${wrong.length} lỗi`).toEqual([]);
});

test("Mixer có đủ mọi lựa chọn chung mà gói shaders khai; nâng gói lên bản có thêm thì bài này báo", () => {
  const types = readFileSync("node_modules/shaders/dist/core/types.d.ts", "utf8").split("\n");
  const inEngine = (start: string) => [...(types.find((line) => line.trim().startsWith(start)) ?? "").matchAll(/'([^']+)'/g)].map(([, word]) => word).sort();
  const inMixer = (prop: string) => layerKinds.group.controls.flatMap((c) => (c.prop === prop && c.type === "select" ? c.options : []));
  const lists: Record<string, unknown[]> = {
    "export type BlendMode": Object.keys(BLENDS),
    "export type ToneMappingMode": Object.keys(TONES),
    "export type MapChannel": Object.keys(CHANNELS),
    "export type BoundingBoxOrigin": Object.keys(PINS),
    "easing?:": Object.keys(EASINGS),
    "edges:": inMixer("beyond"),
    "mode: 'none'": inMixer("lines"),
    "align?:": inMixer("level"),
  };
  for (const [start, ours] of Object.entries(lists)) {
    expect(inEngine(start).length, `Không thấy "${start}" trong gói`).toBeGreaterThan(2);
    expect([...ours].sort(), start).toEqual(inEngine(start));
  }
});
