import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

import sets from "../data/sets.json" with { type: "json" };
import catalog from "../lib/generated/catalog.json" with { type: "json" };
import shaders from "../lib/generated/shader-names.json" with { type: "json" };
import { mixCode, readMix } from "../lib/mix";
import { writeMix } from "../lib/mix-link";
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

test("llms.txt: mọi ví dụ cho Mixer đều được trang hiểu trọn vẹn, và đoạn code đi kèm đúng như trang viết ra", () => {
  const text = readFileSync("out/llms.txt", "utf8");
  const list = text.slice(text.indexOf("More for a mix:"), text.indexOf("Most numbers can move"));
  const links = [...list.matchAll(/`((?:\d\.\w+|tone)=[^`]*)`/g)].map(([, link]) => link);
  expect(links).toHaveLength(9);
  for (const link of links) {
    // Lớp làm mask phải tự vẽ ra gì đó, nên thế chỗ hiệu ứng bằng một hình.
    const stack = `image-texture.radial-gradient.${link.includes("mask") ? "circle" : "blur"}.group`;
    const kept = writeMix(readMix(new URLSearchParams(`mix=${stack}&${link}`)));
    for (const [key, value] of new URLSearchParams(link)) expect(kept.get(key), link).toBe(value);
  }
  const code = (mix: string) => mixCode(readMix(new URLSearchParams(mix))).map((piece) => piece.text).join("").replace(/\s+/g, " ");
  const circle = code("mix=circle&1.radius=120px&1.center=24px+24px&1.origin=top-left");
  for (const props of ['radius="120px"', 'origin="top-left" center={{ x: "24px", y: "24px" }}']) for (const place of [circle, text]) expect(place).toContain(props);
  for (const [form, props] of [["svg", 'type: "svg", svgUrl: "/your-logo.svg"'], ["mesh3D", 'type: "mesh3D", meshUrl: "/your-model.glb"']]) for (const place of [code(`mix=chrome&1.shape=${form}`), text]) expect(place).toContain(props);
});
