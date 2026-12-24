import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

import sets from "../data/sets.json" with { type: "json" };
import catalog from "../lib/generated/catalog.json" with { type: "json" };
import shaders from "../lib/generated/shader-names.json" with { type: "json" };
import { readFollow, readMotion, writeMotion } from "../lib/motion";

const pages = ["", "/components", "/shaders", "/shaders/mix", "/sets", ...sets.map(({ slug }) => `/sets/${slug}`), "/docs", "/changelog", ...catalog.map(({ slug }) => `/components/${slug}`), ...shaders.map(({ id }) => `/shaders/${id}`)];

/** Đọc thẳng HTML tĩnh, đúng thứ máy tìm kiếm và ứng dụng chat nhận được. */
const html = (path: string) => readFileSync(`out${path || "/index"}.html`, "utf8");
const attr = (page: string, key: string) => page.match(new RegExp(`<(?:meta|link)[^>]*(?:name|property|rel)="${key}"[^>]*(?:content|href)="([^"]*)"`))?.[1] ?? "";

test("mỗi trang có tên, mô tả, địa chỉ chuẩn và ảnh chia sẻ riêng", () => {
  const titles = new Set<string>();
  for (const path of pages) {
    const page = html(path);
    const title = page.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
    expect(titles.has(title), `trùng title ${path}`).toBe(false);
    titles.add(title);
    expect(title.length, title).toBeGreaterThan(15);
    expect(title.length, title).toBeLessThanOrEqual(75);
    expect(attr(page, "description").length, path).toBeGreaterThan(40);
    expect(new URL(attr(page, "canonical")).pathname, path).toBe(path || "/");
    expect(new URL(attr(page, "og:url")).pathname, path).toBe(path || "/");
    expect(existsSync(`public${new URL(attr(page, "og:image")).pathname}`), path).toBe(true);
    expect(attr(page, "og:title"), path).toBeTruthy();
    expect(attr(page, "og:image:alt"), path).toBeTruthy();
  }
});

test("dữ liệu có cấu trúc đọc được, trang xem thử không lên máy tìm kiếm", () => {
  for (const { slug, title } of catalog) {
    const data = JSON.parse(html(`/components/${slug}`).match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1]);
    expect(data["@graph"][0].name).toBe(title);
    expect(attr(html(`/preview/${slug}`), "robots")).toContain("noindex");
  }
  for (const { id, title } of shaders) {
    const data = JSON.parse(html(`/shaders/${id}`).match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1]);
    expect(data["@graph"][0].name).toBe(title);
  }
  for (const path of ["/preview/shader", "/preview/mix"]) expect(attr(html(path), "robots")).toContain("noindex");
  const map = readFileSync("out/sitemap.xml", "utf8");
  const llms = readFileSync("out/llms.txt", "utf8");
  for (const path of pages) expect(map).toContain(`${path}</loc>`);
  for (const { slug } of catalog) expect(llms).toContain(`/components/${slug})`);
  for (const { id } of shaders) expect(llms).toContain(`/shaders/${id})`);
});

test("llms.txt: chuyển động viết mẫu trên link thì trang đọc được, và đúng bằng đoạn code đi kèm", () => {
  const lines = [...readFileSync("out/llms.txt", "utf8").matchAll(/^- .*?`\w+=([a-z]+\+[^`]*)`.*?`(?:\w+=)?\{(\{ type: .*? \})\}`/gm)];
  expect(lines).toHaveLength(4);
  for (const [, link, code] of lines) {
    const text = link.replaceAll("+", " ");
    const motion = readFollow(text) ?? readMotion(text, [0, 360])!;
    expect(writeMotion(motion)).toBe(text);
    expect(motion).toEqual(new Function(`return ${code}`)());
  }
});
