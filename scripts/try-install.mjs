// Dựng một dự án Next.js trống, cài mọi component và mọi shader bằng shadcn CLI, đặt demo cùng code của Shader Mixer lên trang rồi build.
// node scripts/try-install.mjs [thư mục]   Không ghi gì vào repo này.
import { execSync, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import "./ts.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const dir = process.argv[2] ? path.resolve(process.argv[2]) : mkdtempSync(path.join(tmpdir(), "kit-"));
const app = path.join(dir, "app-trong");
const run = (cmd, cwd = app) => execSync(cmd, { cwd, stdio: ["ignore", "inherit", "inherit"], env: { ...process.env, CI: "1", NEXT_TELEMETRY_DISABLED: "1" } });
const read = (name) => JSON.parse(readFileSync(path.join(ROOT, `lib/generated/${name}.json`), "utf8"));
const catalog = read("catalog").filter((c) => c.status === "stable");
const shaders = read("shaders");

mkdirSync(dir, { recursive: true });
rmSync(app, { recursive: true, force: true });
run(`npx --yes create-next-app@latest app-trong --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm --yes`, dir);
const shadcn = path.join(ROOT, "node_modules/.bin/shadcn");
run(`${shadcn} init --yes --defaults`);

// Component dùng component khác trỏ về GitHub, tức là bản đã merge. Ở đây trỏ về chính bản đang thử.
const repo = readFileSync(path.join(ROOT, "public/r", "pricing-fit.json"), "utf8").match(/"([\w-]+\/[\w-]+)\/number-roll"/)[1];
const server = spawn(process.execPath, ["-e", `
  const { readFileSync } = require("node:fs");
  require("node:http").createServer((req, res) => {
    const name = /^\\/r\\/([a-z0-9-]+)\\.json$/.exec(req.url)?.[1];
    if (!name) return res.writeHead(404).end();
    res.setHeader("content-type", "application/json");
    res.end(readFileSync(${JSON.stringify(path.join(ROOT, "public/r"))} + "/" + name + ".json", "utf8").replace(/"${repo.replace("/", "\\/")}\\/([a-z0-9-]+)"/g, '"http://localhost:3300/r/$1.json"'));
  }).listen(3300);
`], { stdio: "ignore" });
try {
  await new Promise((done) => setTimeout(done, 1000));
  run(`${shadcn} add --yes --overwrite ${[...catalog, ...shaders].map((c) => `http://localhost:3300/r/${c.slug}.json`).join(" ")}`);
} finally {
  server.kill();
}

// Trang thử dùng đúng đoạn Usage mà website cho copy.
const details = read("details");
for (const { slug } of catalog) {
  mkdirSync(path.join(app, "app/try", slug), { recursive: true });
  writeFileSync(path.join(app, "app/try", slug, "page.tsx"), `"use client";\n${details[slug].usage.replace(" data-kit-props", "")}`);
}
// Shader thì gom vào một trang: Next vẫn soát kiểu từng file và vẽ trước từng món trên máy chủ, mà không phải đóng gói engine mỗi món một lần.
const looks = read("shader-details");
mkdirSync(path.join(app, "app/try/shaders/all"), { recursive: true });
for (const { id } of shaders) writeFileSync(path.join(app, "app/try/shaders/all", `${id}.tsx`), `"use client";\n${looks[id].usage}`);
writeFileSync(
  path.join(app, "app/try/shaders/page.tsx"),
  `${shaders.map(({ id }, i) => `import S${i} from "./all/${id}";`).join("\n")}\n\nexport default function Page() {\n  return (\n    <>\n${shaders.map((_, i) => `      <S${i} />`).join("\n")}\n    </>\n  );\n}\n`,
);

// Code mà Shader Mixer viết ra.
const { mixCode, mixUsage, nameMix, readMix } = await import("../lib/mix.ts");
const mixes = JSON.parse(readFileSync(path.join(ROOT, "data/mixes.json"), "utf8")).start.map(({ mix }, i) => mixCode(readMix(new URLSearchParams(mix)), undefined, nameMix(i ? `Mix ${i}` : "")).map(({ text }) => text).join(""));
mkdirSync(path.join(app, "app/try/mix/all"), { recursive: true });
writeFileSync(path.join(app, "components/ui/shader-mix.tsx"), mixes[0]);
writeFileSync(path.join(app, "app/try/mix/all/usage.tsx"), `"use client";\n${mixUsage()}`);
mixes.forEach((code, i) => writeFileSync(path.join(app, `app/try/mix/all/mix-${i}.tsx`), code));
writeFileSync(
  path.join(app, "app/try/mix/page.tsx"),
  `import Example from "./all/usage";\n${mixes.map((_, i) => `import M${i} from "./all/mix-${i}";`).join("\n")}\n\nexport default function Page() {\n  return (\n    <>\n      <Example />\n${mixes.map((_, i) => `      <M${i} className="h-96" />`).join("\n")}\n    </>\n  );\n}\n`,
);
run("npm run build");
console.log(`Cài và build ${catalog.length} component, ${shaders.length} shader, ${mixes.length} chồng của Shader Mixer ở dự án trống: đạt (${app})`);
