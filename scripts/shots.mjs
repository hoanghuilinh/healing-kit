// Chụp component để tự xem bằng mắt. Cần server đang chạy.
// node scripts/shots.mjs <thư mục ra> [--frames] [slug...]  (BASE=http://localhost:3100)
import { mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { chromium } from "@playwright/test";

const [out, ...rest] = process.argv.slice(2);
const frames = rest.includes("--frames");
const BASE = process.env.BASE ?? "http://localhost:3100";
const { default: catalog } = await import("../lib/generated/catalog.json", { with: { type: "json" } });
const slugs = rest.filter((a) => !a.startsWith("--"));
const list = slugs.length ? slugs : catalog.map((c) => c.slug);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

async function sheet(slug) {
  const files = [];
  await Promise.all(
    (frames ? [[1000, 600, "light"]] : [[1100, 700, "light"], [1100, 700, "dark"], [375, 700, "light"], [375, 700, "dark"]]).map(async ([width, height, theme]) => {
      const page = await browser.newPage({ viewport: { width, height } });
      page.on("pageerror", (e) => console.log(slug, "LỖI", e.message.slice(0, 200)));
      page.on("console", (m) => m.type() === "error" && console.log(slug, "console:", m.text().slice(0, 300)));
      await page.goto(`${BASE}/preview/${slug}?theme=${theme}`, { waitUntil: "load" });
      if (frames) {
        for (let i = 0; i < 8; i++) {
          const f = `${out}/${slug}-f${i}.png`;
          await page.screenshot({ path: f });
          files.push(f);
          await page.waitForTimeout(250);
        }
      } else {
        await page.waitForTimeout(1800);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (over > 0) console.log(slug, width, "tràn ngang", over);
        const f = `${out}/${slug}-${width}-${theme}.png`;
        await page.screenshot({ path: f });
        files.push(f);
      }
      await page.close();
    }),
  );
  files.sort();
  execFileSync("convert", [...files, "-resize", "x480", "-bordercolor", "#888", "-border", "4", "+append", `${out}/${slug}.png`]);
}
for (let i = 0; i < list.length; i += 3) await Promise.all(list.slice(i, i + 3).map(sheet));
await browser.close();
