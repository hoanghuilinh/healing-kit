// Tạo đoạn nhạc ngắn cho demo của Wave Player: tiếng dây gảy tổng hợp, không dùng nhạc của ai.
// Chạy: node scripts/make-sound.mjs. Cần ffmpeg. File ra public/art/rain-on-tin.mp3, commit cùng PR.
import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";

const RATE = 32000;
const SECONDS = 26;
const out = new Float32Array(RATE * SECONDS);
let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

/** Dây gảy kiểu Karplus-Strong: tiếng ồn ngắn chạy vòng và tối dần. */
function pluck(at, note, loud, soft = 0.996) {
  const size = Math.round(RATE / (440 * 2 ** ((note - 69) / 12)));
  let line = Float32Array.from({ length: size }, random);
  for (let pass = 0; pass < 2; pass++) line = line.map((v, i) => (v + line[(i + 1) % size]) / 2);
  const start = Math.round(at * RATE);
  for (let i = 0; i < RATE * 3.2 && start + i < out.length; i++) {
    const k = i % size;
    out[start + i] += line[k] * loud;
    line[k] = ((line[k] + line[(k + 1) % size]) / 2) * soft;
  }
}

const BEAT = 0.42;
const chords = [[45, 60, 64, 67, 71], [41, 57, 60, 64, 69], [48, 60, 64, 67, 72], [43, 59, 62, 67, 71]];
for (let bar = 0; bar < 14; bar++) {
  const [bass, ...tones] = chords[bar % 4];
  // Mở nhỏ, dày dần ở giữa rồi thưa ra, để hình sóng có dáng.
  const swell = 0.35 + 0.65 * Math.sin((Math.PI * (bar + 0.6)) / 14.6);
  pluck(bar * 4 * BEAT, bass, 0.5 * swell, 0.998);
  for (let step = 0; step < 8; step++) {
    if (swell < 0.6 && step % 2) continue;
    if (bar % 4 === 3 && step > 5) continue;
    const jitter = random() * 0.008 + 0.01;
    pluck((bar * 4 + step / 2) * BEAT + jitter, tones[[0, 2, 1, 3, 2, 1, 3, 0][step]] + (bar > 6 && step === 3 ? 12 : 0), (0.24 + 0.16 * (step % 4 === 0)) * swell);
  }
}
let peak = 0;
for (const v of out) peak = Math.max(peak, Math.abs(v));
const pcm = Buffer.alloc(out.length * 2);
out.forEach((v, i) => pcm.writeInt16LE(Math.round((v / peak) * 0.86 * Math.min(1, (out.length - i) / RATE / 1.5) * 32767), i * 2));
const raw = "public/art/rain-on-tin.raw";
writeFileSync(raw, pcm);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "s16le", "-ar", String(RATE), "-ac", "1", "-i", raw, "-af", "aecho=0.8:0.6:55|90:0.25|0.18", "-b:a", "56k", "public/art/rain-on-tin.mp3"]);
rmSync(raw);
