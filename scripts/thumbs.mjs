// Chụp ảnh tĩnh cho lưới và cho bức tường trang chủ. Cần server đang chạy.
// node scripts/thumbs.mjs [slug...]   (BASE=http://localhost:3100)
import { mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { chromium } from "@playwright/test";
import catalog from "../lib/generated/catalog.json" with { type: "json" };
import wall from "../data/wall.json" with { type: "json" };
import { GPU } from "./gpu.mjs";

const BASE = process.env.BASE ?? "http://localhost:3100";
const only = process.argv.slice(2);
const jobs = [
  ...catalog.map((c) => ({ slug: c.slug, engine: c.engine, width: c.tile, height: c.tile * 0.75, dir: "public/thumbs" })),
  ...wall.map((w) => ({ ...w, dir: "public/thumbs/wall" })),
]
  .filter((job) => !only.length || only.includes(job.slug))
  .flatMap((job) => ["light", "dark"].map((theme) => ({ ...job, theme })));
// Component cần bấm hoặc cần thêm thời gian mới lộ ra điều đáng xem.
// `dots`: hình bằng chấm vuông, ít màu. Chụp đúng cỡ và nén không mất dữ liệu thì vừa nét vừa nhẹ hơn mười lần nén thường.
// `tap`: chạm một điểm, `path`: nhấn rồi kéo qua các điểm và giữ tay. Toạ độ tính theo phần của khung, từ 0 tới 1.
// `now`: giờ của máy, cho component nói theo giờ thật.
const SPECIAL = { "take-it-back": { press: "button:has-text('Send to everyone')", wait: 1500 }, "page-turner": { drag: ["[data-edge='1']", -330, -70], wait: 500 }, "in-the-room": { wait: 2600 }, "rare-find": { hover: "h2:text('First Flower'), h3:text('First Flower')", at: { x: 70, y: -210 }, wait: 1600 }, "plugged-in": { wait: 2400 }, "fill-down": { drag: ["[data-corner]", -30, 205], wait: 300 }, "deep-end": { scroll: 400, wait: 900 }, "by-candlelight": { wait: 700 }, "keep-the-receipt": { wait: 5200 }, "who-said-what": { press: "[data-at]:nth-of-type(9)", wait: 1400 }, "before-i-begin": { press: "[aria-label^='What is the trip for']", wait: 500 }, "any-time-but-monday": { wait: 700 }, "shader-cut": { props: { src: "/art/tide.webp", to: "/art/dunes.webp", progress: 0.46 }, press: "button:has-text('Circle')", wait: 2000 }, "cover-for-me": { hover: "button[aria-label='Ask Priya']", wait: 500 }, "by-heart": { press: ["Show the answer", "Got it", "Show the answer", "Got it", "Show the answer", "Not yet", "Show the answer", "Got it"].map((name) => `button:has-text('${name}')`), between: 330 }, "mother-tongue": { press: "button:has-text('English')", hover: "[role=option]:nth-child(3)", wait: 1200 }, "rise-and-shine": { drag: ["text=Pull to come in", 0, 130], wait: 500 }, "by-the-yard": { wait: 3200 }, "round-here": { now: "2026-12-23T13:40:00Z", wait: 600 }, "short-work": { drag: ["li:nth-child(2)", -190, 0], pause: 1200, wait: 600 }, "fresh-linen": { wait: 3000 }, "fresh-catch": { drag: ["[data-part=head] h2", 0, 160], wait: 700 }, "lend-an-ear": { now: "2027-03-10T14:20:00Z", wait: 1500 }, "some-slack": { drag: ["[data-bar=engine]", 150, 0], wait: 500 }, "wander-off": { props: { drift: 0 }, hover: "button[aria-label^='Slack tide']", wait: 700 }, "fine-tune": { drag: ["div:has(> span > [role=spinbutton])", 24, 0], wait: 300 }, "in-other-words": { drag: ["[role=group] .touch-none", 80, -80], wait: 650 }, "rubber-stamp": { props: { value: { x: 72, y: 82, turn: -8, seed: 4211 } }, wait: 1800 }, "step-back": { scroll: 1560, wait: 900 }, "quick-flick": { press: "button:has(img[src*=vase])", hover: "[role=menuitem]:nth-of-type(2)", wait: 1200 }, "first-snow": { wait: 4000 }, "open-late": { wait: 2600 }, "keep-count": { wait: 4600 }, "think-twice": { press: "li button", hover: "[data-act]", wait: 1300 }, "still-up": { hover: "section ul", at: { x: 549, y: 100 }, wait: 1200 }, "two-minds": { press: [":nth-match(button:has-text('Keep all of it'), 2)", ":nth-match(label, 3)"], wait: 1000 }, "pecking-order": { drag: ["li[data-row=fence] [data-grip]", 6, -198], wait: 700 }, "look-outside": { hover: "section .touch-pan-y", at: { x: 172, y: 60 }, wait: 2600 }, "pool-light": { wait: 3000 }, "resume-page": { press: "button:has-text('Moving lights')", wait: 900 }, "product-page": { now: "2026-12-10T09:00:00Z" }, "all-around": { wait: 3600 }, "life-size": { press: "text=Bank card", wait: 700 }, "save-the-date": { now: "2026-12-10T09:00:00Z", press: "button", wait: 3200 }, "good-seats": { press: "text=Best ones left", wait: 900 }, "show-of-hands": { press: "text=When everyone has gone home", wait: 2400 }, "loose-letters": { props: { gravity: 0.2 }, press: "button" }, "open-hours": { now: "2026-06-04T09:20:00Z", wait: 1500 }, "long-distance": { now: "2026-06-04T02:10:00Z", wait: 1500 }, "quick-word": { press: ["text=Feedback", "text=Point at it"], tap: ["text=25:10", 0.5, 0.5] }, "look-closer": { wait: 3600 }, "frame-by-frame": { scroll: 1230, wait: 2200 }, "cheat-sheet": { press: "button" }, "change-hats": { press: "button" }, "call-by-name": { fill: "@Ana Lima the neck came out thinner than the drawing. Could you ask ", key: "@", wait: 600 }, "paint-and-ask": { tap: ["[role=group]", 0.72, 0.22], wait: 900 }, "lucky-coin": { path: ["canvas", [[0.06, 0.26], [0.7, 0.16], [0.1, 0.46], [0.66, 0.4]]], wait: 160 }, "good-company": { hover: "[aria-label='Old Harbour']", wait: 700 }, "pass-it-on": { press: "button" }, "card-on-file": { fill: "5555 5555 5555 4444", wait: 500 }, "story-time": { wait: 1400 }, "dry-run": { wait: 7600 }, "curtain-call": { wait: 3000 }, "loose-ink": { wait: 2600 }, "quicksilver": { hover: "button", at: { x: 70, y: 26 }, wait: 700 }, "radio-check": { hover: "h2 > span", wait: 330 }, "out-of-step": { props: { settle: 9000 }, scroll: 430, wait: 200 }, "heads-up": { drag: ["[aria-label='Peel it off']", -300, 0], wait: 200 }, "small-island": { press: ["text=Start 2:00", "[data-pill]"] }, "finish-my-line": { wait: 900 }, "river-delta": { wait: 900 }, "small-world": { press: "text=Ama", wait: 2600 }, "low-tide": { scroll: 330, wait: 900 }, "way-up": { scroll: 900, wait: 500 }, "whole-wall": { press: "button", wait: 1200 }, "arms-reach": { press: "[aria-haspopup=menu]", wait: 500 }, "fine-sand": { hover: "h2", at: { x: 330, y: 60 }, wait: 3000 }, "postmarked": { fill: "mai@example.com", key: "Enter", wait: 1600 }, "four-takes": { wait: 2300 }, "room-left": { press: "[aria-haspopup=dialog]" }, "quiet-dial": { wait: 1200 }, "sift-through": { press: "input" }, "dither-sky": { dots: true }, "inbox-page": { press: "[data-row=chairs]" }, "small-print": { press: "[aria-expanded]" }, "lamp-lit": { hover: "li:nth-child(2)", at: { x: 60, y: 175 }, wait: 700 }, "slide-tray": { press: "[aria-label='Next slide']" }, "rainy-pane": { wait: 2500 }, "full-plate": { press: "[role=combobox]" }, "right-size": { press: "button" }, "write-over": { hover: "textarea" }, "small-cinema": { press: "[aria-label=Captions]" }, "way-back": { press: "[aria-label='Inside Rivers']" }, "face-stack": { hover: "button", wait: 600 }, "nothing-yet": { hover: "button", wait: 700 }, "pull-near": { hover: "a", at: { x: 190, y: 70 }, wait: 700 }, "peek-sheet": { press: "button" }, "steady-stream": { wait: 3500 }, "thinking-steps": { wait: 1500 }, "open-wide": { scroll: 500, wait: 300 }, "route-line": { scroll: 330, wait: 1200 }, "portfolio-page": { scroll: 330, wait: 300 }, "save-status": { fill: "Bread: the dark rye, sliced.\nAsk Hạnh about the long table.\nTwo candles, one spare.", wait: 2800 }, "glide-tooltip": { hover: "[aria-label='Highlight in yellow']", wait: 900 }, "source-notes": { hover: "[aria-label^='Source 1']", wait: 700 }, "ledger-table": { press: ["[aria-label='Pick Oak shelves']", "[aria-label='Pick Café counter']"] }, "voice-pebble": { wait: 1900 }, "mega-nav": { press: "button" }, "word-of-mouth": { press: "[aria-pressed=false]" }, "sign-off": { hover: "footer [aria-hidden] > span > span:nth-child(3)", wait: 700 }, "unfold-card": { drag: ["button", 0, 215] }, "turn-over": { drag: ["img", -95, 0], wait: 200 }, "wave-player": { press: "[role=slider]" }, "near-hand": { press: "li:nth-child(2) button", wait: 500 }, "slide-over": { drag: ["button", 170, 0], wait: 100 }, "link-peek": { hover: "a", wait: 900 }, "ask-first": { wait: 900 }, "pile-up": { scroll: 620, wait: 300 }, "strong-word": { press: "text=Write one for me" }, "signed-here": { sign: true, wait: 1400 }, "still-water": { hover: "h2", at: { x: 520, y: 20 }, wait: 1300 }, "second-draft": { wait: 3700 }, "open-hand": { hover: "[aria-label='Stone river']", wait: 600 }, "first-steps": { press: "[aria-label='Done: Add a photo of the table']" }, "follow-through": { press: "button", wait: 0 }, "small-cheer": { press: ["button", "button", "button", "button", "button"] }, "needle-field": { hover: "h2", at: { x: -90, y: -70 }, wait: 900 } };
for (const dir of ["public/thumbs/small", "public/thumbs/wall/small"]) mkdirSync(dir, { recursive: true });

const browser = await chromium.launch();
const drawn = jobs.some((job) => job.engine === "webgpu") && (await chromium.launch({ args: GPU }));
async function shoot({ slug, engine, width, height, dir, theme }) {
  const page = await (engine === "webgpu" ? drawn : browser).newPage({ viewport: { width, height }, deviceScaleFactor: SPECIAL[slug]?.dots ? 1 : 1000 / width });
  if (SPECIAL[slug]?.now) await page.clock.setFixedTime(SPECIAL[slug].now);
  await page.goto(`${BASE}/preview/${slug}?${SPECIAL[slug]?.press || SPECIAL[slug]?.scroll || SPECIAL[slug]?.hover || SPECIAL[slug]?.drag || SPECIAL[slug]?.sign || SPECIAL[slug]?.key || SPECIAL[slug]?.tap || SPECIAL[slug]?.path ? "" : "tile&"}theme=${theme}`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  if (engine === "webgpu") await page.locator("[data-state=live]").first().waitFor({ timeout: 60_000 });
  const { props, press, hover, at, drag, sign, scroll, fill, key, tap, path, pause = 0, wait = 0, between = 0 } = SPECIAL[slug] ?? {};
  await page.waitForTimeout(800 + pause); // trước khi ô tự cuộn, sau khi hiệu ứng vào đã yên
  if (props) {
    await page.evaluate((next) => window.postMessage({ kit: "props", props: next }, location.origin), props);
    await page.waitForTimeout(300);
  }
  if (scroll) await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), scroll);
  if (fill) await page.locator("textarea, input").first().fill(fill);
  if (key) await page.keyboard.press(key);
  for (const one of [press ?? []].flat()) {
    await page.locator(one).first().click();
    if (between) await page.waitForTimeout(between); // có nút cố ý bỏ qua cú bấm quá liền tay
  }
  if (hover) await page.locator(hover).first().hover();
  if (at) {
    const box = await page.locator(hover).first().boundingBox();
    await page.mouse.move(box.x + at.x, box.y + at.y);
  }
  if (tap) {
    const box = await page.locator(tap[0]).first().boundingBox();
    await page.mouse.click(box.x + box.width * tap[1], box.y + box.height * tap[2]);
  }
  if (path) {
    const box = await page.locator(path[0]).first().boundingBox();
    const [first, ...rest] = path[1].map(([x, y]) => [box.x + box.width * x, box.y + box.height * y]);
    await page.mouse.move(...first);
    await page.mouse.down();
    for (const one of rest) await page.mouse.move(...one, { steps: 14 });
  }
  if (sign) {
    const box = await page.locator("svg[role=img]").first().boundingBox();
    const at = (t) => [box.x + box.width * (0.09 + t * 0.7), box.y + box.height * (0.56 - Math.sin(t * 15) * 0.3 * (1 - t * 0.6) - t * 0.06 + Math.cos(t * 33) * 0.08)];
    await page.mouse.move(...at(0));
    await page.mouse.down();
    for (let i = 1; i <= 80; i++) await page.mouse.move(...at(i / 80));
    await page.mouse.up();
  }
  if (drag) {
    const box = await page.locator(drag[0]).first().boundingBox();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down(); // giữ nguyên tay khi chụp
    await page.mouse.move(x + drag[1], y + drag[2], { steps: 12 });
  }
  await page.waitForTimeout(press ? Math.max(1000, wait) : wait);
  const file = `${dir}/${slug}-${theme}`;
  await page.screenshot({ path: `${file}.png` });
  if (SPECIAL[slug]?.dots) for (const out of [`${file}.webp`, `${dir}/small/${slug}-${theme}.webp`]) execFileSync("convert", [`${file}.png`, "-define", "webp:lossless=true", "-define", "webp:method=6", out]);
  else {
    execFileSync("convert", [`${file}.png`, "-quality", "80", "-define", "webp:method=6", `${file}.webp`]);
    execFileSync("convert", [`${file}.png`, "-resize", "640x", "-quality", "78", "-define", "webp:method=6", `${dir}/small/${slug}-${theme}.webp`]);
  }
  execFileSync("rm", [`${file}.png`]);
  await page.close();
}
const queue = [...jobs];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let job; (job = queue.shift()); ) await shoot(job);
}));
await browser.close();
if (drawn) await drawn.close();
console.log(`${jobs.length} ảnh`);
