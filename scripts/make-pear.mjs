// Dựng quả lê mẫu cho những shader nhận file 3D, để thử được trước khi có file của mình. Hình bằng toán, không dùng model của ai.
// Chạy: node scripts/make-pear.mjs [file ra] [độ mịn]. Ra public/art/pear.glb, commit cùng PR.
import { writeFileSync } from "node:fs";

const [, , out = "public/art/pear.glb", fine = "54"] = process.argv;
const len = (...v) => Math.hypot(...v);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
/** Đoạn tròn đầu, to dần từ r1 sang r2. */
const rod = (p, a, b, r1, r2) => { const ab = b.map((n, i) => n - a[i]), ap = p.map((n, i) => n - a[i]); const t = clamp((ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2), 0, 1); return len(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t) - (r1 + (r2 - r1) * t); };
/** Từ điểm này tới mặt quả lê còn bao xa, số âm là đang ở bên trong. */
const field = (x, y, z) => {
  const px = x - 0.13 * Math.max(0, y + 0.05) ** 2; // cổ hơi nghiêng
  // Bụng tròn, cổ thon dần: chỗ nối lõm vào mới ra quả lê, không thì thành quả trứng.
  let d = smin(len(px, (y + 0.37) * 1.06, z) - 0.46, rod([px, y, z], [0, -0.1, 0], [0, 0.36, 0], 0.24, 0.15), 0.3);
  d = Math.max(d, -(len(px, y + 0.9, z) - 0.12)); // rốn dưới đáy
  d = Math.max(d, -(len(px, (y - 0.56) * 1.2, z) - 0.075)); // chỗ cuống lõm
  const stem = Math.min(rod([x, y, z], [0.03, 0.42, 0], [0.07, 0.68, 0], 0.028, 0.024), rod([x, y, z], [0.07, 0.68, 0], [0.16, 0.86, 0.02], 0.024, 0.038));
  // Lá: quay mặt ra phía trước, cong nhẹ về sau, gân giữa lõm.
  const lx = x - 0.1, ly = y - 0.72, c = Math.cos(0.12), k = Math.sin(0.12);
  const along = lx * c + ly * k, across = -lx * k + ly * c, u = clamp(along / 0.5, 0, 1);
  const wide = 0.15 * Math.sin(Math.PI * u ** 0.85) ** 0.8;
  const bend = z - 0.03 + 0.2 * u * u - 0.5 * across * across;
  // Mép tròn, dày đều: mỏng hơn hai ô lưới thì mặt lá vỡ.
  const leaf = len(Math.max(0, Math.abs(across) - Math.max(0, wide - 0.03)), bend, Math.max(0, -along, along - 0.46)) - 0.034;
  return Math.min(smin(d, stem, 0.04), leaf);
};
const N = Number(fine), LOW = [-0.62, -0.9, -0.58], HIGH = [0.72, 1.0, 0.58];
const step = (HIGH[1] - LOW[1]) / N, dims = LOW.map((n, i) => Math.ceil((HIGH[i] - n) / step) + 2);
const at = (i, j, k) => [LOW[0] + (i - 0.5) * step, LOW[1] + (j - 0.5) * step, LOW[2] + (k - 0.5) * step];
const grid = new Float32Array(dims[0] * dims[1] * dims[2]);
const index = (i, j, k) => i + dims[0] * (j + dims[1] * k);
for (let k = 0; k < dims[2]; k++) for (let j = 0; j < dims[1]; j++) for (let i = 0; i < dims[0]; i++) grid[index(i, j, k)] = field(...at(i, j, k));
// Ô nào có mặt quả lê đi qua thì đặt một đỉnh ở đó, rồi nối đỉnh của bốn ô quanh mỗi cạnh lưới thành hai tam giác.
const id = new Int32Array(grid.length).fill(-1), points = [];
for (let k = 0; k < dims[2] - 1; k++) for (let j = 0; j < dims[1] - 1; j++) for (let i = 0; i < dims[0] - 1; i++) {
  let n = 0; const sum = [0, 0, 0];
  for (const axis of [0, 1, 2]) for (const a of [0, 1]) for (const b of [0, 1]) {
    const from = [0, 0, 0]; from[(axis + 1) % 3] = a; from[(axis + 2) % 3] = b;
    const to = [...from]; to[axis] = 1;
    const [v, w] = [grid[index(i + from[0], j + from[1], k + from[2])], grid[index(i + to[0], j + to[1], k + to[2])]];
    if (v < 0 === w < 0) continue;
    const t = v / (v - w); n++;
    for (const c of [0, 1, 2]) sum[c] += from[c] + (to[c] - from[c]) * t;
  }
  if (!n) continue;
  const base = at(i, j, k);
  id[index(i, j, k)] = points.length;
  points.push(sum.map((s, c) => base[c] + (s / n) * step));
}
const tris = [];
for (let k = 1; k < dims[2] - 1; k++) for (let j = 1; j < dims[1] - 1; j++) for (let i = 1; i < dims[0] - 1; i++) for (const axis of [0, 1, 2]) {
  const next = [i, j, k]; next[axis]++;
  const [v, w] = [grid[index(i, j, k)], grid[index(...next)]];
  if (v < 0 === w < 0) continue;
  const off = (a, b) => { const c = [i, j, k]; c[(axis + 1) % 3] -= a; c[(axis + 2) % 3] -= b; return id[index(...c)]; };
  const q = [off(0, 0), off(1, 0), off(1, 1), off(0, 1)];
  if (w < 0) q.reverse();
  tris.push(q[0], q[1], q[2], q[0], q[2], q[3]);
}
// Kéo từng đỉnh về đúng mặt, rồi lấy pháp tuyến từ trường.
const slope = ([x, y, z], e = 1e-3) => [field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)].map((n) => n / (2 * e));
for (const p of points) for (let turn = 0; turn < 3; turn++) { const g = slope(p), l = len(...g) ** 2 || 1, d = field(...p); g.forEach((n, c) => (p[c] -= (n * d) / l)); }
const normals = points.map((p) => { const g = slope(p, step / 3), l = len(...g) || 1; return g.map((n) => n / l); });
const low = [0, 1, 2].map((c) => Math.min(...points.map((p) => p[c]))), high = [0, 1, 2].map((c) => Math.max(...points.map((p) => p[c])));
// Vị trí 16 bit, pháp tuyến 8 bit: nhỏ hơn ba lần so với số thực.
const count = points.length, room = high.map((n, c) => n - low[c]), big = Math.max(...room);
const pos = Buffer.alloc(count * 8), nor = Buffer.alloc(count * 4), ind = Buffer.alloc(tris.length * 2);
points.forEach((p, i) => p.forEach((n, c) => pos.writeUInt16LE(Math.round(((n - low[c]) / big) * 65535), i * 8 + c * 2)));
normals.forEach((n, i) => n.forEach((v, c) => nor.writeInt8(Math.round(v * 127), i * 4 + c)));
tris.forEach((t, i) => ind.writeUInt16LE(t, i * 2));
if (count > 65535) throw new Error("quá nhiều đỉnh");
const max = room.map((n) => n / big);
const bin = Buffer.concat([pos, nor, ind, Buffer.alloc((4 - (ind.length % 4)) % 4)]);
const json = { asset: { version: "2.0" }, extensionsUsed: ["KHR_mesh_quantization"], extensionsRequired: ["KHR_mesh_quantization"], scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: "Pear" }], meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2 }] }],
  accessors: [{ bufferView: 0, componentType: 5123, normalized: true, count, type: "VEC3", min: [0, 0, 0], max: max.map((n) => Math.round(n * 65535)) }, { bufferView: 1, componentType: 5120, normalized: true, count, type: "VEC3" }, { bufferView: 2, componentType: 5123, count: tris.length, type: "SCALAR" }],
  bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: pos.length, byteStride: 8, target: 34962 }, { buffer: 0, byteOffset: pos.length, byteLength: nor.length, byteStride: 4, target: 34962 }, { buffer: 0, byteOffset: pos.length + nor.length, byteLength: ind.length, target: 34963 }], buffers: [{ byteLength: bin.length }] };
let head = Buffer.from(JSON.stringify(json)); head = Buffer.concat([head, Buffer.alloc((4 - (head.length % 4)) % 4, " ")]);
const u32 = (...n) => { const b = Buffer.alloc(n.length * 4); n.forEach((v, i) => b.writeUInt32LE(v, i * 4)); return b; };
const file = Buffer.concat([u32(0x46546c67, 2, 12 + 8 + head.length + 8 + bin.length), u32(head.length, 0x4e4f534a), head, u32(bin.length, 0x004e4942), bin]);
writeFileSync(out, file);
console.log(out, `${count} đỉnh, ${tris.length / 3} tam giác, ${(file.length / 1024).toFixed(0)} KB`);
