// Viết giá trị thành code JSX. Script sinh file shader và trang chỉnh thông số dùng chung, để code trên trang giống hệt code cài về.

/** Một mẩu code viết sẵn, in ra đúng như vậy. */
export class Code {
  /** @param {string} text */
  constructor(text) {
    this.text = text;
  }
}

/**
 * @param {unknown} value
 * @param {number} pad số khoảng trắng đứng trước dòng này
 * @param {number} taken số ký tự đã có trên dòng
 * @returns {string}
 */
export function literal(value, pad = 0, taken = pad) {
  if (value instanceof Code) return value.text;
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
  if (typeof value === "string" && !/["\\\n{}]/.test(value)) return `${name}="${value}"`;
  return `${name}={${literal(value, pad, pad + name.length + 2)}}`;
}

/**
 * Một thẻ mở, cắt thành mảnh: mảnh số 2, 4, 6... là thuộc tính, còn lại là phần nối.
 * Vừa một dòng thì viết một dòng, không thì mỗi thuộc tính một dòng.
 * @param {string} name
 * @param {((pad: number) => string)[]} parts mỗi thuộc tính, viết ra theo số khoảng trắng đứng trước
 * @param {number} pad
 * @param {boolean} kids có gì bên trong thẻ không
 */
export function openTag(name, parts, pad, kids) {
  const lay = (inner, gap, end) => [`<${name}`, ...parts.flatMap((part) => [gap, part(inner)]), end];
  const flat = lay(-1000, " ", kids ? ">" : " />");
  if (pad + flat.join("").length < 128) return flat;
  const line = `\n${" ".repeat(pad)}`;
  return lay(pad + 2, `${line}  `, `${line}${kids ? ">" : "/>"}`);
}
