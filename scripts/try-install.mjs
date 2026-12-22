// Dựng một dự án Next.js trống, cài mọi component bằng shadcn CLI, đặt demo lên trang rồi build.
// node scripts/try-install.mjs [thư mục]   Không ghi gì vào repo này.
import { execSync, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const dir = process.argv[2] ? path.resolve(process.argv[2]) : mkdtempSync(path.join(tmpdir(), "kit-"));
const app = path.join(dir, "app-trong");
const run = (cmd, cwd = app) => execSync(cmd, { cwd, stdio: ["ignore", "inherit", "inherit"], env: { ...process.env, CI: "1", NEXT_TELEMETRY_DISABLED: "1" } });
const catalog = JSON.parse(readFileSync(path.join(ROOT, "lib/generated/catalog.json"), "utf8")).filter((c) => c.status === "stable");

mkdirSync(dir, { recursive: true });
rmSync(app, { recursive: true, force: true });
run(`npx --yes create-next-app@latest app-trong --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm --yes`, dir);
const shadcn = path.join(ROOT, "node_modules/.bin/shadcn");
run(`${shadcn} init --yes --defaults`);

const server = spawn(path.join(ROOT, "node_modules/.bin/serve"), [path.join(ROOT, "public"), "-l", "3300", "-L"], { stdio: "ignore" });
try {
  await new Promise((done) => setTimeout(done, 1500));
  run(`${shadcn} add --yes --overwrite ${catalog.map((c) => `http://localhost:3300/r/${c.slug}.json`).join(" ")}`);
} finally {
  server.kill();
}

// Trang thử dùng đúng đoạn Usage mà website cho copy.
const details = JSON.parse(readFileSync(path.join(ROOT, "lib/generated/details.json"), "utf8"));
for (const { slug } of catalog) {
  mkdirSync(path.join(app, "app/try", slug), { recursive: true });
  writeFileSync(path.join(app, "app/try", slug, "page.tsx"), `"use client";\n${details[slug].usage.replace(" data-kit-props", "")}`);
}
run("npm run build");
console.log(`Cài và build ${catalog.length} component ở dự án trống: đạt (${app})`);
