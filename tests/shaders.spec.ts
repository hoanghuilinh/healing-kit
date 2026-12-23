import { expect, test, type Page } from "@playwright/test";

import shaders from "../lib/generated/shader-names.json" with { type: "json" };

// Chạy với WebGPU vẽ bằng CPU (cờ ở playwright.config.ts). Phần trang web không cần WebGPU thì nằm ở site.spec.ts.

/** Gom lỗi console và lỗi trang, trừ cảnh báo của chính bộ vẽ giả lập. */
function errors(page: Page) {
  const list: string[] = [];
  page.on("pageerror", (error) => list.push(error.message));
  page.on("console", (message) => message.type() === "error" && list.push(message.text()));
  page.on("request", (request) => /shaders\.com/.test(request.url()) && list.push(`gọi ra ngoài: ${request.url()}`));
  return list;
}

/** Các màu khác nhau trong ảnh chụp, gộp những màu gần nhau (mỗi kênh một chữ số hex). Khung trống thì chỉ có một. */
async function colors(page: Page) {
  const shot = (await page.screenshot()).toString("base64");
  return page.evaluate(async (shot) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${shot}`)).blob());
    const pen = new OffscreenCanvas(80, 60).getContext("2d")!;
    pen.drawImage(image, 0, 0, 80, 60);
    const { data } = pen.getImageData(0, 0, 80, 60);
    const seen = new Set<number>();
    for (let i = 0; i < data.length; i += 4) seen.add(((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4));
    return [...seen];
  }, shot);
}
const order = (page: Page, message: object) => page.evaluate((message) => window.postMessage(message, location.origin), message);

for (const { id } of shaders)
  test(`${id}: chạy được, không lỗi, không trống`, async ({ page }) => {
    const list = errors(page);
    await page.setViewportSize({ width: 480, height: 360 });
    await page.goto(`/preview/shader?id=${id}&theme=light`);
    await expect(page.locator(id === "html-in-canvas" ? "canvas" : "[data-state=live]").first()).toBeAttached({ timeout: 90_000 });
    // Ảnh tĩnh lót dưới phải nhường chỗ, nếu không thì đang đếm màu của nó chứ không phải của shader.
    await page.addStyleTag({ content: "[data-state] > img { visibility: hidden }" });
    // Solid Color thì đúng là chỉ có một màu, và phải là màu của nó.
    if (id === "solid-color") await expect.poll(() => colors(page), { timeout: 20_000 }).toEqual([0xe52]);
    else await expect.poll(async () => (await colors(page)).length, { timeout: 20_000 }).toBeGreaterThan(2);
    expect(list).toEqual([]);
  });

// Khung Shader Stage lo việc đứng yên cho mọi shader, nên thử mỗi kiểu một món.
for (const id of ["aurora", "twirl", "ink-flow", "page-peel", "video-texture"])
  test(`${id}: giảm chuyển động thì đứng yên`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 480, height: 360 });
    await page.goto(`/preview/shader?id=${id}`);
    await expect(page.locator("[data-state=held]")).toBeAttached({ timeout: 90_000 });
    await page.waitForTimeout(1200);
    const first = await page.screenshot();
    await page.waitForTimeout(700);
    expect(first.equals(await page.screenshot())).toBe(true);
    expect((await colors(page)).length).toBeGreaterThan(2);
  });

test("ảnh kéo giãn ở mép không để lộ khoảng trống", async ({ page }) => {
  // Cỡ khung này làm gói gốc làm tròn số lệch: không có phần phóng 0,2% thì gần nửa khung là khoảng trống.
  await page.setViewportSize({ width: 824, height: 608 });
  await page.goto("/preview/shader?id=twirl&theme=light");
  await page.addStyleTag({ content: "html, body, body * { background: #f0f !important } img { visibility: hidden }" });
  await expect(page.locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
  await order(page, { kit: "props", props: { center: { x: 0.25, y: 0.3 }, intensity: 2.4 } });
  await page.waitForTimeout(1500);
  const shot = (await page.screenshot()).toString("base64");
  const empty = await page.evaluate(async (shot) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${shot}`)).blob());
    const pen = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
    pen.drawImage(image, 0, 0);
    const { data } = pen.getImageData(0, 0, image.width, image.height);
    let n = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] > 240 && data[i + 1] < 40 && data[i + 2] > 240) n++;
    return n / (data.length / 4);
  }, shot);
  expect(empty).toBeLessThan(0.001);
});

test("trang shader: chỉnh màu thì hình đổi theo, xem được trên ảnh khác", async ({ page }) => {
  const list = errors(page);
  await page.goto("/shaders/duotone");
  const frame = page.frameLocator("iframe");
  await expect(frame.locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
  const canvas = frame.locator("canvas").first();
  const before = await canvas.screenshot();
  await page.getByRole("button", { name: "New colors" }).click();
  await expect(async () => expect((await canvas.screenshot()).equals(before)).toBe(false)).toPass({ timeout: 20_000 });
  await page.getByRole("button", { name: "Petals", exact: true }).click();
  await expect(frame.locator("img[src='/art/petals.webp']")).toBeAttached();
  await expect(page).toHaveURL(/picture=petals/);
  expect(list).toEqual([]);
});

test("tường shader: rê chuột vào thì chạy, rời đi thì dừng", async ({ page }) => {
  await page.goto("/shaders?q=satin");
  const card = page.locator("[data-work]").first();
  await expect(card).toContainText("Satin");
  await card.hover();
  await expect(card.locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
  await page.mouse.move(5, 5);
  await expect(card.locator("canvas")).toHaveCount(0);
});
