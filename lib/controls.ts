export type Control =
  | { prop: string; type: "range"; min: number; max: number; step: number; default: number; unit?: string }
  | { prop: string; type: "switch"; default: boolean }
  | { prop: string; type: "select"; options: string[]; default: string }
  | { prop: string; type: "text"; default: string }
  | { prop: string; type: "palette"; options: Record<string, string | string[]>; default: string };
export type Value = number | boolean | string;

/** Đọc thông số từ URL. Giá trị lạ hoặc ngoài khoảng thì về mặc định. */
export function parse(control: Control, raw: string | null): Value {
  if (raw === null) return control.default;
  if (control.type === "range") {
    const n = Number(raw);
    return Number.isFinite(n) ? Math.min(control.max, Math.max(control.min, n)) : control.default;
  }
  if (control.type === "switch") return raw === "true";
  if (control.type === "select") return control.options.includes(raw) ? raw : control.default;
  if (control.type === "palette") return raw in control.options ? raw : control.default;
  return raw;
}

/** Giá trị thật truyền vào component. */
export const resolve = (control: Control, value: Value) => (control.type === "palette" ? control.options[value as string] : value);

/** Giá trị viết thành code. */
export function literal(control: Control, value: Value) {
  const real = resolve(control, value);
  return Array.isArray(real) ? `[${real.map((v) => JSON.stringify(v)).join(", ")}]` : JSON.stringify(real);
}

export type Spots = Record<string, [number, number]>;

/** File component với giá trị mặc định thay bằng giá trị đang chỉnh. */
export function tuneSource(code: string, spots: Spots, tuned: Record<string, string>) {
  return Object.entries(tuned)
    .map(([prop, text]) => ({ at: spots[prop], text }))
    .sort((a, b) => b.at[0] - a.at[0])
    .reduce((out, { at, text }) => out.slice(0, at[0]) + text + out.slice(at[1]), code);
}

export const USAGE_MARK = "data-kit-props";

/** Các props đã chỉnh, viết thành JSX. */
export function writeProps(controls: Control[], values: Record<string, Value>) {
  return controls
    .filter((c) => values[c.prop] !== c.default)
    .map((c) => {
      const value = values[c.prop];
      if (value === true) return c.prop;
      const text = literal(c, value);
      return typeof resolve(c, value) === "string" && !text.includes("\\") ? `${c.prop}=${text}` : `${c.prop}={${text}}`;
    })
    .join(" ");
}

export const tuneUsage = (usage: string, props: string) => usage.replace(props ? USAGE_MARK : new RegExp(`\\s+${USAGE_MARK}`), props);
