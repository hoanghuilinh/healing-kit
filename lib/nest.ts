// Lớp nằm trong lớp. Chồng vẫn là một danh sách phẳng, lớp dưới cùng đứng đầu: những gì một lớp chứa nằm liền ngay dưới nó và sâu hơn nó.
import { layerKinds } from "./layer-kinds";
import type { Layer } from "./mix-link";

/** Sâu hơn nữa thì mỗi bậc lại thêm một lượt vẽ, và tên lớp trên trang không còn chỗ. */
export const DEEPEST = 4;

export const deepOf = (stack: Layer[], at: number) => stack[at]?.deep ?? 0;
/** Chứa được lớp khác: nhóm, và mọi hiệu ứng. */
export const canHold = ({ id }: Layer) => Boolean(layerKinds[id].needs || layerKinds[id].holds);
export const isGroup = ({ id }: Layer) => layerKinds[id].holds === "only";

/** Lớp thấp nhất nằm trong lớp này. Không chứa gì thì là chính nó. */
export function floorOf(stack: Layer[], at: number) {
  let low = at;
  while (low > 0 && deepOf(stack, low - 1) > deepOf(stack, at)) low--;
  return low;
}
/** Lớp đang chứa lớp này, hoặc -1. */
export const holderOf = (stack: Layer[], at: number) => (deepOf(stack, at) ? stack.findIndex((_, i) => i > at && deepOf(stack, i) < deepOf(stack, at)) : -1);
/** Mọi lớp đang chứa nó, lớp gần nhất đứng đầu. */
export function holdersOf(stack: Layer[], at: number): number[] {
  const by = holderOf(stack, at);
  return by < 0 ? [] : [by, ...holdersOf(stack, by)];
}
/** Những lớp nằm trực tiếp trong lớp này, từ dưới lên. `at` là số lớp của cả chồng thì là những lớp ngoài cùng. */
export function kidsOf(stack: Layer[], at: number): number[] {
  const kids: number[] = [];
  const outside = at === stack.length;
  for (let i = at - 1; i >= 0 && (outside || deepOf(stack, i) > deepOf(stack, at)); i = floorOf(stack, i) - 1) kids.unshift(i);
  return kids;
}
/** Những lớp cạnh nó, cùng nằm trong một lớp chứa. */
export const beside = (stack: Layer[], at: number) => {
  const by = holderOf(stack, at);
  return kidsOf(stack, by < 0 ? stack.length : by);
};

/** Sửa độ sâu không có thật, vì địa chỉ trang gõ tay thì có thể viết bất cứ gì. Đọc từ trên xuống: sâu hơn lớp ngay trên nhiều nhất một bậc, và chỉ khi lớp đó chứa được. */
export function settle(stack: Layer[]): Layer[] {
  const out = [...stack];
  let most = 0;
  for (let i = stack.length - 1; i >= 0; i--) {
    const deep = Math.min(most, Math.max(0, deepOf(stack, i)));
    if (deep !== deepOf(stack, i) || (stack[i].deep !== undefined && !deep)) {
      out[i] = { ...stack[i], deep };
      if (!deep) delete out[i].deep;
    }
    most = Math.min(DEEPEST, canHold(stack[i]) ? deep + 1 : deep);
  }
  return out;
}

/** Lớp `at` chứa đúng chừng này lớp nằm dưới nó: lấy thêm vào, hoặc thả bớt ra. */
export function hold(stack: Layer[], at: number, count: number): Layer[] {
  const kids = kidsOf(stack, at);
  // Từ trên xuống: những lớp đang nằm trong nó, rồi tới những lớp cạnh nó ở phía dưới.
  const line = [...beside(stack, at).filter((i) => i < at), ...kids].reverse();
  const out = [...stack];
  line.forEach((i, n) => {
    const by = Number(n < count) - Number(kids.includes(i));
    if (by) for (let j = floorOf(stack, i); j <= i; j++) out[j] = { ...out[j], deep: deepOf(stack, j) + by };
  });
  return settle(out);
}
/** Nhiều nhất thì lớp này chứa được bao nhiêu lớp nằm dưới nó. */
export const holdable = (stack: Layer[], at: number) => (canHold(stack[at]) && deepOf(stack, at) < DEEPEST ? kidsOf(stack, at).length + beside(stack, at).filter((i) => i < at).length : 0);

/** Khối gồm lớp này và những gì nằm trong nó, cùng những lớp còn lại, đều theo thứ tự từ dưới lên. */
export function lift(stack: Layer[], at: number) {
  const low = floorOf(stack, at);
  return { block: [...stack.keys()].slice(low, at + 1), rest: [...stack.keys()].filter((i) => i < low || i > at) };
}
/** Khối đó mà nằm trên `to` lớp còn lại thì được nằm sâu từ đâu tới đâu. Lớp ngay dưới không được mất chỗ đang chứa nó, lớp ngay trên phải chứa được. */
export function depthsAt(stack: Layer[], at: number, to: number): [number, number] {
  const { block, rest } = lift(stack, at);
  const above = rest[to];
  const tall = Math.max(...block.map((i) => deepOf(stack, i))) - deepOf(stack, at);
  const least = to > 0 ? deepOf(stack, rest[to - 1]) : 0;
  const most = above === undefined ? 0 : deepOf(stack, above) + Number(canHold(stack[above]));
  return [least, Math.max(least, Math.min(most, DEEPEST - tall))];
}
/** Dời cả khối tới đó, ở độ sâu đó. Trả về chồng với độ sâu mới và thứ tự mới, để `arrange` nối lại các sợi dây. */
export function carry(stack: Layer[], at: number, to: number, deep: number) {
  const { block, rest } = lift(stack, at);
  const by = deep - deepOf(stack, at);
  return { stack: stack.map((layer, i) => (by && block.includes(i) ? { ...layer, deep: deepOf(stack, i) + by } : layer)), order: [...rest.slice(0, to), ...block, ...rest.slice(to)] };
}
