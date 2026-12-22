// Chụp component khi đang tương tác. node scripts/act.mjs <file ra.png> <slug> '<js: async (page, snap) => {}>' [rộng] [cao] [theme]
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";

const [out, slug, code, width = 900, height = 600, theme = "light"] = process.argv.slice(2);
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: +width, height: +height }, hasTouch: code.includes("touch") });
page.on("pageerror", (e) => console.log("LỖI", e.message.slice(0, 300)));
page.on("console", (m) => m.type() === "error" && console.log("console:", m.text().slice(0, 300)));
await page.goto(`${process.env.BASE ?? "http://localhost:3100"}/preview/${slug}?theme=${theme}`, { waitUntil: "load" });
await page.waitForTimeout(500);
const dir = mkdtempSync(path.join(tmpdir(), "act-"));
const shots = [];
const snap = async (wait = 0) => {
  if (wait) await page.waitForTimeout(wait);
  shots.push(`${dir}/${String(shots.length).padStart(2, "0")}.png`);
  await page.screenshot({ path: shots.at(-1) });
};
await (0, eval)(`(${code})`)(page, snap);
await browser.close();
execFileSync("montage", [...shots, "-tile", `${Math.min(4, shots.length)}x`, "-geometry", `${shots.length > 1 ? Math.min(480, +width) : +width}x+4+4`, "-background", "#888", out]);
