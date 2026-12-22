// Chụp ảnh tĩnh cho lưới và cho bức tường trang chủ. Cần server đang chạy.
// node scripts/thumbs.mjs [slug...]   (BASE=http://localhost:3100)
import { mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { chromium } from "@playwright/test";
import catalog from "../lib/generated/catalog.json" with { type: "json" };
import wall from "../data/wall.json" with { type: "json" };

const BASE = process.env.BASE ?? "http://localhost:3100";
const only = process.argv.slice(2);
const jobs = [
  ...catalog.map((c) => ({ slug: c.slug, width: c.tile, height: c.tile * 0.75, dir: "public/thumbs" })),
  ...wall.map((w) => ({ ...w, dir: "public/thumbs/wall" })),
]
  .filter((job) => !only.length || only.includes(job.slug))
  .flatMap((job) => ["light", "dark"].map((theme) => ({ ...job, theme })));
// Component cần bấm hoặc cần thêm thời gian mới lộ ra điều đáng xem.
const SPECIAL = { "peek-sheet": { press: "button" }, "steady-stream": { wait: 3500 }, "thinking-steps": { wait: 1500 } };
for (const dir of ["public/thumbs/small", "public/thumbs/wall/small"]) mkdirSync(dir, { recursive: true });

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
async function shoot({ slug, width, height, dir, theme }) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1000 / width });
  await page.goto(`${BASE}/preview/${slug}?${SPECIAL[slug]?.press ? "" : "tile&"}theme=${theme}`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800); // trước khi ô tự cuộn, sau khi hiệu ứng vào đã yên
  const { press, wait = 0 } = SPECIAL[slug] ?? {};
  if (press) await page.locator(press).first().click();
  await page.waitForTimeout(press ? 700 : wait);
  const file = `${dir}/${slug}-${theme}`;
  await page.screenshot({ path: `${file}.png` });
  execFileSync("convert", [`${file}.png`, "-quality", "80", "-define", "webp:method=6", `${file}.webp`]);
  execFileSync("convert", [`${file}.png`, "-resize", "640x", "-quality", "78", "-define", "webp:method=6", `${dir}/small/${slug}-${theme}.webp`]);
  execFileSync("rm", [`${file}.png`]);
  await page.close();
}
const queue = [...jobs];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let job; (job = queue.shift()); ) await shoot(job);
}));
await browser.close();
console.log(`${jobs.length} ảnh`);
