// Những sợi dây giữa các lớp trong Shader Mixer: lớp này che cho lớp kia, một số đi theo lớp kia, một hiệu ứng đọc lớp kia để biết đẩy về đâu.
// Trong chồng thì trỏ bằng số thứ tự, vì hai lớp có thể trùng tên. Chồng đổi thứ tự thì các số được viết lại.
import type { Control } from "./controls";
import { layerKinds, layerValues, NONE, PLACING } from "./layer-kinds";
import type { Layer } from "./mix-link";
import { beside, deepOf, floorOf, holderOf, isGroup, kidsOf, settle } from "./nest";

const WAYS: Record<string, string> = { alpha: "Inside the mask", alphaInverted: "Outside the mask", luminance: "Where the mask is light", luminanceInverted: "Where the mask is dark" };

/** Phần chỉ tên lớp trong một giá trị, hoặc "" khi nó không trỏ tới lớp nào. */
function pointed(id: string, prop: string, raw: string) {
  if (prop === "mask") return raw;
  const control = layerKinds[id].controls.find((c) => c.prop === prop);
  return control?.type === "layer" ? raw : control?.maps && raw.startsWith("by ") ? raw.split(" ")[1] : "";
}
/** Lớp này đang trỏ tới những lớp nào, và bằng thông số nào. */
export const tiesOf = ({ id, set }: Layer) =>
  Object.entries(set).flatMap(([prop, raw]): { prop: string; at: number }[] => {
    const at = Number(pointed(id, prop, raw)) - 1;
    return at >= 0 ? [{ prop, at }] : [];
  });
/** Viết lại mọi số thứ tự. `to` cho -1 thì sợi dây đó đứt, thông số về mặc định. */
export function retie(layer: Layer, to: (at: number) => number): Layer {
  const ties = tiesOf(layer);
  if (!ties.length) return layer;
  const set = { ...layer.set };
  for (const { prop, at } of ties) {
    const next = to(at);
    if (next < 0) delete set[prop];
    else set[prop] = set[prop].startsWith("by ") ? set[prop].replace(/^by \d+/, `by ${next + 1}`) : String(next + 1);
  }
  return { ...layer, set };
}

/** Lớp thứ mấy đang che lớp này. */
export const maskOf = ({ set }: Layer) => (set.mask ? Number(set.mask) - 1 : -1);
/** Những lớp chỉ có mặt để lớp khác đọc: mask, và lớp mà Displacement Map đi theo. Số chạy theo một lớp thì khác, lớp đó thường vẫn được xem. */
export const readOnly = (stack: Layer[]) => new Set(stack.flatMap((layer) => tiesOf(layer).flatMap(({ prop, at }) => (layer.set[prop].startsWith("by ") ? [] : [at]))));

/** Mọi lớp mà lớp này cần tới: lớp nó trỏ tới, lớp nằm trong nó, và những gì các lớp đó cần. */
function behind(stack: Layer[], at: number, met = new Set<number>()) {
  for (const next of [...tiesOf(stack[at]).map((tie) => tie.at), ...kidsOf(stack, at)])
    if (stack[next] && !met.has(next)) {
      met.add(next);
      behind(stack, next, met);
    }
  return met;
}
/** Lớp `at` đọc được lớp `by` khi `by` tự vẽ ra gì đó, và `by` không cần tới `at`. */
const canRead = (stack: Layer[], by: number, at: number) => Boolean(stack[by]) && by !== at && !((layerKinds[stack[by].id].needs || isGroup(stack[by])) && !kidsOf(stack, by).length) && !behind(stack, by).has(at);
/** Những lớp mà lớp này đọc được, theo thứ tự trên danh sách. */
const readable = (stack: Layer[], at: number) => [...stack.keys()].reverse().filter((by) => canRead(stack, by, at));

/** Lớp đã được dời, phóng hay xoay chưa. */
const moved = ({ set }: Layer) => ["place", "grow", "turn"].some((prop) => prop in set);
/** Nhóm đang xếp thành hàng mà lớp này nằm trong, hoặc -1. */
export function lineOf(stack: Layer[], at: number) {
  const by = holderOf(stack, at);
  return by >= 0 && isGroup(stack[by]) && layerValues(stack[by]).lines !== "none" ? by : -1;
}

/** Khung của lớp đo theo cách này thì những số của cách kia thừa ra: đổi lại cách đo là chúng được tính lại từ chỗ lớp đang nằm. */
const SPARE: Record<string, string[]> = { part: ["grow", "across", "tall", "away", "down"], fixed: ["grow", "place", "wide", "high"] };

/** Sửa những độ sâu và những sợi dây không dùng được, vì địa chỉ trang gõ tay thì có thể viết bất cứ gì, và bỏ những gì mask hay chỗ đứng cũ để lại. */
export function tidy(stack: Layer[]): Layer[] {
  const out = settle(stack);
  for (const i of out.keys()) {
    const layer = retie(out[i], (by) => (canRead(out, by, i) ? by : -1));
    const { maskType, beyond, loose, ...set } = layer.set;
    for (const prop of SPARE[set.room] ?? []) delete set[prop];
    const by = holderOf(out, i);
    out[i] = {
      ...layer,
      set: { ...set, ...(set.mask && maskType && Object.hasOwn(WAYS, maskType) && maskType !== "alpha" && { maskType }), ...(beyond && moved(layer) && { beyond }), ...(loose === "true" && by >= 0 && isGroup(out[by]) && { loose }) },
    };
  }
  return out;
}

/**
 * Chồng lớp sau khi thêm, bớt hay đổi chỗ. `order`: số thứ tự cũ của từng lớp, hoặc một lớp mới.
 * Mọi sợi dây đi theo lớp của nó. Lớp vừa thành mask thì tự ẩn đi, trừ khi ẩn nó thì không còn gì để xem. Lớp hết làm mask thì hiện lại. `before` là chồng trước khi đổi thông số.
 */
export function arrange(stack: Layer[], order: (number | Layer)[] = [...stack.keys()], before = stack): Layer[] {
  const next = tidy(order.map((item) => (typeof item === "number" ? retie(stack[item], (at) => order.indexOf(at)) : item)));
  const [was, now] = [readOnly(before), readOnly(next)];
  const left = next.some((layer, i) => !layer.off && !now.has(i) && !layerKinds[layer.id].needs && !isGroup(layer));
  return next.map(({ off, ...layer }, i) => {
    const from = order[i];
    const changed = now.has(i) !== (typeof from === "number" && was.has(from));
    return (changed ? now.has(i) && left : off) ? { ...layer, off: true } : layer;
  });
}
/** Bỏ một lớp. Những lớp nằm trong nó ở lại, ra ngoài một bậc. */
export function without(stack: Layer[], at: number) {
  const low = floorOf(stack, at);
  const loosened = stack.map((layer, i) => (i >= low && i < at ? { ...layer, deep: deepOf(stack, i) - 1 } : layer));
  return arrange(loosened, [...stack.keys()].filter((i) => i !== at), stack);
}

const nameIn = (stack: Layer[], at: number) => {
  const { title } = layerKinds[stack[at].id];
  // Hai lớp cùng tên thì thêm chỗ của nó trong danh sách, đếm từ trên xuống như người dùng thấy.
  return stack.some(({ id }, i) => i !== at && id === stack[at].id) ? `${title}, row ${stack.length - at}` : title;
};

/** Lớp này chứa bao nhiêu lớp nằm dưới nó. Hiệu ứng mà không chứa lớp nào thì tác động lên mọi thứ ở dưới. */
function holding(stack: Layer[], at: number): Control[] {
  const kids = kidsOf(stack, at);
  const line = [...beside(stack, at).filter((i) => i < at), ...kids].reverse();
  const group = isGroup(stack[at]);
  if (!line.length || !(group || layerKinds[stack[at].id].needs || layerKinds[stack[at].id].holds)) return [];
  const labels = line.map((i, n) => (n ? `${n + 1} layers, down to ${nameIn(stack, i)}` : `Only ${nameIn(stack, i)}`));
  const none = group ? "Nothing yet" : layerKinds[stack[at].id].holds ? "Nothing" : "Everything below it";
  return [{ prop: "holds", label: group ? "Holds" : "Works on", group: "Layer", type: "select", options: [0, ...line.keys()].map((n, i) => (i ? n + 1 : 0)), labels: [none, ...labels], default: kids.length }];
}

/** Mọi núm của một lớp, gồm cả những lớp mà nó có thể đi theo. */
export function controlsOf(stack: Layer[], at: number): Control[] {
  const sources = readable(stack, at).map((by): [string, string] => [String(by + 1), nameIn(stack, by)]);
  const pick = { type: "select" as const, options: [NONE, ...sources.map(([n]) => n)], labels: ["None", ...sources.map(([, name]) => name)], default: NONE };
  const kids = kidsOf(stack, at).length;
  const kind = layerKinds[stack[at].id];
  const line = lineOf(stack, at);
  const lined = line >= 0 && stack[at].set.loose !== "true";
  const own = kind.controls.flatMap((control): Control[] => {
    if (control.prop === "beyond" && !moved(stack[at])) return [];
    if (lined && kind.sits?.includes(control.prop)) return [];
    // Chỉ có nghĩa khi có lớp nằm trong nó để đọc.
    if (kind.holds === "also" && !kids && control.prop.startsWith("child")) return [];
    if (control.type === "layer") return [{ ...control, ...pick }];
    if (control.prop === "room" && (stack[at].set.room ?? "frame") !== "frame") return [{ ...control, note: kind.needs ? "It only works inside of it." : kind.fits || isGroup(stack[at]) ? "It is drawn again to fit." : "It is cut off at its edges." }];
    if (control.prop === "lines" && (stack[at].set.lines ?? "none") !== "none") return [{ ...control, note: "The lowest layer comes first. Shapes, text, pictures and layers in a box take a place in the line. Effects, and layers that fill the frame, do not." }];
    return [control.maps && sources.length ? { ...control, sources } : control];
  });
  const more: Control[] = [
    ...holding(stack, at),
    ...(sources.length
      ? [
          { prop: "mask", label: "Mask", group: "Layer", ...pick },
          { prop: "maskType", label: "Visible", group: "Layer", type: "select" as const, options: Object.keys(WAYS), labels: Object.values(WAYS), default: "alpha", when: { mask: { not: [NONE] } } },
        ]
      : []),
    ...(line >= 0 ? [{ prop: "loose", label: "Keep out of the line", group: "Layer", type: "switch" as const, default: false }] : []),
  ];
  const spot = own.findIndex(({ group }) => group === PLACING);
  return own.toSpliced(spot, 0, ...more);
}

/** Vài chữ cho người dùng biết lớp nào đang nối với lớp nào. */
export function tieNote(stack: Layer[], at: number) {
  const name = (i: number) => layerKinds[stack[i].id].title;
  const listed = (list: number[]) => (list.length > 1 ? `${list.length} layers` : name(list[0]));
  const masks = stack.flatMap((layer, i) => (maskOf(layer) === at ? [i] : []));
  const drives = stack.flatMap((layer, i) => (tiesOf(layer).some((tie) => tie.at === at && tie.prop !== "mask") ? [i] : []));
  const by = maskOf(stack[at]);
  const after = [...new Set(tiesOf(stack[at]).filter(({ prop }) => prop !== "mask").map((tie) => tie.at))];
  return [masks.length > 0 && `Mask for ${listed(masks)}`, drives.length > 0 && `Drives ${listed(drives)}`, by >= 0 && `Masked by ${name(by)}`, after.length > 0 && `Driven by ${listed(after)}`].filter(Boolean).join(", ");
}
