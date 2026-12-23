// Viết giá trị thành code JSX. Script sinh file shader và trang chỉnh thông số dùng chung, để code trên trang giống hệt code cài về.

/** Thông số hình khối trong gói gốc được lưu bằng chuỗi JSON, trong code thì viết thẳng object. */
export const plainValue = (value) => {
  if (typeof value === "string" && /^[[{]/.test(value))
    try {
      return JSON.parse(value);
    } catch {}
  return value;
};

/**
 * @param {unknown} raw
 * @param {number} pad số khoảng trắng đứng trước dòng này
 * @param {number} taken số ký tự đã có trên dòng
 * @returns {string}
 */
export function literal(raw, pad = 0, taken = pad) {
  const value = plainValue(raw);
  if (value === null || typeof value !== "object") return typeof value === "string" ? JSON.stringify(value) : String(value);
  const list = Array.isArray(value);
  const parts = (inner) => (list ? value.map((v) => literal(v, inner)) : Object.entries(value).map(([key, v]) => `${key}: ${literal(v, inner, inner + key.length + 2)}`));
  const flat = parts(-1000).join(", ");
  if (taken + flat.length < 124) return list ? `[${flat}]` : `{ ${flat} }`;
  const space = " ".repeat(Math.max(pad, 0));
  const lines = parts(pad + 2).map((part) => `${space}  ${part},`).join("\n");
  return `${list ? "[" : "{"}\n${lines}\n${space}${list ? "]" : "}"}`;
}

/**
 * Một thuộc tính JSX, ví dụ `speed={0.4}` hay `pinEdges`.
 * @param {string} name
 * @param {unknown} value
 * @param {number} pad
 */
export function attribute(name, value, pad = 0) {
  if (value === true) return name;
  if (typeof value === "string" && !/^[[{]/.test(value) && !/["\\\n{}]/.test(value)) return `${name}="${value}"`;
  return `${name}={${literal(value, pad, pad + name.length + 2)}}`;
}
