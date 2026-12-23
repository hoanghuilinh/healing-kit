// Dựng phim cho component từ một shader, không mượn phim của ai. Cần ffmpeg.
// node scripts/make-film.mjs lamp            dựng cả phim vào public/art/lamp.{webm,mp4,webp}
// node scripts/make-film.mjs lamp 0.3 0.8    chỉ vẽ thử vài khung (từ 0 tới 1) vào thư mục tạm, để xem trước khi dựng
// node scripts/make-film.mjs corner --still=2000x1500    một tấm ảnh tĩnh, ra public/art/corner.webp (thêm --try: chỉ vẽ thử, không khử răng cưa)
// Shader có nhiều kiểu thì đặt bằng --V=1 --K=2..., tên file ra bằng --as=radio-sage, cỡ phim bằng --size=960x720, một vòng xoay kín bằng --loop=72, độ nén webm bằng --crf=34, độ nén ảnh tĩnh bằng --q=74
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";

const flags = process.argv.slice(2).filter((one) => one.startsWith("--"));
const [name, ...tries] = process.argv.slice(2).filter((one) => !one.startsWith("--"));
const still = flags.find((one) => one.startsWith("--still="))?.slice(8).split("x").map(Number);
const draft = flags.includes("--try");
if (still) tries.splice(1);
if (still && !tries.length) tries.push(0);
const pair = (flag) => flags.find((one) => one.startsWith(`--${flag}=`))?.slice(flag.length + 3);
const as = pair("as") ?? name;
const [W, H] = still ?? pair("size")?.split("x").map(Number) ?? [1280, 800];
const loop = Number(pair("loop") ?? 0);
const [FRAMES, FPS] = [loop || 150, 30];
const knobs = flags.flatMap((one) => (/^--([A-Z])=(.+)$/.exec(one) ? [[one[2], Number(one.slice(4))]] : []));
const dir = mkdtempSync(path.join(tmpdir(), `film-${name}-`));
const times = tries.length ? tries.map(Number) : Array.from({ length: FRAMES }, (_, i) => i / (loop || FRAMES - 1));

const browser = await chromium.launch();
const page = await browser.newPage();
const problem = await page.evaluate(
  ([w, h, smooth, fragment, knobs]) => {
    const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true });
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}"], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return gl.getShaderInfoLog(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(gl.getUniformLocation(program, "R"), w, h);
    gl.uniform1f(gl.getUniformLocation(program, "AA"), smooth);
    for (const [knob, value] of knobs) gl.uniform1f(gl.getUniformLocation(program, knob), value);
    const at = gl.getUniformLocation(program, "T");
    gl.enable(gl.SCISSOR_TEST);
    window.frame = (time) => {
      gl.uniform1f(at, time);
      // Vẽ từng ô nhỏ: cả khung một lần thì máy không có card đồ hoạ sẽ bị trình duyệt ngắt giữa chừng.
      for (let y = 0; y < h; y += 100)
        for (let x = 0; x < w; x += 200) {
          gl.scissor(x, y, 200, 100);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.finish();
        }
      return canvas.toDataURL("image/png");
    };
  },
  [W, H, draft ? 1 : 4, readFileSync(path.join(import.meta.dirname, `films/${name}.glsl`), "utf8"), knobs],
);
if (problem) throw new Error(problem);
for (const [i, time] of times.entries()) writeFileSync(`${dir}/${String(i).padStart(4, "0")}.png`, Buffer.from((await page.evaluate((t) => window.frame(t), time)).split(",")[1], "base64"));
await browser.close();

if (still && !draft) {
  execFileSync("convert", [`${dir}/0000.png`, "-quality", pair("q") ?? "86", path.join(import.meta.dirname, `../public/art/${as}.webp`)]);
  rmSync(dir, { recursive: true });
  console.log(`Xem public/art/${as}.webp`);
} else if (tries.length) console.log(dir);
else {
  const out = path.join(import.meta.dirname, `../public/art/${as}`);
  const encode = (...args) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", `${dir}/%04d.png`, "-pix_fmt", "yuv420p", "-an", ...args]);
  // Cứ 5, 6 khung có một khung đủ (-g). Tua tới đâu cũng chỉ phải giải mã vài khung, nên phim theo kịp tay cuộn.
  encode("-c:v", "libvpx-vp9", "-crf", pair("crf") ?? "27", "-b:v", "0", "-g", "6", "-keyint_min", "6", "-auto-alt-ref", "0", "-lag-in-frames", "0", "-row-mt", "1", `${out}.webm`);
  encode("-c:v", "libx264", "-preset", "slow", "-crf", "23", "-g", "5", "-bf", "0", "-movflags", "+faststart", `${out}.mp4`);
  execFileSync("convert", [`${dir}/0000.png`, "-quality", "84", `${out}.webp`]);
  rmSync(dir, { recursive: true });
  console.log(`${times.length} khung, xem public/art/${as}.*`);
}
