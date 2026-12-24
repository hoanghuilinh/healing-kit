// Đọc lời của trình biên dịch: hỏng ở đoạn nào, dòng nào, và nói lại cho người chưa quen WGSL cũng hiểu.
import { firstLines, GUARD, partText, withoutNotes, type Edits, type Live } from "./live";

export interface Trouble {
  /** Đoạn nào, và dòng thứ mấy trong đoạn, đếm từ 0. Không có khi trình biên dịch không nói. */
  part?: string;
  line?: number;
  text: string;
}

const FUNCTIONS =
  "abs acos all any asin atan atan2 ceil clamp cos cosh cross degrees determinant distance dot dpdx dpdy exp exp2 floor fma fract fwidth inverseSqrt length log log2 max min mix modf normalize pow radians reflect refract round saturate select sign sin sinh smoothstep sqrt step tan tanh textureDimensions textureLoad textureSample textureSampleLevel transpose trunc f32 i32 u32 bool vec2f vec3f vec4f mat2x2f mat3x3f array";
const VALUES = "uv time aspect viewport pointer pointerVelocity pointerDown pointerOver pointerPresence idle dt frame child";
/** Tên quen tay từ GLSL, HLSL hay ShaderToy, và chữ dùng thay ở đây. */
const ABROAD: Record<string, string> = {
  lerp: "mix(a, b, t)",
  frac: "fract(x)",
  mod: "a % b",
  fmod: "a % b",
  float: "f32(x)",
  int: "i32(x)",
  iTime: "time",
  iMouse: "pointer",
  iResolution: "viewport",
  fragCoord: "uv * viewport",
  gl_FragCoord: "uv * viewport",
  texture: "textureSampleLevel",
  texture2D: "textureSampleLevel",
  PI: "3.14159",
};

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
  return near ? ` Did you mean ${near.name}?` : "";
}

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
const list = (types: string[]) => types.map(plain).join(" and ");
const count = (n: number, one: string) => (n === 1 ? `1 ${one}` : `${n} ${one}s`);

/** Lời nói lại, theo câu của trình biên dịch. `row` là dòng code bị chỉ. */
const TONES: [RegExp, (found: string[], row: string, names: { values: string[]; functions: string[]; members: string[] }) => string][] = [
  [
    /unresolved (?:value|identifier|type) '([^']+)'/,
    ([, name], row, { values }) =>
      ABROAD[name]
        ? `${name} is called something else here. Write ${ABROAD[name]}.`
        : new RegExp(`^\\s*${name}\\s*=(?!=)`).test(row)
          ? `There is no ${name} yet. Write let in front of it to make one.`
          : `There is nothing called ${name} here.${meant(name, values)}`,
  ],
  [/unresolved call target '([^']+)'/, ([, name], _, { functions }) => (ABROAD[name] ? `There is no ${name} here. Write ${ABROAD[name]}.` : `There is no function called ${name}.${meant(name, functions)}`)],
  [/struct member (\w+) not found/, ([, name], _, { members }) => `There is no ${name} in it.${meant(name, members)}`],
  [/expected ';'/, () => "This line needs a ; at the end."],
  [/only struct, fn and const declarations can sit here \(found '(\w+)'\)/, ([, word]) => `Out here a line can start with fn, struct or const, and this one starts with ${word}.`],
  [/expected '=' for assignment/, (_, row) => (/^\s*(?:int|float|bool|double|vec\d|mat\d)\s/.test(row) ? `Write let in place of ${/\w+/.exec(row)![0]}.` : "This line is not finished. An = was expected.")],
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
  [/no matching (?:overload|operator)? ?for '?operator ?(\S+) \((.*)\)/, ([, sign, given]) => `${pieces(given).map(plain).join(` ${sign} `)} does not work. Both sides have to be the same size.`],
  [
    /no matching call to '(\w+)[^(]*\((.*)\)'[^]*?'\1[^(]*\(([^)]*)\)|no matching call to '(\w+)[^(]*\((.*)\)'/,
    ([, name, given, wanted, alone, all]) => {
      const types = pieces(given ?? all);
      const wants = wanted === undefined ? types.length : pieces(wanted).length;
      return wants === types.length ? `${name ?? alone} does not work with ${list(types)}.` : `${name} takes ${count(wants, "value")}, and this gives it ${types.length}.`;
    },
  ],
  [/(?:structure constructor|call to '?\w+'?|function call) (?:has )?too (?:few|many) (?:inputs|arguments)\D*(\d+)\D+(\d+)/, ([, wants, gets]) => `This takes ${count(Number(wants), "value")}, and it gets ${gets}.`],
  [/too (?:few|many) arguments in call to '(\w+)', expected (\d+), got (\d+)/, ([, name, wants, gets]) => `${name} takes ${count(Number(wants), "value")}, and this gives it ${gets}.`],
  [/cannot assign to '(?:let|const) (\w+)'/, ([, name]) => `${name} was made with let, so it cannot change. Make it with var.`],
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

/** Ngoặc không khép, khép thừa hay chú thích bỏ dở: trình biên dịch kêu ở tận dòng sau, còn mình thì chỉ được đúng chỗ. */
function unbalanced(text: string): { at: number; text: string } | null {
  const open: { at: number; mark: string }[] = [];
  const ends: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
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
const bare = (row = "") => row.replace(/\/\/.*/, "").trim();

export function readTrouble(said: string[], { ir, parts }: Live, code: string, edits: Edits): Trouble {
  const texts = parts.map((part) => ({ part, text: edits[part.key] ?? partText(code, part), old: new Set(partText(code, part).split("\n")) }));
  const lineAt = (text: string, at: number) => text.slice(0, at).split("\n").length - 1;
  for (const { part, text } of texts) {
    const loose = unbalanced(text);
    if (loose) return { part: part.key, line: lineAt(text, loose.at), text: loose.text };
    const odd = /[`#$"'\\?]|\p{Extended_Pictographic}/u.exec(withoutNotes(text));
    if (odd) return { part: part.key, line: lineAt(text, odd.index), text: odd[0] === "?" ? "There is no ? : here. Write select(no, yes, test)." : `A ${odd[0]} does not belong in shader code.` };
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
  const row = part && line !== undefined ? rowsOf(part)[line] : "";
  const { props = {}, inputs = {} } = (ir as { definition: { props?: object; inputs?: object } }).definition;
  const here = part ? rowsOf(part).join("\n") : "";
  const made = Array.from(here.matchAll(/\b(?:let|var|const)\s+(\w+)/g), ([, name]) => name);
  const helpers = Array.from(texts.map(({ text }) => text).join("\n").matchAll(/\bfn\s+(\w+)/g), ([, name]) => name);
  const names = {
    values: [...VALUES.split(" "), ...Object.keys(props), ...Object.keys(inputs), ...made],
    functions: [...FUNCTIONS.split(" "), ...Object.keys(inputs), ...helpers],
    members: Array.from(code.matchAll(/\.(\w+)|(\w+): "?(?:f32|vec|u32)/g), (found) => found[1] ?? found[2]),
  };
  for (const [sound, tone] of TONES) {
    const found = sound.exec(text);
    if (found) return { part, line, text: tone(found, row, names) };
  }
  const own = text.split("\n", 1)[0].replace(/^wgsl: |^\[[^\]]+\] (?:\w+: )?/, "").replace(/\s*\u2014\s*/g, ", ").trim();
  return { part, line, text: own && !/previous error|validation/i.test(own) ? `${own[0].toUpperCase()}${own.slice(1)}${/[.!?]$/.test(own) ? "" : "."}` : "The graphics card does not take this code." };
}
