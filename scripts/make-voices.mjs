// Giọng ngân nga cho demo của Who Said What: tổng hợp bằng dây thanh và khoang miệng giả lập, không phải giọng của ai.
// Đọc lời và giờ ngay trong demo.tsx để tiếng khớp từng chữ. Chạy: node scripts/make-voices.mjs. Cần ffmpeg.
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";

const RATE = 22050;
const demo = readFileSync("registry/kit/who-said-what/demo.tsx", "utf8");
const lines = [...demo.matchAll(/\{ who: "(.+?)", at: ([\d.]+), until: ([\d.]+), text: "(.+?)"/g)].map(([, who, at, until, text]) => ({ who, at: +at, until: +until, text }));
const seconds = +demo.match(/length=\{(\d+)\}/)[1];
const VOICES = { Ama: { pitch: 198, size: 1.13, breath: 0.05 }, Jonas: { pitch: 104, size: 0.93, breath: 0.03 }, Mika: { pitch: 152, size: 1.04, breath: 0.07 } };
/** Ba khoang cộng hưởng đầu của từng nguyên âm, tính bằng Hz. */
const VOWELS = { a: [730, 1150, 2440], e: [530, 1800, 2480], i: [310, 2200, 2950], o: [540, 900, 2400], u: [340, 950, 2250], y: [330, 2100, 2800] };
const out = new Float32Array(RATE * seconds);
let seed = 11;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

/** Một chữ thành các mẩu: nguyên âm ngân, phụ âm xì, bật hoặc ngậm môi. */
function pieces(word) {
  let bare = word.toLowerCase().replace(/[^a-z]/g, "");
  if (/[^aeiouy]e$/.test(bare) && /[aeiouy].*e$/.test(bare)) bare = bare.slice(0, -1);
  return (bare.match(/[aeiouy]+|sh|ch|th|[^aeiouy]/g) ?? []).map((bit) => {
    if (/[aeiouy]/.test(bit)) return { kind: "vowel", from: VOWELS[bit[0]], to: VOWELS[bit.at(-1)], long: 1.5 };
    if (/^(s|sh|ch|z|c|x|f|th)$/.test(bit)) return { kind: "hiss", high: bit === "f" || bit === "th" ? 0.25 : 0.8, long: 0.6 };
    if (/[tkpq]/.test(bit)) return { kind: "pop", long: 0.45 };
    if (/[mn]/.test(bit)) return { kind: "hum", from: [260, 1200, 2300], to: [260, 1200, 2300], long: 0.6 };
    if (bit === "h") return { kind: "hiss", high: 0.12, long: 0.35 };
    return { kind: "soft", from: [380, 1100, 2300], to: [420, 1300, 2400], long: 0.45 };
  });
}

for (const line of lines) {
  const voice = VOICES[line.who];
  const words = line.text.split(" ");
  const weights = words.map((word) => word.length + 1 + (/[,.?!;:]$/.test(word) ? 3 : 0));
  const all = weights.reduce((sum, one) => sum + one, 0);
  const asks = line.text.includes("?");
  let [before, phase, low, last] = [0, 0, 0, 0];
  const mouth = [500, 1500, 2500].map((at) => ({ at, a: 0, b: 0 }));
  words.forEach((word, w) => {
    const from = line.at + ((line.until - line.at) * before) / all;
    const long = ((line.until - line.at) * word.length) / all;
    before += weights[w];
    const bits = pieces(word);
    const sum = bits.reduce((total, bit) => total + bit.long, 0);
    // Giọng đi xuống dần trong câu, nhấn ở chữ dài, và lên ở cuối câu hỏi.
    const way = w / words.length;
    const ends = /[?]$/.test(word) || (asks && w === words.length - 1);
    const stress = word.length > 4 ? 1.13 + random() * 0.05 : 0.98 + random() * 0.05;
    let start = Math.round(from * RATE);
    bits.forEach((bit, b) => {
      const size = Math.round((long * RATE * bit.long) / sum);
      for (let i = 0; i < size && start + i < out.length; i++) {
        const t = i / size;
        const pitch = voice.pitch * (1.1 - way * 0.2) * (1 + (stress - 1) * Math.sin(Math.PI * Math.min(1, (b + t) / bits.length))) * (ends ? 1 + 0.35 * ((b + t) / bits.length) : 1) * (1 + 0.012 * Math.sin((start + i) / 640));
        phase = (phase + pitch / RATE) % 1;
        // Dây thanh mở ra chậm và khép lại nhanh.
        const pulse = phase < 0.6 ? Math.sin((Math.PI * phase) / 0.6) ** 2 : phase < 0.72 ? -(phase - 0.6) * 5 : 0;
        const noise = random();
        const edge = Math.min(1, i / (RATE * 0.012), (size - i) / (RATE * 0.012));
        let source = 0;
        if (bit.kind === "vowel") source = (pulse + noise * voice.breath) * Math.min(1, 0.55 + Math.sin(Math.PI * t) * 0.6);
        else if (bit.kind === "hum") source = pulse * 0.45;
        else if (bit.kind === "soft") source = pulse * 0.5;
        const target = bit.from ? bit.from.map((f, k) => (f + (bit.to[k] - f) * t) * voice.size) : null;
        let sound = source;
        mouth.forEach((room, k) => {
          if (target) room.at += (target[k] - room.at) * 0.0035;
          const wide = [80, 110, 170][k];
          const r = Math.exp((-Math.PI * wide) / RATE);
          const c = 2 * r * Math.cos((2 * Math.PI * room.at) / RATE);
          const y = (1 - c + r * r) * sound + c * room.a - r * r * room.b;
          room.b = room.a;
          room.a = y;
          sound = y;
        });
        // Tiếng xì là tiếng ồn đã lọc bớt phần trầm.
        low += (noise - low) * 0.45;
        if (bit.kind === "hiss") sound = sound * 0.3 + (noise - low) * bit.high * 0.075 * edge;
        if (bit.kind === "pop") sound = sound * 0.3 + (t > 0.55 && t < 0.8 ? (noise - low * 0.5) * 0.09 : 0);
        last += (sound - last) * 0.8;
        out[start + i] += last * (bit.kind === "vowel" ? 1 : 0.8);
      }
      start += size;
    });
  });
}
let peak = 0;
for (const v of out) peak = Math.max(peak, Math.abs(v));
const pcm = Buffer.alloc(out.length * 2);
out.forEach((v, i) => pcm.writeInt16LE(Math.round(Math.tanh((v / peak) * 1.8) * 0.8 * 32767), i * 2));
const raw = "public/art/monday-meeting.raw";
writeFileSync(raw, pcm);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "s16le", "-ar", String(RATE), "-ac", "1", "-i", raw, "-af", "highpass=f=90,lowpass=f=7000,aecho=0.9:0.5:23|37:0.18|0.12", "-b:a", "40k", "public/art/monday-meeting.mp3"]);
rmSync(raw);
