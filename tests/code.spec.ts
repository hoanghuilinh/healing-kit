import { readFileSync } from "node:fs";
import path from "node:path";

import { expect, test } from "@playwright/test";
import ts from "typescript";

import { parse, resolve, same, tuneSource, tuneUsage, written, type Control, type Spots, type Tag } from "../lib/controls";
import { BLENDS, layerKinds } from "../lib/layer-kinds";
import type { Live } from "../lib/live";
import { readTrouble } from "../lib/live-trouble";
import { mixCode, readMix } from "../lib/mix";
import { CHANNELS, EASINGS } from "../lib/motion";
import { PINS } from "../lib/pixels";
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

/** Gõ thế này vào đoạn `shape` của Pill, trình biên dịch chỉ vào dòng thứ mấy và nói gì (câu chép từ Chrome), trang nói lại ra sao, và sửa thành gì. Có nhiều cách sửa thì chỉ nói, không sửa giúp. */
const slips: [typed: string, line: number, fault: string, told: string, mended?: string][] = [
  ["let d = sdRoundBx(p);\nreturn d;", 0, "unresolved call target 'sdRoundBx'", "There is no function called sdRoundBx. Did you mean sdRoundBox?", "let d = sdRoundBox(p);\nreturn d;"],
  ["let dist = width; // dits\nreturn dits;", 1, "unresolved value 'dits'", "There is nothing called dits here. Did you mean dist?", "let dist = width; // dits\nreturn dist;"],
  ["return cos(widht) + widht; // widht", 0, "unresolved value 'widht'", "There is nothing called widht here. Did you mean width?", "return cos(width) + width; // widht"],
  ["return somethingElse;", 0, "unresolved value 'somethingElse'", "There is nothing called somethingElse here."],
  ["let d = width // the bar\nreturn d;", 1, "expected ';' for variable declaration", "This line needs a ; at the end.", "let d = width; // the bar\nreturn d;"],
  ["let d = width;\nreturn d", 1, "expected ';' for return statement", "This line needs a ; at the end.", "let d = width;\nreturn d;"],
  ["d = width;\nreturn d;", 0, "unresolved value 'd'", "There is no d yet. Write let in front of it to make one.", "let d = width;\nreturn d;"],
  ["d = width;\nd += 0.1;\nreturn d;", 0, "unresolved value 'd'", "There is no d yet. Write var in front of it to make one.", "var d = width;\nd += 0.1;\nreturn d;"],
  ["let d = width;\nlet e = d;\nd = 0.1;\nreturn d;", 2, "cannot assign to 'let d'", "d was made with let, so it cannot change. Make it with var.", "var d = width;\nlet e = d;\nd = 0.1;\nreturn d;"],
  ["float r = 0.05;\nreturn r;", 0, "expected '=' for assignment", "A line does not start with float here. Write let r.", "let r = 0.05;\nreturn r;"],
  ["float r = 1;\nreturn r;", 0, "expected '=' for assignment", "A line does not start with float here. Write let r.", "let r: f32 = 1;\nreturn r;"],
  ["float r;\nr = 0.1;\nreturn r;", 0, "expected '=' for assignment", "A line does not start with float here. Write var r.", "var r: f32;\nr = 0.1;\nreturn r;"],
  ["vec2 q; q = p;\nreturn q.x;", 0, "expected '=' for assignment", "A line does not start with vec2 here. Write var q.", "var q: vec2f; q = p;\nreturn q.x;"],
  ["const vec2f q = p;\nreturn q.x;", 0, "expected '=' for 'const' declaration", "A line does not start with vec2f here. Write let q.", "let q = p;\nreturn q.x;"],
  ["var d = 0.0;\nfor (int i = 0; i < 3; i++) { d += 0.1; }\nreturn d;", 1, "expected '=' for assignment", "A loop does not start with int here. Write var i.", "var d = 0.0;\nfor (var i = 0; i < 3; i++) { d += 0.1; }\nreturn d;"],
  ["return lerp(width, 0.2, 0.1);", 0, "unresolved call target 'lerp'", "There is no lerp here. Write mix(a, b, t).", "return mix(width, 0.2, 0.1);"],
  ["return mod(p.x + 0.3, 0.6) - 0.3;", 0, "unresolved call target 'mod'", "There is no mod here. Write a - b * floor(a / b).", "return ((p.x + 0.3) - 0.6 * floor((p.x + 0.3) / 0.6)) - 0.3;"],
  ["return fmod(width, 0.2);", 0, "unresolved call target 'fmod'", "There is no fmod here. Write a % b.", "return (width % 0.2);"],
  ["return sin(p.x * PI) / PI;", 0, "unresolved value 'PI'", "PI is called something else here. Write 3.14159.", "return sin(p.x * 3.14159) / 3.14159;"],
  ["return length(iMouse);", 0, "unresolved value 'iMouse'", "iMouse is called something else here. Write pointer * viewport.", "return length((pointer * viewport));"],
  ["return atan(p.y, p.x);", 0, "no matching call to 'atan(f32, f32)'\n\n2 candidate functions:\n \u2022 'atan(T  \u2713 ) -> T' where:", "atan takes 1 value here. Write atan2 for two.", "return atan2(p.y, p.x);"],
  ["let n = 3;\nreturn width * n;", 1, "no matching overload for 'operator * (f32, i32)'", "f32 * i32 does not work. Whole numbers do not mix with f32. Write 3.0 for 3, or put f32( ) around the i32."],
  ["return sdRoundBox(p, vec3f(1.0), height);", 0, "type mismatch for argument 2 in call to 'sdRoundBox', expected 'vec2<f32>', got 'vec3<f32>'", "Value 2 of sdRoundBox has to be vec2f, and this one is vec3f."],
  ["if (width) { return 0.0; }\nreturn 1.0;", 0, "if statement condition must be bool, got f32", "This has to be a yes or a no, such as x > 0.5, and it is f32."],
  // Mấy lỗi này đọc code là thấy, trình biên dịch thì chỉ sang chỗ khác.
  ["return p.x > 0.0 ? width : width + 0.05;", 0, "invalid character found", "There is no ? : here. Write select(no, yes, test).", "return select(width + 0.05, width, p.x > 0.0);"],
  ["return min(width, (p.x > 0.0 ? 0.2 : 0.1)); // half", 0, "invalid character found", "There is no ? : here. Write select(no, yes, test).", "return min(width, (select(0.1, 0.2, p.x > 0.0))); // half"],
  ["let d = min(width, height;\nreturn d;", 0, "expected ',' for function call", "This ( is never closed.", "let d = min(width, height);\nreturn d;"],
  ["let d = min(width, height));\nreturn d;", 0, "expected ';' for variable declaration", "This ) closes nothing.", "let d = min(width, height);\nreturn d;"],
  ["let d = width; /* the bar\nreturn d;", 0, "expected '}'", "This comment is never closed. It needs a */.", "let d = width; /* the bar */\nreturn d;"],
];
test("sửa code: câu của trình biên dịch được nói lại cho dễ hiểu, và chỉ sửa giúp khi có đúng một cách sửa", () => {
  const { live, code } = read<{ live: Live; code: string }>("shader-details").pill;
  for (const [typed, line, fault, told, mended] of slips) {
    const rows = typed.split("\n");
    const { text, tip = "", mend, part } = readTrouble([`[shaders] It_1:\nerror: ${fault}\n${rows[line]}\n ^`], live, code, { shape: typed });
    expect.soft({ part, said: `${text} ${tip}`.trim(), code: mend && rows.with(mend.line, mend.row).join("\n") }, typed).toEqual({ part: "shape", said: told, code: mended });
  }
});
