// Vẽ ảnh chia sẻ 1200x630 cho trang chủ, từng component và từng shader, kèm favicon. Cần server đang chạy và ảnh lưới đã chụp.
// node scripts/og.mjs [tên...]   (BASE=http://localhost:3100). "site" là trang chủ, "set-<slug>" là bộ sưu tập, "shader-<id>" là shader, "shaders" là trang Shaders, "mixer" là Shader Mixer, "icon" là favicon.
import { mkdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { chromium } from "@playwright/test";
import catalog from "../lib/generated/catalog.json" with { type: "json" };
import shaders from "../lib/generated/shader-names.json" with { type: "json" };
import wall from "../data/wall.json" with { type: "json" };

const BASE = process.env.BASE ?? "http://localhost:3100";
const only = process.argv.slice(2);
const wanted = (name) => !only.length || only.includes(name);
mkdirSync("public/og", { recursive: true });

const up = (text) => text[0].toUpperCase() + text.slice(1);
const brand = `<div style="position:absolute;left:64px;bottom:56px;font-size:26px;font-weight:600;letter-spacing:-.02em">Healing Kit<span style="display:inline-block;width:11px;height:11px;margin-left:5px;border-radius:50%;background:var(--dot)"></span></div>`;
const frame = (src, box) => `<img src="${src}" style="position:absolute;object-fit:cover;border-radius:4px;background:var(--card);box-shadow:0 1px 2px rgb(0 0 0/.1),0 28px 50px -18px rgb(0 0 0/.34);${box}">`;
const words = (title, text, size) => `<div style="position:absolute;left:64px;top:64px;width:400px">
  <div style="font-size:${size}px;line-height:1.02;font-weight:500;letter-spacing:-.045em;text-wrap:balance">${title}</div>
  <div style="margin-top:22px;font-size:29px;line-height:1.25;color:var(--muted-foreground);text-wrap:balance">${text}</div></div>`;

const pages = catalog.filter((c) => c.status === "stable" && wanted(c.slug)).map((c) => ({
  name: c.slug,
  html: words(c.title, up(c.kind) + " for React", 72) + frame(`/thumbs/${c.slug}-light.webp`, "right:64px;top:75px;width:640px;height:480px") + brand,
}));
for (const set of JSON.parse(readFileSync("data/sets.json", "utf8")).filter((s) => wanted(`set-${s.slug}`))) {
  const at = ["right:200px;top:60px;width:470px;height:352px", "right:56px;top:300px;width:330px;height:247px", "right:440px;top:386px;width:240px;height:180px"];
  pages.push({ name: `set-${set.slug}`, html: words(set.title, `${set.items.length} React components, one command`, 66) + set.cover.map((slug, i) => frame(`/thumbs/${slug}-light.webp`, at[i])).join("") + brand });
}
for (const { id, title, kind } of shaders.filter((s) => wanted(`shader-${s.id}`)))
  pages.push({ name: `shader-${id}`, quality: 78, html: words(title, up(kind), 72) + frame(`/shaders/${id}.webp`, "right:64px;top:75px;width:640px;height:480px") + brand });
if (wanted("shaders")) {
  const at = { crystal: [500, 96, 430], prism: [962, -16, 290], satin: [500, -262, 430], halftone: [962, 234, 290], "ink-flow": [500, 452, 430], water: [962, 484, 290] };
  const frames = Object.entries(at).map(([id, [left, top, width]]) => frame(`/shaders/${id}.webp`, `left:${left}px;top:${top}px;width:${width}px;height:${width * 0.75}px`));
  pages.push({ name: "shaders", html: words(`${shaders.length} shaders for React`, "Free, with every setting and all the code", 66) + frames.join("") + brand });
}
if (wanted("mixer")) {
  const steps = { "honey-1": [452, 44], "honey-2": [576, 144], honey: [700, 244] };
  const frames = Object.entries(steps).map(([id, [left, top]]) => frame(`/shaders/mix-${id}.webp`, `left:${left}px;top:${top}px;width:436px;height:327px`));
  pages.push({ name: "mixer", html: words("Shader Mixer", "Stack shaders like layers, take home one component", 72) + frames.join("") + brand });
}
if (wanted("site")) {
  const at = { "dither-sky": [500, -12, 430], "tear-ticket": [962, -58, 290], "image-accordion": [500, 298, 430], "stack-deck": [962, 328, 290], "studio-dashboard": [500, 582, 430] };
  const frames = Object.entries(at).map(([slug, [left, top, width]]) => {
    const { width: w, height: h } = wall.find((item) => item.slug === slug);
    return frame(`/thumbs/wall/${slug}-light.webp`, `left:${left}px;top:${top}px;width:${width}px;height:${(width * h) / w}px`);
  });
  pages.push({ name: "site", html: words("React components you can take home", "Free, for Tailwind CSS", 66) + frames.join("") + brand });
}

const browser = await chromium.launch();
const open = async (width, height) => {
  const page = await browser.newPage({ viewport: { width, height }, colorScheme: "light" });
  // Chỉ mượn font và màu của website. Để React chạy thì nó vẽ đè lên ảnh.
  await page.route("**/*", (route) => (route.request().resourceType() === "script" ? route.abort() : route.continue()));
  await page.goto(`${BASE}/docs`, { waitUntil: "load" });
  return page;
};
const show = async (page, html, background = "") => {
  await page.evaluate(([html, background]) => {
    document.body.innerHTML = `<div class="wall" style="position:fixed;inset:0;overflow:hidden;font-family:var(--font-sans);color:var(--foreground);${background}">${html}</div>`;
  }, [html, background]);
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((img) => img.decode())]));
};
await Promise.all(Array.from({ length: 4 }, async () => {
  const page = await open(1200, 630);
  for (let job; (job = pages.shift()); ) {
    await show(page, job.html);
    await page.screenshot({ path: `public/og/${job.name}.jpg`, type: "jpeg", quality: job.quality ?? 84 });
  }
  await page.close();
}));

// Favicon là chữ H của tên và chấm đỏ, dấu ấn của website.
if (wanted("icon")) {
  const page = await open(512, 512);
  await show(page, `<div style="position:absolute;inset:0;display:flex;align-items:baseline;justify-content:center;gap:18px;padding-top:56px;color:#fcfcfb;font-size:400px;line-height:1;font-weight:700;letter-spacing:-.04em">H<span style="width:96px;height:96px;margin-left:-6px;border-radius:50%;background:var(--dot)"></span></div>`, "background:#1a1815");
  await page.screenshot({ path: "app/apple-icon.png" });
  const round = ["-size", "512x512", "xc:none", "-fill", "white", "-draw", "roundrectangle 0,0 511,511 112,112"];
  execFileSync("convert", ["app/apple-icon.png", "(", ...round, ")", "-alpha", "set", "-compose", "DstIn", "-composite", "app/icon.png"]);
  execFileSync("convert", ["app/icon.png", "-define", "icon:auto-resize=48,32,16", "app/favicon.ico"]);
  execFileSync("mogrify", ["-resize", "192x192", "app/icon.png"]);
  execFileSync("mogrify", ["-resize", "180x180", "app/apple-icon.png"]);
}
await browser.close();
