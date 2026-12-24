// Thứ trang cần để sửa code của một món Starters ngay tại chỗ và thấy nó chạy.
import { parseComponentSource } from "shaders/std/document";
import ts from "typescript";

/** Tên của một đoạn, đọc từ đường tới nó: `inputs.move` là "move", bước thứ hai của `cloth` là "cloth.step.2". */
const keyOf = (path, consts) =>
  path
    .map((word, i) => (path[i - 1] === "consts" ? consts[word].name : path[i - 1] === "args" ? "" : typeof word === "number" ? word + 1 : ["definition", "inputs", "consts", "value", "args"].includes(word) ? "" : word))
    .filter((word) => word !== "")
    .join(".");

/**
 * Đọc shader mà không chạy file: `ir` là bản mô tả để engine dựng lại nó, `parts` là từng đoạn WGSL.
 * Mỗi đoạn có `path` là chỗ của nó trong `ir`, `at` là các dòng của nó trong file người dùng nhận về, không kể dòng mở và dòng đóng.
 */
export function readParts(file, code, source) {
  const read = parseComponentSource(code, ts, file);
  if (!read.ok) throw new Error(`data/shaders/starters/${file}: ${read.errors.map((e) => `dòng ${e.line}, ${e.message}`).join("; ")}`);
  const { ir } = read;
  const parts = [];
  (function walk(node, path) {
    if (!node || typeof node !== "object") return;
    if (typeof node.$wgsl === "string") {
      const text = node.$wgsl;
      const start = source.indexOf(`\`${text}\``) + 1;
      const inner = /^\n([^]*)\n *$/.exec(text);
      if (!start || source.indexOf(`\`${text}\``, start) >= 0) throw new Error(`data/shaders/starters/${file}: không tìm được duy nhất một chỗ của đoạn ${keyOf(path, ir.consts)}`);
      if (!inner) throw new Error(`data/shaders/starters/${file}: đoạn ${keyOf(path, ir.consts)} phải nằm trên dòng riêng, dưới dòng mở wgsl\``);
      // Dòng báo lỗi phải đúng dòng của file đang hiện, không phải của file ở data/.
      node.line = source.slice(0, start).split("\n").length;
      parts.push({ key: keyOf(path, ir.consts), path, at: [start + 1, start + 1 + inner[1].length] });
      return;
    }
    for (const [key, value] of Object.entries(node)) walk(value, [...path, Array.isArray(node) ? Number(key) : key]);
  })({ consts: ir.consts, definition: ir.definition }, []);
  parts.sort((a, b) => a.at[0] - b.at[0]);
  if (new Set(parts.map(({ key }) => key)).size < parts.length) throw new Error(`data/shaders/starters/${file}: hai đoạn trùng tên`);
  return { ir, parts };
}

/** Các thay đổi mẫu. Mỗi cái phải tìm được đúng một chỗ, và nhìn code là biết nó đang bật hay tắt. */
export function readTries(file, tries, code, parts) {
  const times = (all, one) => all.split(one).length - 1;
  const read = tries.map(([name, part, from, to]) => {
    const where = parts.find(({ key }) => key === part);
    const fail = (why) => {
      throw new Error(`data/shaders/starters.mjs, ${file}: "${name}" ${why}`);
    };
    if (!where) fail(`nhắc tới đoạn "${part}", mà file chỉ có ${parts.map(({ key }) => key).join(", ")}`);
    const text = code.slice(...where.at);
    if (times(text, from) !== 1) fail(`phải tìm được đúng một chỗ, mà tìm được ${times(text, from)}`);
    if (text.includes(to)) fail("thay bằng chữ đã có sẵn, nên không biết nó đang bật hay tắt");
    if (times(text.replace(from, () => to), to) !== 1) fail("bật lên rồi thì không tìm lại được để tắt");
    return { name, part, from, to };
  });
  // Bật cái sau khi cái trước đang bật: hoặc cả hai cùng còn, hoặc cái sau không tìm thấy chỗ của nó nữa.
  for (const a of read)
    for (const b of read) {
      const text = code.slice(...parts.find(({ key }) => key === a.part).at).replace(a.from, () => a.to);
      if (a === b || a.part !== b.part || !text.includes(b.from)) continue;
      if (times(text, b.from) !== 1 || !text.replace(b.from, () => b.to).includes(a.to)) throw new Error(`data/shaders/starters.mjs, ${file}: bật "${b.name}" sau "${a.name}" thì hỏng "${a.name}"`);
    }
  return read;
}

/** Bản chỉ chạy trên trang: y như file người dùng nhận về, khác ở chỗ shader là cái đang được sửa. */
export function liveFile(source, at) {
  const cut = (text, from, to) => text.slice(0, text.indexOf(from)) + text.slice(text.indexOf(to));
  const out = cut(source, "// Adapted from", "/** The props of the shader above")
    .replace(/^import .* from "shaders\/std.*\n/gm, "")
    .replace(/, type ShaderDefinition\b/, "")
    .replace('import { ShaderStage, type ShaderStageProps }', 'import { LiveStage as ShaderStage, useLive } from "@/components/site/live";\nimport type { ShaderStageProps }')
    .replace(/^type Settings = .*$/m, "type Settings = Record<string, unknown>;")
    .replace(`src={${at}}`, "src={useLive()}");
  if (!out.includes("useLive()}") || out.includes("defineShader")) throw new Error("không dựng được bản sửa tại chỗ từ file sinh ra");
  return out;
}
