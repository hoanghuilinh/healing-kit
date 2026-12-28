// Đọc lời của trình biên dịch: hỏng ở đoạn nào, dòng nào, và nói lại cho người chưa quen WGSL cũng hiểu.
import { firstLines, GUARD, partText, withoutNotes, type Edits, type Live } from "./live";

export interface Trouble {
  /** Đoạn nào, và dòng thứ mấy trong đoạn, đếm từ 0. Không có khi trình biên dịch không nói. */
  part?: string;
  line?: number;
  text: string;
  /** Phải viết thế nào mới đúng. */
  tip?: string;
  /** Khi chỉ có một cách sửa: dòng nào của đoạn, đang là gì, và thay cả dòng bằng gì. */
  mend?: { line: number; was: string; row: string };
}
/** Một lời nói lại. `row` là dòng đã sửa, `line` là dòng phải sửa khi nó không phải dòng đang hỏng. */
type Said = string | { text: string; tip?: string; row?: string; line?: number };

const FUNCTIONS =
  "abs acos all any asin atan atan2 ceil clamp cos cosh cross degrees determinant distance dot dpdx dpdy exp exp2 floor fma fract fwidth inverseSqrt length log log2 max min mix modf normalize pow radians reflect refract round saturate select sign sin sinh smoothstep sqrt step tan tanh textureDimensions textureLoad textureSample textureSampleLevel transpose trunc f32 i32 u32 bool vec2f vec3f vec4f mat2x2f mat3x3f array";
const VALUES = "uv time aspect viewport pointer pointerVelocity pointerDown pointerOver pointerPresence idle dt frame child";
/** Tên quen tay từ GLSL, HLSL hay ShaderToy: ở đây phải viết thế nào, và chữ thay được ngay vào chỗ của nó, nếu có. */
const ABROAD: Record<string, [advice: string, word?: string]> = {
  lerp: ["mix(a, b, t)", "mix"],
  frac: ["fract(x)", "fract"],
  mod: ["a - b * floor(a / b)"],
  fmod: ["a % b"],
  float: ["f32", "f32"],
  int: ["i32", "i32"],
  iTime: ["time", "time"],
  iTimeDelta: ["dt", "dt"],
  iFrame: ["frame", "frame"],
  iMouse: ["pointer * viewport", "(pointer * viewport)"],
  iResolution: ["viewport", "viewport"],
  fragCoord: ["uv * viewport", "(uv * viewport)"],
  gl_FragCoord: ["uv * viewport", "(uv * viewport)"],
  texture: ["textureSampleLevel"],
  texture2D: ["textureSampleLevel"],
  PI: ["3.14159", "3.14159"],
};
/** Một dòng mở đầu bằng kiểu dữ liệu, theo lối của C: `float d = 1.0;`, `for (int i = 0; …`. */
const TYPED = /^(\s*(?:for\s*\(\s*)?)(?:const\s+)?(u?int|float|double|bool|[fiu]32|[iu]?vec\d[fiu]?|mat\d(?:x\d)?f?)\s+(\w+)(.*)$/;
/** Tên của kiểu ấy ở đây. */
const typeHere = (type: string) =>
  ({ float: "f32", double: "f32", int: "i32", uint: "u32" })[type] ??
  type
    .replace(/^([iu]?)(vec\d)$/, (_, kind, name) => name + (kind || "f"))
    .replace(/^mat(\d)$/, "mat$1x$1")
    .replace(/^mat\dx\d$/, "$&f");

/** Số lần sửa một chữ để thành chữ kia. Đổi chỗ hai chữ cạnh nhau tính một lần. */
function apart(a: string, b: string) {
  const rows = [Array.from({ length: b.length + 1 }, (_, i) => i)];
  for (let i = 1; i <= a.length; i++) {
    rows[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}
function meant(word: string, names: Iterable<string>) {
  const reach = word.length < 4 ? 1 : 2;
  const [near] = [...new Set(names)]
    .filter((name) => name !== word)
    .map((name) => ({ name, far: name.toLowerCase() === word.toLowerCase() ? 0 : apart(word, name) }))
    .filter(({ far, name }) => far <= reach && far < name.length)
    .sort((a, b) => a.far - b.far);
  return near?.name;
}
/** Thay một chữ ở mọi chỗ của nó trong dòng, trừ trong lời chú thích. `member`: chữ ấy đứng sau dấu chấm. */
function swap(row: string, word: string, to: string, member = false) {
  const found = withoutNotes(row).matchAll(new RegExp(`${member ? "(?<=\\.)" : "(?<![\\w.])"}${word}\\b`, "g"));
  return Array.from(found).reduceRight((at, { index }) => at.slice(0, index) + to + at.slice(index + word.length), row);
}
/** Gõ nhầm một chữ. */
function slip(text: string, row: string, word: string, names: Iterable<string>, member?: boolean): Said {
  const near = meant(word, names);
  return near ? { text, tip: `Did you mean ${near}?`, row: swap(row, word, near, member) } : text;
}
/** Quen tay viết theo ngôn ngữ khác. */
function abroad(text: string, row: string, name: string): Said {
  const [advice, word] = ABROAD[name];
  return { text, tip: `Write ${advice}.`, row: word ? swap(row, name, word) : unrolled(row, name) };
}
/** Tên này còn được gán lại thì phải là `var`. `rows` không còn chỗ đặt ra nó. */
const maker = (name: string, rows: string[]) =>
  rows.some((row) => new RegExp(`(?<!\\b(?:let|var|const)\\s+|[\\w.])${name}(?:\\.\\w+|\\[[^\\]]*\\])?\\s*(?:(?:[-+*/%&|^]|<<|>>)?=(?!=)|\\+\\+|--)`).test(withoutNotes(row))) ? "var" : "let";

/** `vec3<f32>` là cách trình biên dịch gọi `vec3f`. */
const plain = (type: string) =>
  type
    .replace(/\babstract-(float|int)\b/g, "a number")
    .replace(/\b(vec\d|mat\dx\d)<(f|i|u)32>/g, "$1$2")
    .replace(/\b(vec\d)<a number>/g, "$1f")
    .trim();
/** Tách theo dấu phẩy, không tính dấu phẩy nằm trong ngoặc. */
function pieces(text: string) {
  const out = [""];
  let deep = 0;
  for (const c of text) {
    if ("(<[".includes(c)) deep++;
    if (")>]".includes(c)) deep--;
    if (c === "," && !deep) out.push("");
    else out[out.length - 1] += c;
  }
  return out.map((piece) => piece.trim()).filter(Boolean);
}
/** Trong biểu thức này không có dấu nào nằm ngoài ngoặc, nên không cần bọc thêm. */
const whole = (text: string): boolean => {
  const less = text.replace(/\([^()]*\)/g, "");
  return less === text ? /^[\w.]*$/.test(text) : whole(less);
};
/** `mod(a, b)` viết ra thành phép tính, vì ở đây không có hàm đó. */
function unrolled(row: string, name: string) {
  const code = withoutNotes(row);
  const start = code.search(new RegExp(`(?<![\\w.])${name}\\s*\\(`));
  if (start < 0 || !name.endsWith("mod")) return;
  const open = code.indexOf("(", start);
  let end = open;
  for (let deep = 0; end < code.length; end++) if (!(deep += code[end] === "(" ? 1 : code[end] === ")" ? -1 : 0)) break;
  const [a, b, ...more] = pieces(code.slice(open + 1, end)).map((one) => (whole(one) ? one : `(${one})`));
  return b && !more.length && end < code.length ? `${row.slice(0, start)}(${name === "mod" ? `${a} - ${b} * floor(${a} / ${b})` : `${a} % ${b}`})${row.slice(end + 1)}` : undefined;
}
/** `test ? yes : no` viết thành `select(no, yes, test)`. */
function chosen(row: string) {
  const code = withoutNotes(row);
  let deep = 0;
  // Dấu ngoặc thì tính là nằm ngoài cặp của nó.
  const depth = Array.from(code, (c) => (/[([]/.test(c) ? deep++ : /[)\]]/.test(c) ? --deep : deep));
  const ask = code.indexOf("?");
  const level = depth[ask];
  const after = (from: number, ends: RegExp) => depth.findIndex((at, i) => i > from && (at < level || (at === level && ends.test(code[i]))));
  const before = depth.findLastIndex((at, i) => i < ask && (at < level || (at === level && (code[i] === "," || (code[i] === "=" && code[i + 1] !== "=" && !/[=<>!]/.test(code[i - 1])) || /\breturn$/.test(code.slice(0, i + 1))))));
  const [colon, end] = [after(ask, /[:?]/), after(ask, /[;,]/)];
  if (before < 0 || code[colon] !== ":" || end < colon || code.slice(ask + 1, end).includes("?")) return;
  const [test, yes, no] = [code.slice(before + 1, ask), code.slice(ask + 1, colon), code.slice(colon + 1, end)].map((one) => one.trim());
  return `${row.slice(0, before + 1)}${/^\s/.test(code.slice(before + 1)) ? " " : ""}select(${no}, ${yes}, ${test})${row.slice(end)}`;
}
/** Đặt một dấu vào cuối phần code của dòng, trước lời chú thích. `inside`: trước cả dấu chấm phẩy. */
function ended(row: string, mark: string, inside = false) {
  const code = withoutNotes(row).trimEnd();
  if (code.endsWith(";") !== inside) return;
  const at = code.length - Number(inside);
  return row.slice(0, at) + mark + row.slice(at);
}
const list = (types: string[]) => types.map(plain).join(" and ");
const count = (n: number, one: string) => (n === 1 ? `1 ${one}` : `${n} ${one}s`);

/** Lời nói lại, theo câu của trình biên dịch. `row` là dòng code bị chỉ, `rows` là cả đoạn. */
const TONES: [RegExp, (found: string[], row: string, here: { rows: string[]; line: number; values: string[]; functions: string[]; members: string[] }) => Said][] = [
  [
    /unresolved (?:value|identifier|type) '([^']+)'/,
    ([, name], row, { rows, line, values }) => {
      if (ABROAD[name]) return abroad(`${name} is called something else here.`, row, name);
      const [set] = new RegExp(`^\\s*${name}\\s*=(?!=)`).exec(row) ?? [];
      if (!set) return slip(`There is nothing called ${name} here.`, row, name, values);
      const word = maker(name, rows.with(line, row.slice(set.length)));
      return { text: `There is no ${name} yet.`, tip: `Write ${word} in front of it to make one.`, row: row.replace(/^\s*/, (pad) => `${pad}${word} `) };
    },
  ],
  [/unresolved call target '([^']+)'/, ([, name], row, { functions }) => (ABROAD[name] ? abroad(`There is no ${name} here.`, row, name) : slip(`There is no function called ${name}.`, row, name, functions))],
  [/struct member (\w+) not found/, ([, name], row, { members }) => slip(`There is no ${name} in it.`, row, name, members, true)],
  [/expected ';'/, (_, row) => ({ text: "This line needs a ; at the end.", row: ended(row, ";") })],
  [/only struct, fn and const declarations can sit here \(found '(\w+)'\)/, ([, word]) => `Out here a line can start with fn, struct or const, and this one starts with ${word}.`],
  [
    /expected '=' for (?:assignment|'?const)/,
    (_, row, { rows, line }) => {
      const [, before, type, name, rest] = TYPED.exec(row) ?? [];
      if (!type) return "This line is not finished. An = was expected.";
      const set = /^\s*=/.test(rest);
      const now = `${set ? maker(name, rows.with(line, rest)) : "var"} ${name}`;
      // Chưa có giá trị thì phải nói kiểu. Số nguyên trơn trọi cũng thế, không thì nó thành số đếm.
      const typed = !set || (!type.includes("int") && /^\s*=\s*-?\d+\s*;/.test(rest));
      return { text: `A ${before.trim() ? "loop" : "line"} does not start with ${type} here.`, tip: `Write ${now}.`, row: before + now + (typed ? `: ${typeHere(type)}` : "") + rest };
    },
  ],
  [
    /no matching constructor for '(\w+)(?:<\w+>)?\((.*)\)'/,
    ([, type, given]) => {
      const types = pieces(given);
      const wants = Number(/^vec(\d)/.exec(type)?.[1]);
      const gets = types.reduce((sum, one) => sum + (Number(/^vec(\d)/.exec(one)?.[1]) || 1), 0);
      if (wants && gets !== wants && types.length > 1) return `A ${type}f takes ${wants} numbers, and this gives it ${gets}.`;
      return `A ${type} cannot be made from ${list(types)}.`;
    },
  ],
  [
    /no matching (?:overload|operator)? ?for '?operator ?(\S+) \((.*)\)/,
    ([, sign, given]) => {
      const types = pieces(given).map(plain);
      const counts = types.some((type) => /^[iu]32$/.test(type));
      return `${types.join(` ${sign} `)} does not work. ${counts && types.includes("f32") ? `Whole numbers do not mix with f32. Write 3.0 for 3, or put f32( ) around the ${types.find((type) => type !== "f32")}.` : "Both sides have to be the same size."}`;
    },
  ],
  [
    /no matching call to '(\w+)[^(]*\((.*)\)'[^]*?'\1[^(]*\(([^)]*)\)|no matching call to '(\w+)[^(]*\((.*)\)'/,
    ([, name, given, wanted, alone, all], row) => {
      const types = pieces(given ?? all);
      const wants = wanted === undefined ? types.length : pieces(wanted).length;
      if ((name ?? alone) === "atan" && types.length === 2) return { text: "atan takes 1 value here.", tip: "Write atan2 for two.", row: swap(row, "atan", "atan2") };
      return wants === types.length ? `${name ?? alone} does not work with ${list(types)}.` : `${name} takes ${count(wants, "value")}, and this gives it ${types.length}.`;
    },
  ],
  [/(?:structure constructor|call to '?\w+'?|function call) (?:has )?too (?:few|many) (?:inputs|arguments)\D*(\d+)\D+(\d+)/, ([, wants, gets]) => `This takes ${count(Number(wants), "value")}, and it gets ${gets}.`],
  [/too (?:few|many) arguments in call to '(\w+)', expected (\d+), got (\d+)/, ([, name, wants, gets]) => `${name} takes ${count(Number(wants), "value")}, and this gives it ${gets}.`],
  [/type mismatch for argument (\d+) in call to '(\w+)', expected '([^']+)', got '([^']+)'/, ([, at, name, wants, gets]) => `Value ${at} of ${name} has to be ${plain(wants)}, and this one is ${plain(gets)}.`],
  [/condition must be '?bool'?, got '?([^\s']+)/, ([, gets]) => `This has to be a yes or a no, such as x > 0.5, and it is ${plain(gets)}.`],
  [
    /cannot assign to '(?:let|const) (\w+)'/,
    ([, name], _, { rows, line }) => {
      const made = new RegExp(`\\b(?:let|const)(?=\\s+${name}\\b)`);
      const at = rows.findLastIndex((row, i) => i <= line && made.test(withoutNotes(row)));
      return { text: `${name} was made with let, so it cannot change.`, tip: "Make it with var.", row: rows[at]?.replace(made, "var"), line: at };
    },
  ],
  [/redeclaration of '(\w+)'|input '(\w+)' is also declared|fn (\w+) has the same name|prop '(\w+)' has the name/, (found) => `${found.slice(1).find(Boolean)} is taken. Give this one another name.`],
  [/cannot (?:initialize|assign).*?type '([^']+)'.*?type '([^']+)'/, ([, wants, gets]) => `This has to be ${plain(wants)}, and it gets ${plain(gets)}.`],
  [/return statement type must match.*returned '([^']+)', expected '([^']+)'/, ([, gets, wants]) => `This has to return ${plain(wants)}, and it returns ${plain(gets)}.`],
  [/body must (?:`return` )?(?:return )?a (vec\df|f32)|missing return at end of function/, ([, type]) => (type ? `This has to return a ${type}.` : "This has to end with a return.")],
  [/invalid vector swizzle/, () => "This vector is not that long. A vec2f ends at y, a vec3f at z."],
  [/cannot be represented as/, () => "This does not come out as a number."],
  [/loop does not exit/, () => "This loop never ends."],
  [/invalid character/, () => "One of these characters does not belong in shader code."],
  [/expected (?:'([^']+)'|(\w+))/, ([, sign, thing]) => `This does not read as code. ${sign && sign !== "}" ? `A ${sign} was expected.` : thing === "expression" ? "A value was expected." : "Something is missing here, or one too many."}`],
  [/body must be a non-empty/, () => "There has to be some code here."],
];

const ends: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
/** Ngoặc không khép, khép thừa hay chú thích bỏ dở: trình biên dịch kêu ở tận dòng sau, còn mình thì chỉ được đúng chỗ. */
function unbalanced(text: string): { at: number; text: string } | null {
  const open: { at: number; mark: string }[] = [];
  const code = withoutNotes(text);
  const left = code.indexOf("/*");
  if (left >= 0) return { at: left, text: "This comment is never closed. It needs a */." };
  for (let at = 0; at < code.length; at++) {
    const mark = code[at];
    if ("([{".includes(mark)) open.push({ at, mark });
    if (!(mark in ends)) continue;
    const last = open.pop();
    if (!last) return { at, text: `This ${mark} closes nothing.` };
    if (last.mark !== ends[mark]) return { at: last.at, text: `This ${last.mark} is never closed.` };
  }
  const last = open.pop();
  return last ? { at: last.at, text: `This ${last.mark} is never closed.` } : null;
}
/** Dòng ấy sửa thế nào thì cả đoạn khép lại đủ. */
function balanced(text: string, at: number, line: number) {
  const rows = text.split("\n");
  const [row, mark] = [rows[line], text[at]];
  const col = at - text.lastIndexOf("\n", at - 1) - 1;
  const end = Object.keys(ends).find((end) => ends[end] === mark);
  const next = mark === "/" ? `${row.trimEnd()} */` : end ? ended(row, end, true) : row.slice(0, col) + row.slice(col + 1);
  return next === undefined || /[{}]/.test(mark) || unbalanced(rows.with(line, next).join("\n")) ? undefined : next;
}
const bare = (row = "") => row.replace(/\/\/.*/, "").trim();

export function readTrouble(said: string[], { ir, parts }: Live, code: string, edits: Edits): Trouble {
  const texts = parts.map((part) => ({ part, text: edits[part.key] ?? partText(code, part), old: new Set(partText(code, part).split("\n")) }));
  const lineAt = (text: string, at: number) => text.slice(0, at).split("\n").length - 1;
  /** `rows` là cả đoạn. Sửa mà dòng vẫn y nguyên thì không phải là sửa. */
  const tell = (part: string | undefined, line: number | undefined, rows: string[], said: Said): Trouble => {
    const { text, tip, row, line: at = line } = typeof said === "string" ? { text: said } : said;
    return { part, line, text, tip, mend: part && at !== undefined && row !== undefined && row !== rows[at] ? { line: at, was: rows[at], row } : undefined };
  };
  for (const { part, text } of texts) {
    const rows = text.split("\n");
    const loose = unbalanced(text);
    if (loose) {
      const line = lineAt(text, loose.at);
      return tell(part.key, line, rows, { text: loose.text, row: balanced(text, loose.at, line) });
    }
    const odd = /[`#$"'\\?]|\p{Extended_Pictographic}/u.exec(withoutNotes(text));
    if (!odd) continue;
    const line = lineAt(text, odd.index);
    return tell(part.key, line, rows, odd[0] === "?" ? { text: "There is no ? : here.", tip: "Write select(no, yes, test).", row: chosen(rows[line]) } : `A ${odd[0]} does not belong in shader code.`);
  }

  const first = firstLines(code, parts, edits);
  const rowsOf = (key: string) => texts.find(({ part }) => part.key === key)!.text.split("\n");
  const all = Object.values(GUARD).reduce((words, extra) => words.replaceAll(extra, ""), said.join("\n"));
  let part: string | undefined;
  let line: number | undefined;
  let text = "";
  const inFile = /^ *line (\d+) \([^)]+\): (.+)/m.exec(all);
  const inPart = /^ *(.+?), line (\d+)(?: \([^)]+\))?: (.+)/m.exec(all.replace(/^\[.*?\] \w+: /gm, ""));
  const quoted = /(?:error|Error): ([^\n]+)[^]*?\n([^\n]*)\n[ \t]*\^/.exec(all);
  if (inFile) {
    const at = Number(inFile[1]);
    part = parts.findLast(({ key }) => first[key] <= at)?.key;
    if (part) line = at - first[part];
    text = all.slice(all.indexOf(inFile[2]));
  } else if (inPart) {
    const [, owner, name, step] = /^(?:(?:kernel|pass) '(\w+)'|(\w+ step \d+).*|.*)$/.exec(inPart[1])!;
    const [input, , count] = (name ?? "").split(" ");
    const key = owner ?? (name ? parts.filter((one) => one.key.startsWith(`${input}.step.`))[Number(count)]?.key : inPart[1].replace(" ", ".")) ?? step;
    if (parts.some((one) => one.key === key)) {
      part = key;
      line = Number(inPart[2]) - 2;
    }
    text = all.slice(all.indexOf(inPart[3]));
  } else if (quoted) {
    const wanted = quoted[2].trim();
    const places = texts.flatMap(({ part, text, old }) => text.split("\n").flatMap((row, i) => (row.trim() === wanted ? [{ key: part.key, i, fresh: !old.has(row) }] : [])));
    const place = places.find(({ fresh }) => fresh) ?? places.find(({ key }) => key in edits) ?? places[0];
    part = place?.key;
    line = place?.i;
    text = all.slice(all.indexOf(quoted[1]));
  }
  if (!part) {
    text ||= said.find((one) => !/is invalid due to a previous error/.test(one)) ?? "";
    const named = /the (\w+) body/.exec(text)?.[1] ?? (/^helpers/.test(text) ? "helpers" : undefined);
    const edited = parts.filter(({ key }) => key in edits);
    const own = /^\W*(?:\w+: )?line (\d+): /i.exec(text);
    const taken = /'(\w+)' is also declared|fn (\w+) has the same/.exec(text);
    const word = taken?.[1] ?? taken?.[2];
    const rows = word ? texts.flatMap(({ part, text }) => text.split("\n").flatMap((row, i) => (new RegExp(`\\b(?:let|var|const|fn)\\s+${word}\\b`).test(row) ? [{ key: part.key, i }] : []))) : [];
    part = rows[0]?.key ?? (/non-empty/.test(text) ? texts.find(({ text }) => !text.trim())?.part.key : (parts.find(({ key }) => key === named)?.key ?? (edited.length === 1 ? edited[0].key : undefined)));
    line = rows[0]?.i ?? (own ? Number(own[1]) - 2 : undefined);
    if (part && line === undefined) line = Math.max(0, /return/.test(text) ? Math.max(rowsOf(part).findLastIndex((row) => /\breturn\b/.test(row)), rowsOf(part).findLastIndex((row) => bare(row))) : 0);
  }

  if (part && line !== undefined) {
    const rows = rowsOf(part);
    line = Math.max(0, Math.min(rows.length - 1, line));
    // Thiếu dấu chấm phẩy thì trình biên dịch chỉ vào chữ kế tiếp, thường đã ở dòng sau.
    if (/expected ';'/.test(text)) {
      let up = line - 1;
      while (up >= 0 && !bare(rows[up])) up--;
      if (up >= 0 && !/[;{},]$/.test(bare(rows[up]))) line = up;
    }
  }
  const rows = part ? rowsOf(part) : [];
  const row = rows[line ?? 0] ?? "";
  const { props = {}, inputs = {} } = (ir as { definition: { props?: object; inputs?: object } }).definition;
  const made = Array.from(rows.join("\n").matchAll(/\b(?:let|var|const)\s+(\w+)/g), ([, name]) => name);
  const helpers = Array.from(texts.map(({ text }) => text).join("\n").matchAll(/\bfn\s+(\w+)/g), ([, name]) => name);
  const here = {
    rows,
    line: line ?? 0,
    values: [...VALUES.split(" "), ...Object.keys(props), ...Object.keys(inputs), ...made],
    functions: [...FUNCTIONS.split(" "), ...Object.keys(inputs), ...helpers],
    members: Array.from(code.matchAll(/\.(\w+)|(\w+): "?(?:f32|vec|u32)/g), (found) => found[1] ?? found[2]),
  };
  for (const [sound, tone] of TONES) {
    const found = sound.exec(text);
    if (found) return tell(part, line, rows, tone(found, row, here));
  }
  const own = text.split("\n", 1)[0].replace(/^wgsl: |^\[[^\]]+\] (?:\w+: )?/, "").replace(/\s*\u2014\s*/g, ", ").trim();
  return { part, line, text: own && !/previous error|validation/i.test(own) ? `${own[0].toUpperCase()}${own.slice(1)}${/[.!?]$/.test(own) ? "" : "."}` : "The graphics card does not take this code." };
}
