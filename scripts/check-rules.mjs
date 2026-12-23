// Kiểm tra luật của dự án (CLAUDE.md mục 4). Chạy: node scripts/check-rules.mjs [thư mục gốc]
// Không cần cài thư viện. Có lỗi thì thoát với mã 1.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, ".."));
const SKIP = new Set(["node_modules", ".git", ".next", "out", "dist", "test-results", "playwright-report"]);
const TEXT = /\.(tsx?|jsx?|mjs|cjs|css|json|md|mdx|html|ya?ml)$/;
const LONG_DASH = String.fromCharCode(0x2014);
const BANNED_ICONS = /["'](lucide-react|lucide|@heroicons\/[^"']*|@fortawesome\/[^"']*|react-icons(\/[^"']*)?|@mui\/icons-material[^"']*|@tabler\/icons[^"']*|@phosphor-icons\/[^"']*|@radix-ui\/react-icons|@hugeicons\/[^"']*)["']/;
const CATEGORIES = ["backgrounds", "text", "buttons", "cards", "forms", "navigation", "overlays", "scroll", "media", "feedback", "data", "ai", "blocks", "pages"];
const ENGINES = ["css", "motion", "webgl", "webgpu", "canvas"];
const errors = [];
const rel = (f) => path.relative(ROOT, f).split(path.sep).join("/");
const err = (f, m) => errors.push(`${rel(f)}: ${m}`);

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const f = path.join(dir, name);
    if (statSync(f).isDirectory()) yield* walk(f);
    else yield f;
  }
}

for (const f of walk(ROOT)) {
  if (rel(f).startsWith("references/")) err(f, "mẫu gốc phải để ở repo private healing-references");
  if (!TEXT.test(f) || /(package-lock\.json|pnpm-lock\.yaml)$/.test(f)) continue;
  const text = readFileSync(f, "utf8");
  // Icon [HL] không có title thì luôn aria-hidden, nên aria-label trên icon không ai đọc được.
  if (f.endsWith(".tsx")) for (const m of text.matchAll(/<(?:[A-Z]\w*)?Icon\b[^<>]*?\baria-label=/g)) err(f, `dòng ${text.slice(0, m.index).split("\n").length}: icon có aria-label vẫn bị ẩn với trình đọc màn hình, dùng title`);
  text.split("\n").forEach((line, i) => {
    if (line.includes(LONG_DASH)) err(f, `dòng ${i + 1} có dấu gạch ngang dài`);
    if (/\.(tsx?|jsx?|mjs|cjs)$/.test(f) || path.basename(f) === "package.json" || path.basename(f) === "meta.json") {
      const m = line.match(BANNED_ICONS);
      if (m) err(f, `dòng ${i + 1} dùng ${m[1]}, chỉ được dùng @healing-icons/react`);
    }
  });
}

const { sources } = JSON.parse(readFileSync(path.join(ROOT, "data/sources.json"), "utf8"));
const noticeFile = path.join(ROOT, "THIRD_PARTY_NOTICES.md");
const notices = existsSync(noticeFile) ? readFileSync(noticeFile, "utf8").split("\n") : [];
const kit = path.join(ROOT, "registry/kit");
const dirs = existsSync(kit) ? readdirSync(kit).filter((d) => statSync(path.join(kit, d)).isDirectory()) : [];
for (const slug of dirs) {
  const dir = path.join(kit, slug);
  const file = path.join(dir, "meta.json");
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(slug)) err(dir, "slug phải là kebab-case");
  for (const need of [`${slug}.tsx`, "demo.tsx", "meta.json"]) if (!existsSync(path.join(dir, need))) err(dir, `thiếu ${need}`);
  if (!existsSync(file)) continue;
  let meta;
  try {
    meta = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    err(file, `JSON hỏng: ${e.message}`);
    continue;
  }
  if (meta.slug !== slug) err(file, `slug "${meta.slug}" khác tên thư mục`);
  // Trang xem trước đã có thẻ main, chỉ trang mẫu mới tự mang theo.
  if (meta.category !== "pages") for (const name of [`${slug}.tsx`, "demo.tsx"]) if (existsSync(path.join(dir, name)) && /<main\b/.test(readFileSync(path.join(dir, name), "utf8"))) err(path.join(dir, name), "không dùng thẻ main ngoài nhóm pages");
  for (const k of ["title", "description", "addedAt", "batch"]) if (!meta[k]) err(file, `thiếu ${k}`);
  if (!meta.kind || meta.kind.length > 34) err(file, "cần kind: tên người ta hay gõ khi tìm loại này (ví dụ OTP input), tối đa 34 ký tự");
  if (meta.status === "stable" && !existsSync(path.join(ROOT, `public/og/${slug}.jpg`))) err(file, "thiếu ảnh chia sẻ, chạy npm run og");
  if (!CATEGORIES.includes(meta.category)) err(file, `category "${meta.category}" không có trong docs/lo-trinh.md`);
  if (!ENGINES.includes(meta.engine)) err(file, `engine "${meta.engine}" không hợp lệ`);
  if (!["draft", "stable"].includes(meta.status)) err(file, `status "${meta.status}" không hợp lệ`);
  const src = meta.source;
  if (!src?.id || !Object.hasOwn(sources, src.id)) {
    err(file, `source.id "${src?.id}" không có trong data/sources.json`);
    continue;
  }
  if (src.id === "original") continue;
  if (!src.url) err(file, "thiếu source.url");
  const level = sources[src.id].level;
  const ideaOnly = level === "learn" || src.relation === "idea";
  if (ideaOnly && (!Array.isArray(src.changes) || src.changes.filter(Boolean).length < 3))
    err(file, "chỉ học ý tưởng: source.changes cần ít nhất 3 điểm khác");
  if (level === "adapt" && !ideaOnly) {
    if (!src.author) err(file, "lấy code từ nguồn ngoài: thiếu source.author");
    if (!notices.some((l) => l.trim() === `## ${slug}`)) err(file, `thiếu mục "## ${slug}" trong THIRD_PARTY_NOTICES.md`);
  }
}

if (errors.length) {
  console.error(`check:rules: ${errors.length} lỗi\n` + errors.map((e) => `- ${e}`).join("\n"));
  process.exit(1);
}
console.log(`check:rules: đạt (${dirs.length} component)`);
