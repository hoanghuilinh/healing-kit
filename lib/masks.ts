// Mask trong Shader Mixer: một lớp chỉ hiện ở chỗ lớp khác cho phép.
import type { Control } from "./controls";
import { layerKinds, PLACING } from "./layer-kinds";
import type { Layer } from "./mix-link";

const NONE = "none";
const WAYS: Record<string, string> = { alpha: "Inside the mask", alphaInverted: "Outside the mask", luminance: "Where the mask is light", luminanceInverted: "Where the mask is dark" };

/** Lớp thứ mấy đang che lớp này. */
export const maskOf = ({ set }: Layer) => (set.mask ? Number(set.mask) - 1 : -1);
/** Những lớp đang che cho lớp khác. */
export const masksIn = (stack: Layer[]) => new Set(stack.map(maskOf).filter((at) => at >= 0));

/** Lớp `by` che được lớp `at` khi nó tự vẽ ra gì đó, và chính nó không bị lớp `at` che. */
function canMask(stack: Layer[], by: number, at: number) {
  if (!stack[by] || layerKinds[stack[by].id].needs) return false;
  const met = new Set([at]);
  for (let next = by; next >= 0; next = stack[next] ? maskOf(stack[next]) : -1) {
    if (met.has(next)) return false;
    met.add(next);
  }
  return true;
}
/** Lớp đã được dời, phóng hay xoay chưa. */
const moved = ({ set }: Layer) => ["place", "grow", "turn"].some((prop) => prop in set);
/** Bỏ những mask không dùng được, vì địa chỉ trang gõ tay thì có thể viết bất cứ gì, và những gì mask hay chỗ đứng cũ để lại. */
export function tidy(stack: Layer[]): Layer[] {
  const out = [...stack];
  for (const [i, layer] of stack.entries()) {
    const { mask, maskType, beyond, ...set } = layer.set;
    const masked = mask && canMask(out, maskOf(layer), i);
    out[i] = { ...layer, set: { ...set, ...(masked && { mask, ...(maskType && Object.hasOwn(WAYS, maskType) && maskType !== "alpha" && { maskType }) }), ...(beyond && moved(layer) && { beyond }) } };
  }
  return out;
}

/**
 * Chồng lớp sau khi thêm, bớt hay đổi chỗ. `order`: số thứ tự cũ của từng lớp, hoặc một lớp mới.
 * Mask đi theo lớp của nó. Lớp vừa thành mask thì tự ẩn đi, lớp hết làm mask thì hiện lại. `before` là chồng trước khi đổi thông số.
 */
export function arrange(stack: Layer[], order: (number | Layer)[] = [...stack.keys()], before = stack): Layer[] {
  const next = tidy(
    order.map((item) => {
      const layer = typeof item === "number" ? stack[item] : item;
      return layer.set.mask ? { ...layer, set: { ...layer.set, mask: String(order.indexOf(maskOf(layer)) + 1) } } : layer;
    }),
  );
  const [was, now] = [masksIn(before), masksIn(next)];
  return next.map(({ off, ...layer }, i) => {
    const from = order[i];
    const changed = now.has(i) !== (typeof from === "number" && was.has(from));
    return (changed ? now.has(i) : off) ? { ...layer, off: true } : layer;
  });
}

const nameIn = (stack: Layer[], at: number) => {
  const { title } = layerKinds[stack[at].id];
  // Hai lớp cùng tên thì thêm chỗ của nó trong danh sách, đếm từ trên xuống như người dùng thấy.
  return stack.some(({ id }, i) => i !== at && id === stack[at].id) ? `${title}, row ${stack.length - at}` : title;
};
/** Mọi núm của một lớp, gồm cả những lớp có thể che nó. */
export function controlsOf(stack: Layer[], at: number): Control[] {
  const sources = [...stack.keys()].reverse().filter((by) => canMask(stack, by, at));
  const masks: Control[] = sources.length
    ? [
        { prop: "mask", label: "Mask", group: "Layer", type: "select", options: [NONE, ...sources.map((by) => String(by + 1))], labels: ["None", ...sources.map((by) => nameIn(stack, by))], default: NONE },
        { prop: "maskType", label: "Visible", group: "Layer", type: "select", options: Object.keys(WAYS), labels: Object.values(WAYS), default: "alpha", when: { mask: { not: [NONE] } } },
      ]
    : [];
  const own = layerKinds[stack[at].id].controls.filter(({ prop }) => prop !== "beyond" || moved(stack[at]));
  const spot = own.findIndex(({ group }) => group === PLACING);
  return own.toSpliced(spot, 0, ...masks);
}

/** Vài chữ cho người dùng biết lớp nào đang che lớp nào. */
export function maskNote(stack: Layer[], at: number) {
  const by = maskOf(stack[at]);
  const cut = stack.flatMap((layer, i) => (maskOf(layer) === at ? [i] : []));
  return [cut.length > 0 && `Mask for ${cut.length > 1 ? `${cut.length} layers` : layerKinds[stack[cut[0]].id].title}`, by >= 0 && `Masked by ${layerKinds[stack[by].id].title}`].filter(Boolean).join(", ");
}
