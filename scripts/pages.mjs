// Chụp trang website để tự soát. node scripts/pages.mjs <thư mục ra> <tên=đường dẫn>... [--full]
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
const [out, ...args] = process.argv.slice(2);
const full = args.includes("--full");
const BASE = process.env.BASE ?? "http://localhost:3100";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
await Promise.all(args.filter((a) => a.includes("=")).flatMap((arg) => {
  const [name, path] = [arg.slice(0, arg.indexOf("=")), arg.slice(arg.indexOf("=") + 1)];
  return [[1280, 800], [375, 740]].flatMap(([width, height]) => ["light", "dark"].map(async (colorScheme) => {
    const page = await browser.newPage({ viewport: { width, height }, colorScheme });
    page.on("pageerror", (e) => console.log(name, width, "LỖI", e.message.slice(0, 300)));
    page.on("console", (m) => m.type() === "error" && console.log(name, width, "console:", m.text().slice(0, 300)));
    await page.goto(BASE + path, { waitUntil: "load" });
    await page.waitForTimeout(3500);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (over > 0) console.log(name, width, "tràn ngang", over);
    if (full) {
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += height) { await page.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y); await page.waitForTimeout(120); }
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    }
    await page.screenshot({ path: `${out}/${name}-${width}-${colorScheme}.png`, fullPage: full });
    await page.close();
  }));
}));
await browser.close();
