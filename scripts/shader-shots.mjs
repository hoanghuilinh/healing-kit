// Chụp ảnh tĩnh cho khu Shaders: ảnh lưới (public/shaders), và ảnh mờ rất nhỏ hiện trước khi shader chạy (data/shaders/posters.json).
// node scripts/shader-shots.mjs [id...]   (BASE=http://localhost:3100, cần server đang chạy). Chụp xong thì chạy `npm run generate`.
// `mix-<id>` là một chồng có sẵn của Shader Mixer (data/mixes.json), `mixes` là tất cả các chồng đó.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp"; // đi kèm Next; `convert` trong máy chụp bỏ qua -quality với webp
import mixes from "../data/mixes.json" with { type: "json" };
import shaders from "../lib/generated/shaders.json" with { type: "json" };
import { GPU } from "./gpu.mjs";

const BASE = process.env.BASE ?? "http://localhost:3100";
const OUT = process.env.OUT ?? "public/shaders";
const POSTERS = "data/shaders/posters.json";
const only = process.argv.slice(2);
/** Chồng đầu tiên còn được chụp lúc mới có một lớp, hai lớp, để kể chuyện nó thành hình ra sao. */
const steps = [1, 2].map((n) => ({ id: `${mixes.start[0].id}-${n}`, mix: mixes.start[0].mix.replace(/^mix=([^&]+)/, (_, ids) => `mix=${ids.split(".").slice(0, n).join(".")}`) }));
const stacks = [...mixes.start, ...steps].map(({ id, mix }) => ({ id: `mix-${id}`, mix }));
const queue = [...shaders, ...stacks].filter(({ id, mix }) => !only.length || only.includes(id) || (mix && only.includes("mixes")));
/** Mực, khói cần thời gian để loang. Chuyển cảnh thì chụp lúc đang ở giữa chừng. */
const SPECIAL = JSON.parse(readFileSync("data/shaders/shots.json", "utf8"));
mkdirSync(`${OUT}/small`, { recursive: true });

const posters = existsSync(POSTERS) ? JSON.parse(readFileSync(POSTERS, "utf8")) : {};
const failed = [];
const webp = (raw, width, height, quality) => sharp(raw).resize(width, height, { fit: "fill" }).removeAlpha().webp({ quality, effort: 6 }).toBuffer();
/** Máy chụp không có camera thật, nên đưa cho trình duyệt một căn phòng. */
const room = path.join(tmpdir(), "kit-camera.mjpeg");
if (queue.some((s) => s.scene === "camera")) execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-loop", "1", "-i", "public/art/corner.webp", "-t", "2", "-r", "10", "-vf", "scale=1280:960", "-q:v", "3", room]);
const ARGS = [...GPU, "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-video-capture=${room}`];

/**
 * Máy chụp vẽ được vài khung mỗi giây, nên vệt mực hay vệt sáng đi theo con trỏ bị gãy khúc, không giống trên máy thật.
 * Có `frames` trong shots.json thì chạy bằng đồng hồ giả: mỗi khung đúng 1/60 giây, vẽ lâu bao nhiêu cũng được.
 */
const clock = () => {
  const [now, day, raf, caf] = [performance.now.bind(performance), Date.now.bind(Date), requestAnimationFrame.bind(window), cancelAnimationFrame.bind(window)];
  const queue = new Map();
  let at = null;
  let ids = 1e6;
  window.requestAnimationFrame = (run) => (at === null ? raf(run) : (queue.set(++ids, run), ids));
  window.cancelAnimationFrame = (id) => queue.delete(id) || caf(id);
  performance.now = () => at ?? now();
  Date.now = () => (at === null ? day() : 1.8e12 + Math.round(at));
  window.freeze = () => (at = 100_000);
  window.step = async (frames) => {
    while (frames--) {
      await new Promise(raf);
      at += 1000 / 60;
      const list = [...queue.values()];
      queue.clear();
      for (const run of list) run(at);
      await new Promise((done) => setTimeout(done));
    }
    await new Promise(raf);
  };
};

async function shoot(browser, { id, slug, src, scene, mix }) {
  const { wait = 1600, frames, props, code } = SPECIAL[id] ?? {};
  const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1.5 });
  const say = (text) => failed.push(`${id}: ${text.slice(0, 220)}`);
  page.on("pageerror", (error) => say(error.message));
  page.on("console", (message) => message.type() === "error" && say(message.text()));
  page.on("request", (request) => /shaders\.com/.test(request.url()) && say(`gọi ra ngoài ${request.url()}`));
  if (frames) await page.addInitScript(clock);
  try {
    await page.goto(`${BASE}/preview/${mix ? `mix?${mix}` : `shader?id=${id}`}`, { waitUntil: "load" });
    if (scene === "camera") await page.getByRole("button", { name: "Turn on the camera" }).click();
    else await page.locator(scene === "html" ? "canvas" : "[data-state=live]").first().waitFor({ timeout: 90_000 });
    const still = props ?? (scene === "cut" ? { progress: 0.46 } : null);
    if (still) await page.evaluate((next) => window.postMessage({ kit: "props", props: next }, location.origin), still);
    if (code) await new (Object.getPrototypeOf(async () => {}).constructor)("page", code)(page);
    if (frames) {
      await page.evaluate(() => (window.freeze(), window.postMessage({ kit: "replay" }, location.origin)));
      await page.waitForTimeout(700);
      await page.evaluate((n) => window.step(n), frames);
    } else await page.waitForTimeout(wait);
    const raw = `${OUT}/${id}.png`;
    await page.screenshot({ path: raw, timeout: 150_000 });
    // Ảnh nhiều chấm nhỏ rất khó nén: giảm chất lượng tới khi vừa phải, mắt không thấy khác.
    for (const quality of [80, 62, 46, 32]) {
      const picture = await webp(raw, 800, 600, quality);
      writeFileSync(`${OUT}/${id}.webp`, picture);
      if (picture.length < 110_000) break;
    }
    writeFileSync(`${OUT}/small/${id}.webp`, await webp(raw, 400, 300, 74));
    // Shader làm việc trên ảnh thì ảnh đó chính là thứ hiện trước. Shader tự vẽ thì cần một vệt màu.
    if (!src && !mix && scene !== "html") posters[slug] = `data:image/webp;base64,${(await webp(raw, 24, 18, 60)).toString("base64")}`;
    rmSync(raw);
  } catch (error) {
    say(error.message.split("\n")[0]);
  }
  await page.close();
}

const total = queue.length;
await Promise.all(Array.from({ length: Number(process.env.JOBS ?? 3) }, async () => {
  let browser = await chromium.launch({ args: ARGS });
  for (let job, done = 0; (job = queue.shift()); ) {
    await shoot(browser, job);
    // Card đồ hoạ giả lập giữ lại bộ nhớ của trang đã đóng.
    if (++done % 12 === 0) {
      await browser.close();
      browser = await chromium.launch({ args: ARGS });
      console.log(`còn ${queue.length}`);
    }
  }
  await browser.close();
}));
if (OUT === "public/shaders") writeFileSync(POSTERS, JSON.stringify(Object.fromEntries(Object.entries(posters).sort()), null, 2) + "\n");
console.log(`${total} shader${failed.length ? `, ${failed.length} lỗi\n- ${failed.join("\n- ")}` : ""}`);
