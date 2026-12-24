// Dựng file component cho từng shader trong gói `shaders` (MIT, Shader Effects Inc.).
// Tên, thông số, khoảng giá trị lấy thẳng từ gói đang cài. Bố cục, màu và lời giới thiệu nằm ở data/shaders.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { shaderRegistry } from "shaders/registry";

import { attribute, literal, openTag } from "../lib/jsx.mjs";
import { online, plainFile, starterFile } from "./shader-files.mjs";
import { liveFile, readParts, readTries } from "./starter-live.mjs";
import "./ts.mjs";

const { encode, parse } = await import("../lib/controls.ts");
const { writeMix } = await import("../lib/mix-link.ts");

const ROOT = path.join(import.meta.dirname, "..");
const DATA = path.join(ROOT, "data/shaders");
const STARTERS = path.join(DATA, "starters");
/** Thông số lớp nào cũng có. */
const COMMON = ["id", "visible", "opacity", "blendMode", "maskSource", "maskType", "transform", "boundingBox", "absolute", "flow", "renderOrder"];
/** Những prop thuộc về khung, không thuộc về shader. */
const FRAME = ["ref", "className", "children", "paused"];
/** Bản sao của thông số khác, gói gốc tự điền. */
const ECHO = ["shapeSdfUrl", "shapeType", "shape3dType"];
/** Kiểu thông số chỉ sửa được trong code: tên của lớp khác, danh sách đèn. */
const CODE_ONLY = ["layer", "list"];
/** Không làm lớp được trong Shader Mixer: cái cần HTML thật, cái phải xin camera, cái đọc một lớp khác theo tên, cái chỉ để gom nhóm. */
const NO_LAYER = ["HTMLInCanvas", "WebcamTexture", "VideoTexture", "DisplacementMap", "Group"];
/** Những lớp vẽ kín khung, đo bằng cách chụp trên hai màu nền. Chúng không có chỗ nào trong suốt, nên khi làm mask thì tính theo sáng tối. */
const FULL = "block-noise brick-pattern checkerboard chevron color-wheel conic-gradient curl-noise diamond-gradient erosion-noise fireflies flowing-gradient fractal-noise gabor-noise galaxy-drift hex-grid image-texture ink-fall isometric-cubes linear-gradient marble mesh-gradient multi-point-gradient perlin-noise plasma radial-gradient ripples satin scratches simplex-noise solid-color spiral stripes studio-background sun-burst swirl triangular-grid truchet voronoi wavelet-noise worley-noise".split(" ");
/** Màu lộ ra sau kiểu chuyển cảnh trong Shader Mixer: ở đó chỉ có một ảnh, ảnh thứ hai chưa có chỗ nằm. */
const BEHIND = "#17130f";
/** Thông số chung mà một lớp được mang theo từ bố cục mẫu. */
const LAID = ["opacity", "blendMode"];
export const GROUPS = { Textures: "textures", Shapes: "shapes", "Shape Effects": "materials", Blurs: "blurs", Distortions: "distortions", Adjustments: "color", Stylize: "stylize", Interactive: "pointer", Transitions: "transitions", Utilities: "utilities", Starters: "starters" };
const TITLES = { CRTScreen: "CRT Screen", VHS: "VHS", HTMLInCanvas: "HTML in Canvas", Form3D: "Form 3D", Surface3D: "Surface 3D" };

/** Thông số mà `defineShader` tự thêm: ô chữ mang theo cách dàn chữ, ô hình mang theo màu và vị trí, đồng hồ mang theo tốc độ. */
const GIVEN = {
  speed: "How fast time runs. 0 stops it",
  fontFamily: "A family from Google Fonts",
  fontWeight: "How heavy the letters are",
  italic: "Leans the letters",
  fontSize: "Height of the letters, as a part of the height of the frame",
  letterSpacing: "Room between the letters, in em",
  lineHeight: "Room between the lines, as a multiple of the size",
  width: "Where long lines wrap, as a part of the width of the frame. 0 never wraps them",
  shape: "A flat shape, a solid one, or your own SVG",
  origin: "Which point of it sits on the center position",
  center: "Where it is. 0 is left and top, 1 is right and bottom",
  scale: "Makes it larger or smaller",
  rotation: "Turns it, in degrees",
  color: "Color of the inside",
  softness: "How soft the edge is",
  strokeThickness: "How thick the outline is. 0 is no outline",
  strokeColor: "Color of the outline",
  strokePosition: "Whether the outline is outside, on or inside the edge",
  colorSpace: "How the fill and the outline blend",
};

/** Shader trong gói có sẵn đúng những thông số đó, để mượn kiểu. */
const LENDERS = ["Text", "Plastic", "RoundedRect"];
const library = new Map(shaderRegistry.map((s) => [s.name, s.definition]));

const words = (name) => TITLES[name] ?? name.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
const kebab = (name) => words(name).toLowerCase().replaceAll(" ", "-");
/** Chữ của gói gốc có gạch ngang dài, trang này không dùng. */
const plain = (text = "") => text.replace(/\s*\u2014\s*/g, ", ").replace(/\u2013/g, " to ").replace(/\s+/g, " ").trim();
/** Thông số hình khối trong gói gốc được lưu bằng chuỗi JSON, trong code thì viết thẳng object. */
const plainValue = (value) => {
  if (typeof value === "string" && /^[[{]/.test(value))
    try {
      return JSON.parse(value);
    } catch {}
  return value;
};
/** "Edge Softness" của gói gốc thành "Edge softness" như mọi chữ khác trên trang. "Color A", "UV" giữ nguyên. */
const sentence = (text) => text.replace(/-/g, (dash, at) => (/^[a-z]+(-[a-z]+)+$/.test(text) && at ? " " : dash)).replace(/(?<=[ (/-])(?!Steinberg)[A-Z][a-z]+/g, (word) => word.toLowerCase()).replace(/^[a-z]/, (c) => c.toUpperCase());
/** Những số không cho chuyển động: gói gốc chỉ đọc lúc dựng chương trình, hoặc cộng dồn vào đồng hồ. Số ngẫu nhiên ban đầu (seed) thì chạy là cả hình nhấp nháy. */
const stuck = ({ name, props, animatedTime, extraAnimatedTimes }) => [...Object.keys(props).filter((prop) => props[prop].compileTime), animatedTime?.speed, ...Object.values(extraAnimatedTimes ?? {}), "seed", ...(UNMOVED[name] ?? []), ...(JUMPY[name] ?? [])];
/**
 * Những số mà bản 5.2.0 của gói gốc không cho chạy, đã thử bằng ảnh và đọc mã gốc ngày 24/12. Lúc dựng hiệu ứng, nó coi số
 * đang chạy là số mặc định. Mặc định của những số này nghĩa là "tắt", nên hiệu ứng bị bỏ hẳn ra ngoài. Lưới của Grid Distortion
 * thì đúc cứng số ô vào chương trình. Nâng gói thì thử lại.
 */
const UNMOVED = {
  BrightnessContrast: ["brightness", "contrast"],
  DiffuseBlur: ["chromatic"],
  Exposure: ["exposure"],
  Glass: ["blur"],
  GridDistortion: ["gridSize"],
  HueShift: ["shift"],
  PrismaticGlass: ["caustics"],
  ProgressiveBlur: ["dispersion"],
  Repeater: ["hueShift"],
  Saturation: ["intensity"],
  Sharpness: ["sharpness"],
  Sparkle: ["expand"],
  TiltShift: ["dispersion"],
  Vibrance: ["intensity"],
};
/** Tốc độ nhân thẳng với đồng hồ, không cộng dồn: đổi một chút là cả hình nhảy sang chỗ khác. */
const JUMPY = {
  BrickPattern: ["speedVariance"],
  ConcentricSpin: ["speedRandomness"],
  DotGrid: ["speedVariance"],
  FallingLines: ["speedVariance"],
  Glitch: ["speed"],
  GradientMap: ["speed"],
  Hologram: ["scanlineSpeed"],
  Neon: ["flickerSpeed", "flowSpeed"],
  TriangularGrid: ["speedVariance"],
  VHS: ["speed"],
};

/** Đọc đoạn JSX trong data/shaders rồi viết lại cho gọn. `main` là lớp có {...look}: các núm chỉnh tác động lên nó. `top` là các lớp nằm ngoài cùng, từ dưới lên. */
function readLayers(text, name) {
  const tree = ts.createSourceFile("layers.tsx", `(<>${text}</>)`, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  if (tree.parseDiagnostics.length) throw new Error(`đoạn layers sai cú pháp: ${ts.flattenDiagnosticMessageText(tree.parseDiagnostics[0].messageText, " ")}`);
  const used = new Set();
  const top = [];
  let main;
  const print = (node, pad) => {
    if (ts.isJsxExpression(node)) return `${" ".repeat(pad)}${node.getText(tree)}`;
    const open = ts.isJsxElement(node) ? node.openingElement : node;
    const tag = open.tagName.getText(tree);
    used.add(tag);
    const attributes = open.attributes.properties.map((a) => {
      if (ts.isJsxSpreadAttribute(a)) return { rest: true, text: () => a.getText(tree) };
      const prop = a.name.getText(tree);
      const init = a.initializer;
      try {
        const value = !init ? true : ts.isStringLiteral(init) ? init.text : Function(`"use strict"; return (${init.expression.getText(tree)})`)();
        return { prop, value, text: (at) => attribute(prop, value, at) };
      } catch {
        return { prop, text: () => a.getText(tree) }; // Trỏ tới biến trong file, ví dụ url={src}.
      }
    });
    if (attributes.some((a) => a.rest)) main = { tag, attributes };
    const kids = ts.isJsxElement(node) ? node.children.filter((child) => !ts.isJsxText(child)) : [];
    if (parts.includes(node)) top.push({ tag, attributes, holds: kids.length > 0 });
    const space = " ".repeat(pad);
    const head = `${space}${openTag(tag, attributes.map((a) => a.text), pad, kids.length > 0).join("")}`;
    return kids.length ? `${head}\n${kids.map((kid) => print(kid, pad + 2)).join("\n")}\n${space}</${tag}>` : head;
  };
  const parts = tree.statements[0].expression.expression.children.filter((child) => !ts.isJsxText(child));
  const single = parts.length === 1;
  const body = parts.map((part) => print(part, single ? 8 : 10)).join("\n");
  if (!main) throw new Error("không có lớp nào nhận {...look}");
  if (main.tag !== name) throw new Error(`{...look} nằm ở ${main.tag}`);
  return { code: single ? body : `        <>\n${body}\n        </>`, used, main, top };
}

/** Núm trùng tên với nhóm của nó (Shape trong Shape): tên ngắn để dùng khi nằm ngay dưới tiêu đề nhóm. */
function again(prop, kinds) {
  if (/count$/i.test(prop)) return "Count";
  if (prop === "preset") return "Preset";
  for (const [kind, label] of [["gradient-stops", "Blend"], ["shape", "Kind"], ["shape3d", "Kind"], ["select", "Kind"], ["text", "Words"], ["position", "Place"]]) if (kinds.includes(kind)) return label;
  return "Amount";
}

/** Thông số của gói gốc, viết lại theo kiểu núm chỉnh của trang. `named`: tên mới, khi gói gốc đặt hai núm cùng tên. */
/** Núm chỉ có tác dụng khi một núm khác đang bật. Bản gốc ghi sẵn cho một số, phần còn lại tìm ra bằng cách vặn thử từng núm rồi so ảnh. */
const ON = { not: [0] };
const NEEDS = {
  strokeColor: { strokeThickness: ON },
  strokePosition: { strokeThickness: ON },
  colorSpace: { strokeThickness: ON, softness: ON },
  tintColor: { tintIntensity: ON },
  tintPreserveLuminosity: { tintIntensity: ON },
  noiseFrequency: { noise: ON },
  noiseOffset: { noise: ON },
  seed: { speedVariance: ON },
  skewAngle: { aspect: { not: [1] } },
  bladeCount: { bladeShape: ["blades", "star", "flower"] },
  bladeRotation: { bladeShape: { not: ["circle", "ring"] } },
};
/** Đốm sáng thì mép đã mềm sẵn. Hai shader hạt gọi thông số hình của hạt bằng hai tên khác nhau. */
const soft = (props) => ["particleShape", "shape"].filter((key) => props[key]?.ui?.options?.some((o) => (o.value ?? o) === "glow")).slice(0, 1).map((key) => [key, { not: ["glow"] }]);
const needs = (prop, props) => {
  const when = prop === "softness" ? Object.fromEntries(soft(props)) : NEEDS[prop];
  return when && Object.keys(when).length && Object.keys(when).every((key) => key in props) ? when : undefined;
};

function readControl(prop, { ui }, value, { named, when, still } = {}) {
  const kinds = [ui.type].flat();
  const group = sentence(ui.group ?? "Options");
  const own = named ?? sentence(ui.label ?? prop);
  const short = own === group && again(prop, kinds);
  const blend = kinds.includes("gradient-stops");
  const base = { prop, label: short && blend ? short : own, group, ...(short && !blend ? { within: short } : {}), ...(ui.condition || when ? { when: { ...Object.fromEntries(Object.entries(ui.condition ?? {}).map(([key, v]) => [key, [v].flat()])), ...when } } : {}), ...(still && (kinds.includes("range") || kinds.includes("position")) ? { still: true } : {}) };
  const pick = (options) => ({ ...base, type: "select", options: options.map((o) => o.value ?? o), labels: options.map((o) => (/font/i.test(prop) ? (o.label ?? String(o)) : sentence(o.label ?? String(o)))), default: options.map((o) => o.value ?? o).find((o) => String(o).toLowerCase() === String(value).toLowerCase()) ?? value });
  if (kinds.includes("range")) return { ...base, type: "range", min: ui.min, max: ui.max, step: ui.step ?? 1, default: plainValue(value) };
  if (kinds.includes("color")) return { ...base, type: "color", default: value };
  if (kinds.includes("checkbox")) return { ...base, type: "switch", default: value };
  if (kinds.includes("select")) return pick(ui.options);
  if (kinds.includes("font-weight")) return pick([300, 400, 500, 600, 700, 800]);
  if (kinds.includes("origin")) return pick(["top-left", "top-center", "top-right", "center-left", "center", "center-right", "bottom-left", "bottom-center", "bottom-right"]);
  if (kinds.includes("position")) return { ...base, type: "point", default: plainValue(value) };
  for (const [from, to] of [["gradient-stops", "stops"], ["shape", "shape"], ["shape3d", "form"], ["text", "text"], ["font-family", "font"]]) if (kinds.includes(from)) return { ...base, type: to, default: plainValue(value) };
  return null;
}

/** Trong shader viết tay, engine 5.2.0 đổi mọi lựa chọn thành số thứ tự, nên phần vẽ chữ không hiểu hai thông số này và bỏ qua. */
const UNREAD = ["textTransform", "textAlign"];
/** Shader viết sẵn cả mã: mỗi file ở data/shaders/starters là một `defineShader`, được chép nguyên vào file người dùng nhận về. */
async function readStarters() {
  return Promise.all(
    readdirSync(STARTERS).sort().map(async (file) => {
      const { default: definition } = await import(path.join(STARTERS, file));
      const code = readFileSync(path.join(STARTERS, file), "utf8");
      if (file !== `${definition.name}.ts`) throw new Error(`data/shaders/starters/${file}: tên bên trong là ${definition.name}`);
      // Gói gốc không giữ lại `description` của từng thông số, nên đọc từ chính file đó.
      const tree = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
      const told = {};
      (function walk(node) {
        if (ts.isPropertyAssignment(node) && ts.isObjectLiteralExpression(node.initializer)) {
          const note = node.initializer.properties.find((part) => part.name?.getText(tree) === "description");
          if (note) told[node.name.getText(tree)] = note.initializer.text;
        }
        ts.forEachChild(node, walk);
      })(tree);
      // Những thông số được thêm vào đã có kiểu sẵn ở một shader của gói gốc.
      const clock = Boolean(definition.animatedTime) && !told.speed;
      const added = Object.keys(definition.props).filter((prop) => !told[prop] && !UNREAD.includes(prop) && prop !== "shapeSdfUrl" && !(clock && prop === "speed"));
      const lender = added.length && LENDERS.find((tag) => added.every((prop) => prop in library.get(tag).props));
      if (lender === undefined) throw new Error(`data/shaders/starters/${file}: chưa biết kiểu của ${added.join(", ")}`);
      const props = Object.fromEntries(Object.entries(definition.props).filter(([prop]) => !UNREAD.includes(prop)).map(([prop, spec]) => [prop, { ...spec, description: told[prop] ?? GIVEN[prop] }]));
      return { name: definition.name, category: "Starters", definition: { ...definition, props }, starter: { code, clock, lent: lender ? { from: lender, props: added } : null } };
    }),
  );
}

export async function buildShaders(problems) {
  const looks = {};
  for (const file of readdirSync(DATA).filter((f) => f.endsWith(".mjs")).sort()) Object.assign(looks, (await import(path.join(DATA, file))).default);
  const saved = path.join(DATA, "posters.json");
  const posters = existsSync(saved) ? JSON.parse(readFileSync(saved, "utf8")) : {};
  const starters = await readStarters();
  for (const { name } of starters) if (shaderRegistry.some((s) => s.name === name)) problems.push(`data/shaders/starters/${name}.ts trùng tên với một shader của gói shaders`);
  const every = [...shaderRegistry, ...starters];
  const known = new Map(every.map((s) => [s.name, s.definition]));
  for (const name of Object.keys(looks)) if (!known.has(name)) problems.push(`shader ${name} không có trong gói shaders`);
  const missing = [...known.keys()].filter((name) => !looks[name]);
  if (missing.length) problems.push(`chưa có bố cục cho ${missing.length} shader: ${missing.join(", ")}`);

  const attempt = (name, work) => {
    try {
      return work((message) => problems.push(`shader ${name}: ${message}`));
    } catch (error) {
      problems.push(`shader ${name}: ${error.message}`);
      return null;
    }
  };
  const all = every
    .filter((s) => looks[s.name])
    .map(({ name, category, definition, starter }) => attempt(name, (say) => buildOne({ name, category, definition, starter, look: looks[name], known, posters, say })))
    .filter(Boolean)
    .sort((a, b) => a.title.localeCompare(b.title));
  const kinds = new Map(all.filter(({ layer }) => layer).map(({ id, name, layer }) => [name, { id, ...layer, defaults: Object.fromEntries(Object.entries(known.get(name).props).map(([prop, spec]) => [prop, plainValue(spec.default)])) }]));
  return all.map(({ top, ...shader }) => ({ ...shader, ...(shader.layer ? { mix: attempt(shader.name, () => asMix(shader, looks[shader.name], top, kinds)) } : {}) }));
}

/**
 * Bố cục của shader này viết thành một chồng cho Shader Mixer: từ trang của nó sang đó là thấy đúng hình đang xem, tách sẵn từng lớp.
 * `at`: nó là lớp thứ mấy. `picture`: lớp nào là ảnh. Bố cục có lớp lồng nhau hay lớp phụ tự chạy thì viết riêng một bố cục phẳng ở `mixer`.
 */
function asMix({ name }, look, top, kinds) {
  const picture = /([\w-]+)\.webp$/.exec(look.src ?? "")?.[1];
  // Chuyển cảnh thì trang của nó tự lo hai ảnh, trong Mixer thì cần một ảnh nằm dưới.
  const stack = look.mixer ? readLayers(look.mixer.layers, name).top : look.scene === "cut" ? readLayers(`<ImageTexture url={src} objectFit="cover" />${look.layers}`, name).top : top;
  const layers = stack.map(({ tag, attributes, holds }) => {
    const kind = kinds.get(tag);
    if (!kind || holds) throw new Error(`lớp ${tag} không tách ra cho Shader Mixer được, cần viết "mixer" trong data/shaders`);
    const main = attributes.some((a) => a.rest);
    const set = {};
    const put = (control, value) => {
      const raw = encode(control, value);
      if (raw === encode(control, control.default)) return;
      if (encode(control, parse(control, raw)) !== raw) throw new Error(`${tag}.${control.prop} không viết lên địa chỉ được, cần viết "mixer" trong data/shaders`);
      set[control.prop] = raw;
    };
    const given = Object.fromEntries(attributes.filter((a) => "value" in a).map((a) => [a.prop, a.value]));
    const value = (prop) => plainValue(given[prop] ?? kind.defaults[prop]);
    // Lớp này trong Mixer có sẵn dải nhiều màu thì hai màu lẻ cũng viết thành dải.
    const two = !given.stops && kind.start.stops && [{ color: value("colorA"), position: 0 }, { color: value("colorB"), position: 1 }];
    for (const control of kind.controls) {
      if (control.type === "picture") put(control, picture ?? control.default);
      else if (main && !(control.prop in given)) continue; // lớp chính mang sẵn thông số của nó
      else if (!(two && ["colorA", "colorB"].includes(control.prop))) put(control, control.prop === "stops" && two ? two : value(control.prop));
    }
    if (!main) for (const [prop, base] of [["opacity", 1], ["blendMode", "normal"]]) if ((given[prop] ?? base) !== (kind.start[prop] ?? base)) set[prop] = String(given[prop] ?? base);
    return { id: kind.id, set };
  });
  const at = (test) => stack.findIndex(test) + 1;
  return { text: writeMix({ layers, bg: look.mixer?.bg ?? kinds.get(name).bg ?? "transparent" }).toString(), at: at(({ attributes }) => attributes.some((a) => a.rest)), picture: at(({ tag }) => tag === "ImageTexture") || undefined };
}

function buildOne({ name, category, definition, starter, look, known, posters, say }) {
  const id = kebab(name);
  const slug = `${id}-shader`;
  const own = `${name}Shader`;
  for (const key of ["kind", "about", "tags"]) if (!look[key]?.length) say(`thiếu ${key}`);
  if (look.kind?.length > 34) say("kind dài quá 34 ký tự");

  // Hiệu ứng cần thứ gì đó ở dưới: mặc định là một bức ảnh.
  let text = look.layers.trim();
  if (look.src && look.scene !== "cut" && !text.includes("{src}")) text = `<ImageTexture url={src} objectFit="cover" />\n${text}`;
  // Kéo giãn mép ảnh thì gói gốc đọc đúng điểm màu ngoài cùng, và ở khoảng một phần tư số cỡ khung nó làm tròn lệch ra ngoài ảnh: chỗ đó trống trơn.
  if ("edges" in definition.props) text = text.replace('<ImageTexture url={src} objectFit="cover" />', '{/* A hair larger than the frame, or stretched edges come out empty at some sizes. */}\n<ImageTexture url={src} objectFit="cover" transform={{ scale: 1.002 }} />');
  const drawn = readLayers(text, name);
  for (const tag of drawn.used) if (!known.has(tag)) say(`không có lớp ${tag}`);

  const taken = Object.keys(definition.props).filter((prop) => FRAME.includes(prop));
  if (taken.length) say(`thông số ${taken.join(", ")} trùng tên với prop của khung`);

  // Giá trị đang viết trong code là mặc định mới của núm chỉnh.
  const written = Object.fromEntries(drawn.main.attributes.filter((a) => a.prop && "value" in a).map((a) => [a.prop, a.value]));
  for (const [prop, value] of Object.entries(written)) {
    const spec = definition.props[prop];
    if (!spec) {
      if (!COMMON.includes(prop)) say(`không có thông số ${prop}`);
      continue;
    }
    const { min, max, options } = spec.ui ?? {};
    if (typeof value === "number" && min !== undefined && (value < min || value > max)) say(`${prop}=${value} ngoài khoảng ${min} tới ${max}`);
    if (options && !options.some((o) => (o.value ?? o) === value)) say(`${prop}="${value}" không có trong ${options.map((o) => o.value ?? o).join(", ")}`);
  }

  const source = (starter ? starterFile : look.file ?? plainFile)({ name, own, look, drawn, starter: starter && { ...starter, word: definition.props[look.says]?.default }, poster: posters[slug] });
  const { spots, params, tag } = readFile(source, name);
  const live = starter && { ...readParts(`${name}.ts`, starter.code, source), file: liveFile(source, name[0].toLowerCase() + name.slice(1)) };
  if (live) live.tries = readTries(name, look.tries, source, live.parts);
  const drive = look.scene === "cut" ? (look.drive ?? "progress") : null;
  const fixed = stuck(definition);
  /** Thông số lấy từ biến trong file (ảnh, video) thì không có núm. `idle`: thông số không đổi được gì trong bố cục này. */
  const wired = drawn.main.attributes.filter((a) => a.prop && !("value" in a) && !(a.prop in params)).map((a) => a.prop);
  const controls = Object.entries(definition.props)
    .filter(([prop, spec]) => spec.ui && !ECHO.includes(prop) && !wired.includes(prop) && !CODE_ONLY.includes(spec.ui.type) && !look.idle?.includes(prop))
    .map(([prop, spec]) => {
      if (prop === drive) return { ...readControl("progress", spec, null), label: "Progress", preview: true };
      return readControl(prop, spec, prop in params ? params[prop] : prop in written ? written[prop] : spec.default, { named: look.labels?.[prop], when: needs(prop, definition.props), still: fixed.includes(prop) }) ?? void say(`chưa có núm cho ${prop} (${spec.ui.type})`);
    })
    .filter(Boolean);
  const defaults = Object.fromEntries(controls.map((c) => [c.prop, c.default]));
  const sample = usage({ own, slug, look });
  const layer = NO_LAYER.includes(name) ? null : readLayer({ id, name, definition, look, from: starter && slug, written: { ...written, ...(look.idle ? params : {}) } });

  return {
    name,
    id,
    slug,
    own,
    title: words(name),
    group: GROUPS[category],
    kind: look.kind,
    description: look.about,
    tags: look.tags,
    file: `registry/shaders/${slug}.tsx`,
    source,
    spots: Object.fromEntries(Object.entries(spots).filter(([prop]) => prop in defaults)),
    tag,
    controls,
    ...(look.src ? { src: look.src } : {}),
    ...(look.to ? { to: look.to } : {}),
    ...(look.scene ? { scene: look.scene } : {}),
    ...(look.show ? { show: look.show } : {}),
    ...(starter ? { origin: look.origin ?? name, live } : {}),
    uses: [...source.matchAll(/"@\/components\/ui\/([\w-]+)"/g)].map(([, part]) => part),
    pointer: Boolean(definition.usesPointer),
    props: controls.map((c) => {
      const spec = definition.props[c.prop === "progress" && drive ? drive : c.prop];
      // Engine chỉ dựng lại chương trình khi `shapeType` đổi.
      const also = c.type === "shape" || c.type === "form" ? `. If its type changes while it runs, set ${c.prop}Type to the new one too` : "";
      return { name: c.prop, group: c.group, description: `${plain(spec.description)}${also}`, type: typeOf(c), default: c.preview ? "moving" : literal(c.default) };
    }),
    usage: sample,
    usageTag: readTag(sample, own).tag,
    layer,
    top: drawn.top,
  };
}

/** Shader này khi là một lớp trong Shader Mixer: đứng một mình, không kèm ảnh nền hay lớp phụ của bố cục mẫu. */
function readLayer({ id, name, definition, look, from, written }) {
  const start = Object.fromEntries(Object.entries(written).filter(([prop]) => prop in definition.props || LAID.includes(prop)));
  const fixed = stuck(definition);
  const controls = Object.entries(definition.props)
    .filter(([prop, spec]) => spec.ui && !ECHO.includes(prop) && !CODE_ONLY.includes(spec.ui.type))
    .map(([prop, spec]) => (prop === "url" ? { prop, label: "Picture", within: "Which one", group: "Picture", type: "picture", default: "petals" } : readControl(prop, spec, prop in start ? start[prop] : spec.default, { named: look.labels?.[prop], when: needs(prop, definition.props), still: fixed.includes(prop) })))
    .filter(Boolean);
  return {
    name,
    ...(from ? { from } : {}),
    ...(look.says ? { says: look.says } : {}),
    ...(definition.requiresChild ? { needs: true } : {}),
    ...(look.scene === "pointer" || look.scene === "press" ? { pointer: true } : {}),
    ...(look.scene === "press" ? { press: true } : {}),
    ...(look.warmup ? { warmup: look.warmup } : {}),
    ...(FULL.includes(id) ? { fills: true } : {}),
    ...(look.bg ? { bg: /#[\da-f]+/i.exec(look.bg)[0] } : look.scene === "cut" ? { bg: BEHIND } : {}),
    start,
    controls,
  };
}

const typeOf = (c) =>
  ({ range: "number", color: "string", switch: "boolean", text: "string", font: "string", point: "{ x: number, y: number }", stops: "{ color: string, position: number }[]", shape: "object", form: "object" })[c.type] ?? c.options.map((o) => JSON.stringify(o)).join(" | ");

/** Thẻ mở mang tên này trong đoạn code: vị trí cả thẻ và từng thuộc tính, để trang viết lại thẻ khi người dùng chỉnh. */
function readTag(text, name, wanted = () => true) {
  const tree = ts.createSourceFile("shader.tsx", text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  if (tree.parseDiagnostics.length) throw new Error(`code sinh ra sai cú pháp: ${ts.flattenDiagnosticMessageText(tree.parseDiagnostics[0].messageText, " ")}`);
  let tag;
  (function walk(node) {
    if (!tag && ts.isJsxOpeningLikeElement(node) && node.tagName.getText(tree) === name) {
      const parts = node.attributes.properties.map((a) => [ts.isJsxSpreadAttribute(a) ? "..." : a.name.getText(tree), a.getStart(tree), a.getEnd()]);
      const at = [node.getStart(tree), node.getEnd()];
      const line = text.slice(text.lastIndexOf("\n", at[0]) + 1, at[0]);
      if (line.trim()) throw new Error(`thẻ ${name} không đứng đầu dòng`);
      if (wanted(parts)) tag = { name, at, pad: line.length, kids: ts.isJsxOpeningElement(node), parts };
    }
    ts.forEachChild(node, walk);
  })(tree);
  if (!tag) throw new Error(`không thấy thẻ ${name}`);
  return { tree, tag };
}

/** Thông số trong file nằm ở hai chỗ: thuộc tính của thẻ có {...look}, và giá trị mặc định của tham số hàm. */
function readFile(source, name) {
  const { tree, tag } = readTag(source, name, (parts) => parts.some(([key]) => key === "..."));
  const spots = {};
  const params = {};
  (function walk(node) {
    if (ts.isBindingElement(node) && node.initializer && ts.isParameter(node.parent.parent)) {
      const prop = node.name.getText(tree);
      try {
        params[prop] = Function(`"use strict"; return (${node.initializer.getText(tree)})`)();
        spots[prop] = [node.initializer.getStart(tree), node.initializer.getEnd()];
      } catch {} // Mặc định trỏ tới hằng số trong file, ví dụ src = photo.
    }
    ts.forEachChild(node, walk);
  })(tree);
  return { spots, params, tag };
}

/** Đoạn mẫu để dán vào trang: dán xong là thấy ngay, nên dùng ảnh mẫu, không trỏ tới file người dùng chưa có. Engine nặng khoảng 300 KB nên nạp sau. */
function usage({ own, slug, look }) {
  const cut = look.scene === "cut";
  const file = look.sample ?? (look.src ? "/your-photo.jpg" : null);
  const inside = look.inside ?? (look.words === false || look.src ? "" : `<h1 className="text-5xl font-medium ${look.dark === false ? "text-black" : "text-white"}">Your words here</h1>`);
  const box = file || look.wide ? "aspect-video w-full" : "h-svh";
  const note = file && !cut ? `{/* ${look.sample ? "Plays" : "Shows"} a sample until you add yours: src="${file}" */}\n      ` : "";
  const open = `${note}<${own}${cut ? " src={photos[index % photos.length]}" : ""} className="${inside && !look.inside ? "grid h-svh place-items-center" : box}"`;
  const body = inside ? `${open}>\n${inside.trim().replace(/^/gm, "        ")}\n      </${own}>` : `${open} />`;
  return `import { lazy, Suspense${cut ? ", useState" : ""} } from "react";

// The shader engine is about 300 KB, so it loads after the rest of the page.
const ${own} = lazy(() => import("@/components/ui/${slug}"));
${cut ? `\n// Samples. Put your own pictures here.\nconst photos = [\n  "${online(look.src)}",\n  "${online(look.to)}",\n];\n` : ""}
export default function Example() {
${cut ? "  const [index, setIndex] = useState(0);\n" : ""}  return (
    <Suspense fallback={<div className="${box}" />}>
      ${body}
${cut ? '      <button type="button" onClick={() => setIndex(index + 1)}>\n        Next photo\n      </button>\n' : ""}    </Suspense>
  );
}
`;
}
