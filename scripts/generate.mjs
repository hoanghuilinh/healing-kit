// Sinh mọi file phụ thuộc vào registry/kit: registry.json, public/r, components/ui, lib/generated.
// Chạy lại phải ra đúng kết quả cũ. `--check` báo lỗi nếu file đã commit bị cũ.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

import { buildShaders } from "./shaders.mjs";

const { HERE } = await import("../lib/layer-kinds.ts");

const ROOT = path.join(import.meta.dirname, "..");
const KIT = path.join(ROOT, "registry/kit");
const CHECK = process.argv.includes("--check");
const REPO = "hoanghuilinh/healing-kit";
const HELPER_MARK = "/* shader helper */";
const stale = [];
const problems = [];

const read = (f) => readFileSync(path.join(ROOT, f), "utf8");
function write(file, content) {
  const full = path.join(ROOT, file);
  if (existsSync(full) && readFileSync(full, "utf8") === content) return;
  if (CHECK) return void stale.push(file);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, content);
}
const json = (value) => JSON.stringify(value, null, 2) + "\n";

const helper = read("registry/lib/shader.ts").split("\n\n// Dòng này không theo")[0].trimEnd();
const slugs = readdirSync(KIT).filter((d) => existsSync(path.join(KIT, d, "meta.json"))).sort();

/** Giá trị mặc định nằm ở đâu trong code, để website đổi đúng chỗ khi người dùng chỉnh thông số. */
function findDefault(source, tree, prop) {
  const constants = new Map();
  let hit;
  (function walk(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) constants.set(node.name.text, node.initializer);
    if (!hit && ts.isBindingElement(node) && node.initializer && node.name.getText(tree) === prop && ts.isParameter(node.parent.parent)) hit = node.initializer;
    ts.forEachChild(node, walk);
  })(tree);
  if (hit && ts.isIdentifier(hit) && constants.has(hit.text)) hit = constants.get(hit.text);
  return hit && { start: hit.getStart(tree), end: hit.getEnd(), text: hit.getText(tree) };
}

/** Bản demo cho người dùng dán: bỏ props của trang xem trước, chừa chỗ cho thông số đang chỉnh. */
function usage(demo) {
  return demo
    .replace(/\(props: Partial<\w+>\)/, "()")
    .replace(/,\s*type \w+Props(?=,?\s*\})/, "")
    .replace("{...props}", "data-kit-props")
    // Ảnh minh hoạ không đi theo component, nên bản copy trỏ thẳng tới ảnh trong repo để dán vào là thấy ngay.
    .replaceAll("/art/", "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public/art/");
}

/** Những prop chỉnh được mà đoạn mẫu đã ghi sẵn: trang sửa ngay tại chỗ, vì ghi thêm lần nữa thì JSX báo lỗi trùng tên. */
function usageSpots(code, props) {
  const tree = ts.createSourceFile("usage.tsx", code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const spots = {};
  const late = [];
  (function walk(node) {
    if (ts.isJsxAttributes(node)) {
      const at = node.properties.findIndex((a) => a.getText(tree) === "data-kit-props");
      if (at >= 0)
        node.properties.forEach((a, i) => {
          const prop = a.name?.getText(tree);
          if (!props.includes(prop)) return;
          spots[prop] = [a.getStart(tree), a.getEnd()];
          if (i > at) late.push(prop);
        });
    }
    ts.forEachChild(node, walk);
  })(tree);
  return { spots, late };
}

/** Thẻ vừa có ref riêng vừa nhận {...props}: người dùng truyền ref vào là đè mất ref của component, nên phải tách ref ra. */
function lostRefs(tree) {
  const lost = [];
  (function walk(node, fn) {
    if (ts.isFunctionDeclaration(node)) fn = node;
    if (fn && ts.isJsxOpeningLikeElement(node)) {
      const list = node.attributes.properties;
      const spread = list.some((a) => ts.isJsxSpreadAttribute(a) && a.expression.getText(tree) === "props");
      const names = fn.parameters[0]?.name;
      if (spread && list.some((a) => ts.isJsxAttribute(a) && a.name.getText(tree) === "ref") && !(names && ts.isObjectBindingPattern(names) && names.elements.some((e) => e.name.getText(tree) === "ref"))) lost.push(fn.name.text);
    }
    ts.forEachChild(node, (child) => walk(child, fn));
  })(tree);
  return lost;
}

function readProps(tree) {
  const groups = [];
  tree.forEachChild((node) => {
    if (!ts.isInterfaceDeclaration(node) || !node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) return;
    const props = node.members.filter(ts.isPropertySignature).map((member) => ({
      name: member.name.getText(tree).replace(/^"|"$/g, ""),
      type: member.type?.getText(tree).replace(/\s+/g, " ") ?? "",
      required: !member.questionToken,
      description: ts.getJSDocCommentsAndTags(member).map((d) => ts.getTextOfJSDocComment(d.comment) ?? "").join(" ").replace(/\s+/g, " "),
    }));
    if (props.length) groups.push({ name: node.name.text, props });
  });
  return groups;
}

const catalog = slugs.map((slug) => {
  const meta = JSON.parse(read(`registry/kit/${slug}/meta.json`));
  const file = `registry/kit/${slug}/${slug}.tsx`;
  let source = read(file);
  const at = source.indexOf(HELPER_MARK);
  if (at >= 0) {
    const own = source.slice(0, at);
    // Component không đổi màu hex thì không mang theo hàm thừa.
    source = `${own}${HELPER_MARK}\n${/\bhexToRgb\b/.test(own) ? helper : helper.slice(0, helper.indexOf("\n\nfunction hexToRgb"))}\n`;
    write(file, source);
  }
  const demo = read(`registry/kit/${slug}/demo.tsx`);
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const groups = readProps(tree);
  for (const name of lostRefs(tree)) problems.push(`${slug}: ${name} giữ ref riêng trên thẻ nhận {...props}. Tách ref ra rồi dùng useImperativeHandle`);
  const spots = {};
  for (const control of meta.controls ?? []) {
    if (!["range", "switch", "text", "select", "palette"].includes(control.type)) problems.push(`${slug}: "${control.prop}" có kiểu "${control.type}" mà trang chưa vẽ được`);
    const spot = findDefault(source, tree, control.prop);
    if (!spot) problems.push(`${slug}: không thấy giá trị mặc định của "${control.prop}" trong code`);
    else {
      spots[control.prop] = [spot.start, spot.end];
      const expected = control.type === "palette" ? control.options[control.default] : control.default;
      const actual = Function(`return (${spot.text})`)();
      if (JSON.stringify(actual) !== JSON.stringify(expected)) problems.push(`${slug}: "${control.prop}" mặc định ${JSON.stringify(expected)} trong meta, ${spot.text} trong code`);
    }
  }
  for (const group of groups) for (const prop of group.props) prop.default = findDefault(source, tree, prop.name)?.text.replace(/\s+/g, " ");
  if (/\bprops\b/.test(demo.replace("{...props}", "").replace(/\(props: Partial<\w+>\)/, ""))) problems.push(`${slug}: demo chỉ được dùng props ở một chỗ {...props}`);
  const sample = usage(demo);
  const lost = sample.match(/\b\w+Props\b/);
  if (lost) problems.push(`${slug}: demo dùng type ${lost[0]}, mà đoạn Usage đưa cho người dùng không import type này`);
  if (!demo.includes("{...props}")) problems.push(`${slug}: demo thiếu {...props}`);
  const set = usageSpots(sample, (meta.controls ?? []).map(({ prop }) => prop));
  if (set.late.length) problems.push(`${slug}: demo ghi ${set.late.join(", ")} sau {...props}, nên núm đó vặn không thấy gì`);
  const used = [...source.matchAll(/from "([^"]+)"/g)].map((m) => m[1]);
  const packages = [...new Set(used.filter((p) => !p.startsWith("@/") && !["react", "react-dom"].includes(p)).map((p) => p.split("/").slice(0, p.startsWith("@") ? 2 : 1).join("/")))].sort();
  if (JSON.stringify(packages) !== JSON.stringify([...(meta.dependencies ?? [])].sort())) problems.push(`${slug}: dependencies trong meta khác import thật (${packages.join(", ") || "không có"})`);
  const kitUses = used.filter((p) => p.startsWith("@/components/ui/")).map((p) => p.split("/").at(-1));
  return { ...meta, file, source, demo, spots, groups, kitUses, usage: sample, usageSpots: set.spots };
});

const shaders = await buildShaders(problems);
/** Shader Mixer: mỗi shader một lớp, tải riêng khi có người chọn. */
const layers = shaders.filter((s) => s.layer);

// Chồng mẫu viết sai tên lớp hay thông số thì trang lặng lẽ bỏ qua, nên phải bắt ở đây.
const mixes = JSON.parse(read("data/mixes.json"));
for (const [where, mix] of [...mixes.start.map(({ id, mix }) => [id, mix]), ...mixes.surprise.map((mix, i) => [`surprise ${i + 1}`, mix])]) {
  const params = new URLSearchParams(mix);
  const stack = (params.get("mix") ?? "").split(".").map((id) => layers.find((s) => s.id === id)?.layer ?? void problems.push(`data/mixes.json, ${where}: không có lớp "${id}"`));
  for (const key of params.keys()) {
    const [, at, prop] = /^(\d+)\.(\w+)$/.exec(key) ?? [];
    if (!["mix", "bg", "tone", "p3"].includes(key) && !(at && ["opacity", "blendMode", "off", "in", ...HERE, ...(stack[at - 1]?.controls ?? []).map((c) => c.prop)].includes(prop))) problems.push(`data/mixes.json, ${where}: không có thông số "${key}"`);
  }
}
for (const { id } of mixes.start) if (!existsSync(path.join(ROOT, `public/shaders/small/mix-${id}.webp`))) problems.push(`data/mixes.json, ${id}: thiếu ảnh, chạy node scripts/shader-shots.mjs mix-${id}`);

// Đoạn Usage dán vào là phải thấy ngay. Trỏ tới file người dùng chưa có thì họ chỉ thấy khung trống.
for (const [name, text] of [...catalog.map((c) => [c.slug, c.usage]), ...shaders.map((s) => [s.slug, s.usage])]) {
  const lost = /["'`](\/[^"'`\s]+\.(?:jpe?g|png|webp|avif|svg|gif|mp4|webm|mp3|wav|json))["'`]/.exec(text.replace(/\/\*.*?\*\//gs, ""));
  if (lost) problems.push(`${name}: đoạn Usage trỏ tới ${lost[1]}, file mà người dùng chưa có. Dùng ảnh mẫu trên mạng, ghi chú chỗ đặt ảnh của họ`);
}

if (problems.length) {
  console.error("generate: " + problems.length + " lỗi\n" + problems.map((p) => "- " + p).join("\n"));
  process.exit(1);
}
for (const s of shaders) write(s.file, s.source);

const stable = catalog.filter((c) => c.status === "stable");
/** Gói ghim theo bản lớn: bản lớn mới của shaders có thể đổi tên thông số. */
const PINNED = { shaders: "shaders@5" };
const sources = new Map([...stable, ...shaders].map((c) => [c.slug, c.source]));
const items = stable.map((c) => ({
  name: c.slug,
  type: "registry:ui",
  title: c.title,
  description: c.description,
  ...(c.dependencies?.length ? { dependencies: c.dependencies.map((d) => PINNED[d] ?? d) } : {}),
  ...(c.kitUses.length ? { registryDependencies: c.kitUses.map((s) => `${REPO}/${s}`) } : {}),
  files: [{ path: c.file, type: "registry:ui" }],
  categories: [c.category],
}));
for (const s of shaders)
  items.push({
    name: s.slug,
    type: "registry:ui",
    title: `${s.title} Shader`,
    description: s.description,
    dependencies: [PINNED.shaders],
    registryDependencies: s.uses.map((part) => `${REPO}/${part}`),
    files: [{ path: s.file, type: "registry:ui" }],
    categories: ["shaders", s.group],
  });
write("registry.json", json({ $schema: "https://ui.shadcn.com/schema/registry.json", name: "healing-kit", homepage: `https://github.com/${REPO}`, items }));
for (const item of items)
  write(`public/r/${item.name}.json`, json({ $schema: "https://ui.shadcn.com/schema/registry-item.json", ...item, files: item.files.map((f) => ({ ...f, content: sources.get(item.name) })) }));

for (const c of catalog) write(`components/ui/${c.slug}.tsx`, `export * from "@/${c.file.replace(".tsx", "")}";\n`);
write(
  "lib/generated/demos.ts",
  `import dynamic from "next/dynamic";\n\nexport const demos = {\n${catalog.map((c) => `  "${c.slug}": dynamic(() => import("@/registry/kit/${c.slug}/demo")),`).join("\n")}\n};\n`,
);
write("lib/generated/catalog.json", json(catalog.map((c) => ({ slug: c.slug, title: c.title, kind: c.kind, description: c.description, category: c.category, tags: c.tags, engine: c.engine, status: c.status, addedAt: c.addedAt, batch: c.batch, tile: c.tile ?? 800 }))));
write("lib/generated/details.json", json(Object.fromEntries(catalog.map((c) => [c.slug, { dependencies: c.dependencies ?? [], kitUses: c.kitUses, controls: c.controls ?? [], spots: c.spots, groups: c.groups, code: c.source, usage: c.usage, usageSpots: c.usageSpots, origin: c.source && JSON.parse(read(`registry/kit/${c.slug}/meta.json`)).source }]))));

/** Thứ mỗi shader cần để được nhìn thấy trên trang: ảnh, ảnh thứ hai, con trỏ. Ảnh lấy ngay trên trang này, không qua GitHub. */
const scenes = shaders.map(({ id, slug, src, to, scene, show }) => `  ${JSON.stringify(id)}: { View: dynamic(() => import("@/registry/shaders/${slug}"))${Object.entries({ src, to, scene, show }).filter(([, value]) => value).map(([key, value]) => `, ${key}: ${JSON.stringify(value)}`).join("")} },`);
write("lib/generated/shader-demos.ts", `import dynamic from "next/dynamic";\n\nexport const shaderDemos = {\n${scenes.join("\n")}\n};\n`);
write("lib/generated/shader-names.json", json(shaders.map(({ id, title, kind, tags }) => ({ id, title, kind, tags }))));
const brief = ({ id, slug, own, title, group, kind, description, tags, src, to, film, scene, pointer, origin }) => ({ id, slug, own, title, group, kind, description, tags, src, to, film, scene, pointer, origin });
write("lib/generated/shaders.json", json(shaders.map(brief)));
write("lib/generated/shader-details.json", json(Object.fromEntries(shaders.map(({ id, uses, controls, spots, tag, props, source, usage, usageTag, mix, live }) => [id, { uses, controls, spots, tag, props, code: source, usage, usageTag, mix, ...(live ? { live: { ir: live.ir, parts: live.parts, tries: live.tries } } : {}) }]))));
/** Shader sửa được ngay trên trang: mỗi món thêm một bản mà mã shader lấy từ ô sửa code. */
const edited = shaders.filter((s) => s.live);
for (const { id, live } of edited) write(`lib/generated/live/${id}.tsx`, live.file);
write("lib/generated/live-views.ts", `import dynamic from "next/dynamic";\n\nexport const liveViews = {\n${edited.map(({ id }) => `  ${JSON.stringify(id)}: dynamic(() => import("./live/${id}")),`).join("\n")}\n};\n`);

write("lib/generated/layers.json", json(Object.fromEntries(layers.map(({ id, title, kind, group, tags, layer }) => [id, { title, kind, group, tags, ...layer }]))));
// Mỗi lớp một file nhỏ: `import()` thẳng gói shaders thì Turbopack đưa về cả engine cùng mọi shader dù chồng chỉ có một lớp.
for (const { id, layer } of layers) write(`lib/generated/layers/${id}.ts`, `import { ${layer.name} } from "${layer.from ? `@/registry/shaders/${layer.from}` : "shaders/react"}";\n\nexport default ${layer.name};\n`);
write("lib/generated/layer-views.ts", `export const layerViews = {\n${layers.map(({ id }) => `  ${JSON.stringify(id)}: () => import("./layers/${id}"),`).join("\n")}\n};\n`);

// Dọn file của component đã đổi tên hoặc chuyển về draft.
for (const [dir, ext, keep] of [["public/r", ".json", [...stable, ...shaders]], ["components/ui", ".tsx", catalog], ["registry/shaders", ".tsx", shaders], ["lib/generated/layers", ".ts", layers.map(({ id }) => ({ slug: id }))], ["lib/generated/live", ".tsx", edited.map(({ id }) => ({ slug: id }))]])
  for (const f of existsSync(path.join(ROOT, dir)) ? readdirSync(path.join(ROOT, dir)) : [])
    if (f.endsWith(ext) && !keep.some((c) => c.slug + ext === f)) {
      if (CHECK) stale.push(`${dir}/${f}`);
      else rmSync(path.join(ROOT, dir, f));
    }

if (stale.length) {
  console.error("generate --check: chạy `npm run generate` rồi commit lại\n" + stale.map((f) => "- " + f).join("\n"));
  process.exit(1);
}
console.log(`generate: ${stable.length} stable, ${catalog.length - stable.length} draft, ${shaders.length} shader`);
