// Đọc phần mô tả của một file 3D ngay ở trình duyệt, để nói trước vì sao nó không chạy được. Giới hạn là của gói shaders.
const MOST = 2_000_000;

interface Gltf {
  extensionsRequired?: string[];
  buffers?: { uri?: string }[];
  accessors?: { count: number }[];
  meshes?: { primitives: { mode?: number; indices?: number; attributes: { POSITION?: number } }[] }[];
}

/** Vì sao file này không dùng được, viết cho người vừa chọn nó. Dùng được thì là null. */
export async function whyNot(file: File): Promise<string | null> {
  if (/\.gltf$/i.test(file.name)) return "A .gltf keeps its parts in other files. Export the model as .glb, which is one file.";
  const head = new DataView(await file.slice(0, 20).arrayBuffer());
  if (head.byteLength < 20 || head.getUint32(0, true) !== 0x46546c67) return "This is not a .glb file. Export the model as glTF binary.";
  if (head.getUint32(4, true) !== 2) return "This file is from an old version of glTF. Export it again as glTF 2.0.";
  let model: Gltf;
  try {
    model = JSON.parse(await file.slice(20, 20 + head.getUint32(12, true)).text());
  } catch {
    return "This file is damaged. Export the model again.";
  }
  if (model.extensionsRequired?.some((name) => /draco|meshopt/i.test(name))) return "This model is compressed. Export it again with mesh compression turned off.";
  if (model.buffers?.some(({ uri }) => uri && !uri.startsWith("data:"))) return "This model keeps its shape in another file. Export it as a single .glb.";
  const count = (at?: number) => (at === undefined ? 0 : (model.accessors?.[at]?.count ?? 0));
  const triangles = (model.meshes ?? []).flatMap((mesh) => mesh.primitives).reduce((sum, { mode = 4, indices, attributes }) => sum + (mode === 4 ? count(indices ?? attributes.POSITION) / 3 : mode > 4 ? count(indices ?? attributes.POSITION) - 2 : 0), 0);
  if (triangles < 1) return "There is no surface in this model, only points or lines.";
  return triangles > MOST ? `This model has ${(triangles / 1e6).toFixed(1)} million triangles, and 2 million is the most. Simplify it first.` : null;
}
