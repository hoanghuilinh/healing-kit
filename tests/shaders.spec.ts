import { readFileSync } from "node:fs";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

import mixes from "../data/mixes.json" with { type: "json" };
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
/** Màu ở một điểm của khung, tính theo phần của chiều ngang và chiều dọc. */
async function ink(page: Page, [x, y]: readonly number[]) {
  const { data, info } = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const i = (Math.floor(y * info.height) * info.width + Math.floor(x * info.width)) * 3;
  const [r, g, b] = data.subarray(i, i + 3);
  return r + g + b > 600 ? "sáng" : r + g + b < 160 ? "tối" : `${r} ${g} ${b}`;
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

for (const [path, picture] of [["/shaders/aurora", "aurora"], ["/shaders/mix", "mix-honey"]])
  test(`${path}: mạng chậm thì ảnh tĩnh ở lại tới khi shader vẽ được`, async ({ page }) => {
    let arrive = () => {};
    const engine = new Promise<void>((done) => (arrive = done));
    await page.route(/\.js(\?|$)/, async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      if (body.includes("GpuUnavailableError")) await engine;
      await route.fulfill({ response, body });
    });
    await page.goto(path);
    const still = page.locator(`img[src="/shaders/${picture}.webp"][fetchpriority="high"]`);
    await expect(page.frameLocator("iframe").locator("main")).toBeAttached();
    await page.waitForTimeout(7000);
    await expect(still).toBeVisible();
    arrive();
    await expect(page.frameLocator("iframe").locator("[data-state=live]")).toBeAttached({ timeout: 60_000 });
    await expect(still).toHaveCount(0);
    // Trang còn đang tải thêm file khi test đã xong.
    await page.unrouteAll({ behavior: "ignoreErrors" });
  });

// Khung Shader Stage lo việc đứng yên cho mọi shader, nên thử mỗi kiểu một món.
for (const id of ["aurora", "twirl", "ink-flow", "page-peel", "video-texture", "ink-fall"])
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

test("trang shader: đổi kiểu hình lúc đang chạy thì ra đúng hình như khi mở thẳng", async ({ page }) => {
  // Đứng yên và tốc độ 0, để hình chỉ khác khi thông số khác.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const open = async (path: string) => {
    await page.goto(path);
    await expect(page.frameLocator("iframe").locator("[data-state=held]")).toBeAttached({ timeout: 90_000 });
  };
  const picture = async () => sharp(await page.locator("iframe").screenshot()).removeAlpha().raw().toBuffer();
  await open("/shaders/plastic?speed=0&shape=ringSDF");
  const ring = await picture();
  await open("/shaders/plastic?speed=0");
  expect(apart(await picture(), ring)).toBeGreaterThan(5);
  // Engine mà quên đổi kiểu thì hình vẫn đổi: khối cũ ở cỡ khác. Nên phải so với bản mở thẳng.
  await page.getByRole("combobox", { name: "Kind" }).selectOption({ label: "Ring" });
  await expect.poll(async () => apart(await picture(), ring), { timeout: 20_000 }).toBeLessThan(0.5);
});

test("núm chuyển động: bấm là chạy, bấm nữa là đứng yên đúng như cũ", async ({ page }) => {
  const list = errors(page);
  await page.goto("/shaders/twirl?intensity=1");
  const frame = page.frameLocator("iframe");
  await expect(frame.locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
  const canvas = frame.locator("canvas").first();
  const still = async () => {
    let now = await canvas.screenshot();
    await expect(async () => {
      const last = now;
      await page.waitForTimeout(400);
      now = await canvas.screenshot();
      expect(now.equals(last)).toBe(true);
    }).toPass({ timeout: 20_000 });
    return now;
  };
  const before = await still();
  const mark = page.getByRole("button", { name: "Set Intensity in motion" });
  await mark.click();
  for (let i = 0; i < 2; i++) {
    const last = await canvas.screenshot();
    await expect(async () => expect((await canvas.screenshot()).equals(last)).toBe(false)).toPass({ timeout: 20_000 });
  }
  await mark.click();
  expect((await still()).equals(before)).toBe(true);
  expect(list).toEqual([]);
});

const starters = Object.entries(JSON.parse(readFileSync("lib/generated/shader-details.json", "utf8")) as Record<string, { live?: { tries: { name: string }[] } }>).flatMap(([id, { live }]) => (live ? [{ id, tries: live.tries }] : []));
/** Khung xem đã trả lời lần sửa gần nhất, và nói thế này. */
const answer = async (page: Page, text: string | RegExp) => {
  const said = page.locator("#live-said");
  await expect(said).toHaveAttribute("aria-busy", "false", { timeout: 60_000 });
  await expect(said).toContainText(text);
};

for (const { id, tries } of starters)
  test(`sửa code ${id}: thay đổi mẫu nào cũng chạy, không lỗi`, async ({ page }) => {
    const list = errors(page);
    await page.setViewportSize({ width: 1024, height: 500 });
    await page.goto(`/shaders/${id}?edit=1`);
    expect(tries.length).toBeGreaterThan(2);
    for (const { name } of tries) {
      const button = page.getByRole("button", { name, exact: true });
      await button.click();
      await answer(page, /^Your version is running\. You changed line \d+\.$/);
      await button.click();
    }
    await answer(page, /^Change any of the shaded lines/);
    expect(list).toEqual([]);
  });

/** Khung xem trên trang, dạng điểm ảnh. */
async function framed(page: Page) {
  const { x, y, width, height } = (await page.locator("iframe").boundingBox())!;
  return sharp(await page.screenshot({ clip: { x, y, width, height } })).removeAlpha().raw().toBuffer();
}
/** Hai ảnh khác nhau bao nhiêu phần trăm. */
const apart = (a: Buffer, b: Buffer) => (100 * a.reduce((sum, value, i) => sum + Number(Math.abs(value - b[i]) > 8), 0)) / a.length;

test("sửa code: gõ sai thì nói đúng dòng mà hình vẫn giữ, sửa lại là chạy; vòng lặp vô tận không treo trang", async ({ page }) => {
  // Giảm chuyển động thì hình đứng yên, nên so được từng điểm.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1024, height: 500 });
  await page.goto("/shaders/pill?edit=1");
  const held = page.frameLocator("iframe").locator("[data-state=held]").first();
  await expect(held).toBeAttached({ timeout: 60_000 });
  const box = page.getByRole("textbox", { name: /^Shader code/ });
  const original = await box.inputValue();
  await page.waitForTimeout(400);
  const before = await framed(page);

  await box.fill(original.replace("sdRoundBox", "sdRoundBx"));
  await answer(page, "Line 25: There is no function called sdRoundBx. Did you mean sdRoundBox? The picture shows the original.");
  await expect(page.locator(".live .line[data-bad]")).toHaveCount(1);
  await expect(box).toHaveAttribute("aria-invalid", "true");
  expect(apart(before, await framed(page))).toBeLessThan(0.5);

  await box.fill(original.replace("return d;", "return d + 0.05;"));
  await answer(page, "Your version is running. You changed line 26.");
  await expect(page.locator(".live .line[data-bad]")).toHaveCount(0);
  await expect.poll(async () => apart(before, await framed(page)), { timeout: 20_000 }).toBeGreaterThan(5);

  await box.fill(original.replace("return d;", "loop { }\nreturn d;"));
  await answer(page, "Your version is running.");
  await page.getByRole("button", { name: "Original", exact: true }).click();
  await answer(page, "Change any of the shaded lines");
  await expect.poll(async () => apart(before, await framed(page)), { timeout: 20_000 }).toBeLessThan(0.5);
});

test("sửa code: Fix it sửa đúng chỗ rồi chạy, Ctrl + . cũng thế; undo một lần là về lúc gõ sai", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1024, height: 500 });
  await page.goto("/shaders/pill?edit=1");
  await expect(page.frameLocator("iframe").locator("[data-state=held]").first()).toBeAttached({ timeout: 60_000 });
  const box = page.getByRole("textbox", { name: /^Shader code/ });
  const fix = page.getByRole("button", { name: "Fix it" });
  const original = await box.inputValue();
  /** Chữ nằm ngay trước con trỏ trong ô gõ. */
  const behind = () => box.evaluate((area: HTMLTextAreaElement) => document.activeElement === area && area.value.slice(0, area.selectionStart).split("\n").at(-1)!.trim());

  const wrong = original.replace("sdRoundBox", "sdRoundBx");
  await box.fill(wrong);
  await answer(page, "Did you mean sdRoundBox?");
  await fix.click();
  await expect(box).toHaveValue(original);
  await expect.poll(behind).toBe("let d = sdRoundBox");
  await answer(page, "Change any of the shaded lines");
  await expect(fix).toHaveCount(0);
  await page.keyboard.press("Control+z");
  await expect(box).toHaveValue(wrong);
  await answer(page, "Did you mean sdRoundBox?");

  await box.fill(original.replace("return d;", "float e = 0.05;\n    return d + e;"));
  await answer(page, "Line 26: A line does not start with float here. Write let e.");
  await page.keyboard.press("Control+.");
  await expect(box).toHaveValue(/\n    let e = 0\.05;\n/);
  expect(await behind()).toBe("let");
  await answer(page, "Your version is running.");

  // Quên dấu chấm phẩy ở dòng cuối thì trình biên dịch chỉ vào dấu ngoặc ở dưới, ngoài đoạn này.
  await box.fill(original.replace("return d;", "return d"));
  await answer(page, "Line 26: This line needs a ; at the end.");
  // Có hai cách sửa thì để người viết tự chọn.
  await box.fill(original.replace("vec2f(width, height)", "vec3f(width)"));
  await answer(page, "Value 2 of sdRoundBox has to be vec2f, and this one is vec3f.");
  await expect(fix).toHaveCount(0);
  await page.keyboard.press("Control+.");
  await expect(box).toHaveValue(/vec3f\(width\)/);
});

test("sửa code: kéo một con số thì hình chạy theo, thả ra thì số ở trong code; link có code hỏng thì vẫn thấy hình gốc", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1024, height: 500 });
  await page.goto("/shaders/dreamy-focus?edit=1");
  await expect(page.frameLocator("iframe").locator("[data-state=held]").first()).toBeAttached({ timeout: 60_000 });
  const box = page.getByRole("textbox", { name: /^Shader code/ });
  await page.waitForTimeout(400);
  const before = await framed(page);
  const number = (await page.locator(".live .line span").filter({ hasText: /^0\.05$/ }).boundingBox())!;
  await page.mouse.click(number.x + number.width / 2, number.y + number.height / 2);
  const slider = page.getByRole("slider", { name: "Line 23" });
  await slider.focus();
  await page.keyboard.press("Home");
  await answer(page, "Your version is running. You changed line 23.");
  await expect.poll(async () => apart(before, await framed(page)), { timeout: 20_000 }).toBeGreaterThan(1);
  await expect(box).toHaveValue(/smoothstep\(0\.0, 0\.3/);
  await page.keyboard.press("Escape");
  await answer(page, "Your version is running. You changed line 23.");

  await box.fill((await box.inputValue()).replace("mix(", "mxi("));
  await answer(page, "Line 24: There is no function called mxi. Did you mean mix? The picture shows the last version that worked.");
  await page.getByRole("button", { name: "Copy link to this version" }).click();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  await page.goto("about:blank");
  await page.goto(link);
  await expect(page.getByText("Your version does not run yet, so the picture shows the original.")).toBeVisible({ timeout: 60_000 });
});

test("sửa code: mở link thì chỉ báo đang chạy khi hình đã hiện ra", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 500 });
  await page.goto("/shaders/ink-fall?edit=1");
  await page.getByRole("button", { name: "Dark water", exact: true }).click();
  await expect(page).toHaveURL(/code=/);
  await page.reload();
  // Đúng khung hình mà dòng chữ đổi, ảnh chờ của bản gốc phải đi rồi.
  const poster = await page.waitForFunction(
    () => document.querySelector("#live-said")?.textContent.startsWith("Your version") && { left: document.querySelectorAll("img[fetchpriority=high]").length },
    undefined,
    { timeout: 60_000 },
  );
  expect(await poster.jsonValue()).toEqual({ left: 0 });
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

// Shader Mixer: chồng nào có sẵn cũng phải chạy, không lỗi, không trống.
for (const { id, mix } of mixes.start)
  test(`chồng ${id}: chạy được, không lỗi, không trống`, async ({ page }) => {
    const list = errors(page);
    await page.setViewportSize({ width: 480, height: 360 });
    await page.goto(`/preview/mix?${mix}`);
    await expect(page.locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
    await expect.poll(async () => (await colors(page)).length, { timeout: 20_000 }).toBeGreaterThan(3);
    expect(list).toEqual([]);
  });

// Nền trắng, nên chỗ nào đúng hay sai thì nhìn một điểm là biết.
for (const [name, mix, dark, light] of [
  ["mask: chỉ hiện trong hình", "solid-color.invert.circle&2.mask=3&3.off=1", [0.5, 0.5], [0.04, 0.06]],
  ["mask: chỉ hiện ngoài hình", "solid-color.invert.circle&2.mask=3&2.maskType=alphaInverted&3.off=1", [0.04, 0.06], [0.5, 0.5]],
  ["mask: chỉ hiện ở chỗ tối", "solid-color.invert.stripes&2.mask=3&2.maskType=luminanceInverted&3.off=1&3.angle=0&3.density=1&3.colorA=000000&3.colorB=ffffff", [0.2, 0.5], [0.55, 0.5]],
  ["chỗ đứng: dời sang trái", "solid-color.circle&2.color=000000&2.radius=0.4&2.place=0.2+0.5", [0.2, 0.5], [0.5, 0.5]],
  ["chỗ đứng: phóng to ra khỏi hình cũ", "solid-color.circle&2.color=000000&2.radius=0.4&2.grow=3", [0.5, 0.12], [0.02, 0.02]],
  ["ô riêng: bám góc trên bên phải, đo bằng pixel", "solid-color.solid-color&2.color=000000&2.room=fixed&2.pin=top-right&2.away=24&2.down=24&2.across=120&2.tall=80", [0.71, 0.08], [0.69, 0.08]],
  ["số theo lớp khác: chỉ nhuộm chỗ lớp đó có hình", "solid-color.circle.tint&2.off=1&2.radius=0.4&3.color=000000&3.amount=by+2+alpha+0+1", [0.5, 0.5], [0.04, 0.06]],
  ["nhóm: hiệu ứng chỉ đụng lớp nằm trong nó", "solid-color.circle.invert&2.color=ffffff&2.radius=0.4&2.in=1", [0.5, 0.5], [0.04, 0.06]],
  ["nhóm: hai ô xếp hàng ngang, cách nhau 40px", "solid-color.rounded-rect.rounded-rect.group&2.color=000000&2.width=80px&2.height=80px&2.rounding=0&2.rotation=0&3.color=ffffff&3.width=80px&3.height=80px&2.in=1&3.in=1&4.lines=row&4.apart=40", [0.3, 0.5], [0.5, 0.5]],
  ["đẩy theo lớp khác: sọc dời đi một phần tư khung", "stripes.solid-color.displacement-map&1.angle=0&1.density=1&1.colorA=000000&1.colorB=ffffff&1.speed=0&2.off=1&2.color=ffffff&3.source=2&3.amount=0.25&3.angle=0", [0.7, 0.5], [0.2, 0.5]],
] as const)
  test(`mixer, ${name}`, async ({ page }) => {
    const list = errors(page);
    await page.setViewportSize({ width: 480, height: 360 });
    await page.goto(`/preview/mix?mix=${mix}&1.color=ffffff`);
    await expect(page.locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
    await expect.poll(() => ink(page, dark), { timeout: 20_000 }).toBe("tối");
    expect(await ink(page, light)).toBe("sáng");
    expect(list).toEqual([]);
  });

test("đo bằng pixel: khung to hay nhỏ thì hình vẫn đúng cỡ đó, cách mép đúng chừng đó", async ({ page }) => {
  const list = errors(page);
  for (const [width, height] of [[480, 360], [900, 600]]) {
    await page.setViewportSize({ width, height });
    // Vòng tròn rộng 200px, cách mép trái và mép dưới 20px: tâm ở 120px, mép bên kia ở 220px.
    await page.goto("/preview/mix?mix=solid-color.circle&1.color=ffffff&2.color=000000&2.radius=200px&2.origin=bottom-left&2.center=20px+20px");
    await expect(page.locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
    const at = (x: number) => ink(page, [x / width, (height - 120) / height]);
    await expect.poll(() => at(120), { timeout: 20_000 }).toBe("tối");
    expect([await at(12), await at(28), await at(212), await at(228)]).toEqual(["sáng", "tối", "tối", "sáng"]);
  }
  expect(list).toEqual([]);
});

test("mixer: tone mapping và P3 đổi màu thật", async ({ page }) => {
  const list = errors(page);
  await page.setViewportSize({ width: 480, height: 360 });
  const seen: string[] = [];
  for (const scene of ["", "&tone=hable", "&p3=1"]) {
    await page.goto(`/preview/mix?mix=solid-color&1.color=ff7733${scene}`);
    await expect(page.locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
    // Khung trắng lúc chưa vẽ cũng chỉ có một màu, rồi hình còn hiện dần. Hai lần đo liền nhau bằng nhau mới là xong.
    let last = "sáng";
    await expect.poll(async () => { const now = await ink(page, [0.5, 0.5]); return [now === last && now !== "sáng", (last = now)][0]; }, { timeout: 20_000 }).toBe(true);
    expect(await colors(page)).toHaveLength(1);
    seen.push(last);
  }
  expect(seen[0]).toBe("255 119 51");
  expect(new Set(seen).size, seen.join(" | ")).toBe(3);
  expect(list).toEqual([]);
});

test("file 3D: hình của model hiện ra trong vật liệu", async ({ page }) => {
  const list = errors(page);
  await page.setViewportSize({ width: 480, height: 360 });
  const [model] = await Promise.all([page.waitForResponse(/pear\.glb/), page.goto("/preview/mix?mix=plastic&1.shape=mesh3D&bg=ffffff")]);
  expect(model.ok()).toBe(true);
  await expect(page.locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
  // Quả lê ở giữa, quanh nó trống. Hình vẽ sẵn của chất liệu này có lỗ ở giữa.
  await expect.poll(async () => `${await ink(page, [0.03, 0.04])}, ${(await ink(page, [0.5, 0.55])) !== "sáng"}`, { timeout: 30_000 }).toBe("sáng, true");
  expect((await colors(page)).length).toBeGreaterThan(5);
  expect(list).toEqual([]);
});

test("mixer: video và camera làm lớp được; camera chỉ bật khi người xem bấm", async ({ page }) => {
  const list = errors(page);
  await page.addInitScript(() => {
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = (wants) => ((document.documentElement.dataset.asked = "1"), real(wants));
  });
  await page.setViewportSize({ width: 480, height: 360 });
  await page.goto("/preview/mix?mix=video-texture.pixelate&1.url=lamp");
  await expect(page.locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
  await expect.poll(async () => (await colors(page)).length, { timeout: 30_000 }).toBeGreaterThan(8);
  await page.goto("/preview/mix?mix=webcam-texture.pixelate");
  const allow = page.getByRole("button", { name: "Turn on the camera" });
  await expect(allow).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-asked");
  await allow.click();
  await expect(page.locator("html")).toHaveAttribute("data-asked");
  await expect(page.locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
  await expect.poll(async () => (await colors(page)).length, { timeout: 30_000 }).toBeGreaterThan(2);
  expect(list).toEqual([]);
});

test("mixer: một vị trí đi theo con trỏ; giảm chuyển động thì đứng ở chỗ đã đặt", async ({ page }) => {
  const path = "/preview/mix?mix=solid-color.circle&1.color=ffffff&2.color=000000&2.radius=0.4&2.center=follow+0.5+0.5";
  await page.setViewportSize({ width: 480, height: 360 });
  await page.goto(path);
  await expect(page.locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
  // Khung xem tự cho một con trỏ dạo quanh khi không ai rê chuột, nên cứ rê hoài.
  let n = 0;
  await expect
    .poll(async () => {
      await page.mouse.move(96 + (n++ % 2), 72);
      return `${await ink(page, [0.2, 0.2])}, ${await ink(page, [0.5, 0.5])}`;
    }, { timeout: 20_000 })
    .toBe("tối, sáng");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(path);
  await expect(page.locator("[data-state=held]")).toBeAttached({ timeout: 90_000 });
  await expect.poll(() => ink(page, [0.5, 0.5]), { timeout: 20_000 }).toBe("tối");
});

test("mixer: thêm, đổi chỗ, ẩn lớp thì hình đổi theo; lưu được PNG, link chép đúng", async ({ page }) => {
  const list = errors(page);
  // Hai lớp này đứng yên, nên hình chỉ đổi khi chồng lớp đổi.
  await page.goto("/shaders/mix?mix=stripes.twirl&2.intensity=2&bg=123456");
  const frame = page.frameLocator("iframe");
  const canvas = frame.locator("canvas").first();
  await expect(frame.locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
  /** Hình trong khung khi đã đứng yên, và phải khác hình trước. */
  const look = async (before?: Buffer) => {
    let now = await canvas.screenshot();
    await expect(async () => {
      const last = now;
      await page.waitForTimeout(250);
      now = await canvas.screenshot();
      expect(now.equals(last)).toBe(true);
      expect(before && now.equals(before)).toBeFalsy();
    }).toPass({ timeout: 20_000 });
    return now;
  };
  const first = await look();
  // Rê chuột trên một shader là thấy thử ngay, chưa cần chọn.
  await page.getByRole("button", { name: "Add layer" }).click();
  await page.getByRole("textbox", { name: "Search layers by name or purpose" }).fill("invert");
  await page.getByRole("region", { name: "Found" }).getByRole("button", { name: "Invert", exact: true }).hover();
  const tried = await look(first);
  await expect(page).toHaveURL(/mix=stripes\.twirl&/);
  await page.getByRole("region", { name: "Found" }).getByRole("button", { name: "Invert", exact: true }).click();
  await expect(page).toHaveURL(/mix=stripes\.twirl\.invert&/);
  await page.getByRole("button", { name: "Show Invert" }).click();
  await look(tried);
  // Hiệu ứng xuống dưới cùng thì không còn gì để xoáy.
  const straight = await look();
  await page.getByRole("button", { name: "Move Twirl, 2 of 3" }).press("ArrowDown");
  await look(straight);
  const [file] = await Promise.all([page.waitForEvent("download", { timeout: 30_000 }), page.getByRole("button", { name: "Save as PNG" }).click()]);
  expect(file.suggestedFilename()).toBe("shader-mix.png");
  const { data, info } = await sharp(await file.path()).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  expect(info.width).toBeGreaterThan(600);
  expect(data[3]).toBe(255);
  await page.getByRole("button", { name: "Copy link to this mix" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("/shaders/mix?mix=twirl.stripes.invert&1.intensity=2&3.off=1&bg=123456");
  expect(list).toEqual([]);
});

test("mixer: không lấy được hình thì nút lưu nói ra, có hình lại thì lưu được", async ({ page }) => {
  await page.goto("/shaders/mix?mix=stripes&bg=123456");
  const frame = page.frameLocator("iframe");
  await expect(frame.locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
  await frame.locator("canvas").evaluateAll((all) => all.forEach((one) => one.remove()));
  const save = page.getByRole("button", { name: "Save as PNG" });
  await save.click();
  await expect(save).toHaveAttribute("aria-busy", "true");
  await expect(save.getByRole("status")).toHaveText("The picture did not come out. Try again.", { timeout: 30_000 });
  await page.getByRole("button", { name: "Run again" }).click();
  await expect(frame.locator("canvas").first()).toBeAttached({ timeout: 60_000 });
  const [file] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), save.click()]);
  expect(file.suggestedFilename()).toBe("shader-mix.png");
  await expect(save.getByRole("status")).toBeEmpty();
});

/** Trong khung xem của Mixer: một chỗ tính theo phần của khung, màu ở chỗ đó, và kéo từ chỗ này sang chỗ khác. */
async function board(page: Page) {
  const { x: left, y: top, width, height } = (await page.locator("iframe").boundingBox())!;
  const at = ([x, y]: readonly number[]) => [left + width * x, top + height * y] as const;
  return {
    at,
    ink: async ([x, y]: readonly number[]) => ink(page, [at([x, y])[0] / page.viewportSize()!.width, at([x, y])[1] / page.viewportSize()!.height]),
    drag: async (from: readonly number[] | string, to: readonly number[]) => {
      const box = typeof from === "string" ? await page.locator(from).boundingBox() : null;
      const [x, y] = box ? [box.x + box.width / 2, box.y + box.height / 2] : at(from as readonly number[]);
      await page.mouse.move(x, y);
      await page.mouse.down();
      for (let i = 1; i <= 24; i++) await page.mouse.move(x + ((at(to)[0] - x) * i) / 24, y + ((at(to)[1] - y) * i) / 24);
      return page.mouse.up();
    },
  };
}
/** Vuốt trên khung xem bằng một hay nhiều ngón. */
async function touch(page: Page) {
  const finger = await page.context().newCDPSession(page);
  return async (from: (readonly number[])[], to: (readonly number[])[]) => {
    const { at } = await board(page);
    const points = (part: number) => from.map((start, id) => ({ id, x: at(start)[0] + (at(to[id])[0] - at(start)[0]) * part, y: at(start)[1] + (at(to[id])[1] - at(start)[1]) * part }));
    await finger.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: points(0) });
    for (let i = 1; i <= 12; i++) await finger.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: points(i / 12) });
    await finger.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
}
/** Thông số của lớp thứ mấy, đọc từ địa chỉ trang. */
const setting = (page: Page, prop: string) => (new URL(page.url()).searchParams.get(prop) ?? "").split(" ").map(Number);

test("mixer: kéo lớp ngay trên khung hình: dời, phóng, xoay; một lần kéo là một lần undo", async ({ page }) => {
  const list = errors(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/shaders/mix?mix=solid-color.solid-color&1.color=ffffff&2.color=000000&2.grow=0.4");
  await expect(page.frameLocator("iframe").locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
  const box = page.getByRole("application", { name: "Solid Color on the picture" });
  await expect(box).toHaveCount(0);
  await page.locator("[data-row]").first().click();
  await expect(box).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).exclude("iframe").analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html.slice(0, 200)}`)).toEqual([]);
  const { ink, drag } = await board(page);

  await drag([0.5, 0.5], [0.7, 0.62]);
  await expect.poll(() => setting(page, "2.place")[0]).toBeCloseTo(0.7, 1);
  await expect.poll(() => ink([0.84, 0.75])).toBe("tối");
  expect(await ink([0.36, 0.4])).toBe("sáng");
  await page.keyboard.press("Control+z");
  await expect(page).not.toHaveURL(/place/);

  // Lại gần giữa khung thì tự vào giữa.
  await drag([0.5, 0.5], [0.8, 0.8]);
  await drag([0.8, 0.8], [0.504, 0.496]);
  await expect(page).not.toHaveURL(/place/);

  await drag('[data-part="corner 2"]', [0.9, 0.9]);
  await expect(page).toHaveURL(/2\.grow=0\.8/);
  await expect.poll(() => ink([0.86, 0.14])).toBe("tối");
  await drag('[data-part="turn"]', [0.9, 0.5]);
  // Gói shaders tính góc ngược chiều kim đồng hồ.
  await expect(page).toHaveURL(/2\.turn=-90/);
  // Khung nằm ngang, nên xoay một phần tư vòng thì hai bên trống ra.
  await expect.poll(() => ink([0.14, 0.5])).toBe("sáng");
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+z");
  await expect(page).toHaveURL(/2\.grow=0\.4/);
  await expect(page).not.toHaveURL(/turn/);

  // Bỏ ngang bằng Esc thì về chỗ cũ, Esc lần nữa thì cất khung bao.
  const { at } = await board(page);
  await page.mouse.move(...at([0.5, 0.5]));
  await page.mouse.down();
  await page.mouse.move(...at([0.3, 0.3]), { steps: 6 });
  await expect(page).toHaveURL(/2\.place/);
  await page.keyboard.press("Escape");
  await expect(page).not.toHaveURL(/place/);
  await page.mouse.up();
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("ArrowDown");
  await expect(page).toHaveURL(/2\.place=0\.6(\+|%20| )0\.51/);
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Place Solid Color on the picture" })).toBeFocused();
  // Đã tự tắt rồi thì chọn lớp khác cũng không bật lại.
  await page.locator("[data-row]").last().click();
  await expect(box).toHaveCount(0);
  expect(list).toEqual([]);
});

test("mixer: shader có vị trí riêng thì kéo đúng vị trí đó, kể cả khi lớp đang nghiêng; con trỏ vẫn tới được shader", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/shaders/mix?mix=solid-color.circle.line&1.color=ffffff&2.color=000000&2.radius=0.3&2.grow=0.8&2.turn=30&3.color=ffffff&3.off=1");
  await expect(page.frameLocator("iframe").locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
  await page.locator("[data-row]").nth(1).click();
  const { ink, drag } = await board(page);
  await drag([0.5, 0.5], [0.3, 0.35]);
  await expect(page).toHaveURL(/2\.center=/);
  await expect(page).not.toHaveURL(/place/);
  // Ngay giữa hình là chấm để kéo, nên nhìn màu ở bên cạnh.
  await expect.poll(() => ink([0.34, 0.35])).toBe("tối");
  expect(await ink([0.5, 0.5])).toBe("sáng");
  await drag('[data-part="point center"]', [0.68, 0.6]);
  await expect.poll(() => ink([0.72, 0.6])).toBe("tối");
  // Lớp đang ẩn thì không có gì để kéo.
  await page.locator("[data-row]").first().click();
  await expect(page.getByRole("application")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Place Line on the picture" })).toBeDisabled();

  await page.goto("/shaders/mix?mix=solid-color.circle.spherize&1.color=ffffff&2.color=000000&2.radius=0.4&2.center=follow+0.5+0.5");
  await expect(page.frameLocator("iframe").locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
  await page.locator("[data-row]").first().click();
  const board2 = await board(page);
  let n = 0;
  await expect
    .poll(async () => {
      await page.mouse.move(...board2.at([0.25 + (n++ % 2) / 200, 0.3]));
      return board2.ink([0.5, 0.6]);
    }, { timeout: 20_000 })
    .toBe("sáng");
});

test("mixer: trên điện thoại phải bấm nút mới kéo được lớp, hai ngón thì phóng và xoay, Done thì trang cuộn lại", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 760 }, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await page.goto("/shaders/mix?mix=solid-color.solid-color&1.color=ffffff&2.color=000000&2.grow=0.5");
  await expect(page.frameLocator("iframe").locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
  const box = page.getByRole("application");
  await page.locator("[data-row]").first().tap();
  await expect(box).toHaveCount(0);
  await page.getByRole("button", { name: "Place Solid Color on the picture" }).tap();
  await expect(box).toBeVisible();
  const swipe = await touch(page);
  const top = await page.evaluate(() => scrollY);
  const undo = page.getByRole("button", { name: "Undo" });
  const redo = page.getByRole("button", { name: "Redo" });
  const { x, y, width, height } = (await undo.boundingBox())!;
  await swipe([[0.5, 0.5]], [[0.7, 0.75]]);
  // Vừa nhấc tay đã chạm Undo: trình duyệt không được lấy cú chạm đó để dừng đà của cú vuốt.
  await page.touchscreen.tap(x + width / 2, y + height / 2);
  await expect(redo).toBeEnabled();
  await redo.tap();
  await expect.poll(() => setting(page, "2.place")[1]).toBeCloseTo(0.72, 1);
  expect(await page.evaluate(() => scrollY)).toBe(top);
  await undo.tap();
  await expect(page).not.toHaveURL(/place/);
  await swipe([[0.4, 0.5], [0.6, 0.5]], [[0.34, 0.5], [0.66, 0.5]]);
  await expect.poll(() => setting(page, "2.grow")[0]).toBeCloseTo(0.8, 1);
  await expect(page).not.toHaveURL(/turn/);
  await page.getByRole("button", { name: "Done" }).tap();
  await expect(box).toHaveCount(0);
  await swipe([[0.5, 1.6]], [[0.5, 0.9]]);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top + 40);
  await context.close();
});

test("trang shader: kéo vòng tròn trên hình thì hình dời theo, bằng chuột và bằng phím; một lần kéo là một lần undo", async ({ page }) => {
  const list = errors(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/shaders/circle?radius=0.3&color=000000");
  await expect(page.frameLocator("iframe").locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
  const ring = page.locator('[data-part="point center"]');
  await expect(ring).toBeAttached();
  await expect(page.getByText("Drag the ring on the picture.")).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).exclude("iframe").analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html.slice(0, 200)}`)).toEqual([]);

  const { ink, drag } = await board(page);
  await expect.poll(() => ink([0.56, 0.5])).toBe("tối");
  await drag('[data-part="point center"]', [0.3, 0.3]);
  await expect.poll(() => setting(page, "center")[0]).toBeCloseTo(0.3, 1);
  await expect.poll(() => ink([0.36, 0.3])).toBe("tối");
  expect(await ink([0.56, 0.5])).toBe("sáng");
  await page.keyboard.press("Control+z");
  await expect(page).not.toHaveURL(/center/);
  await expect.poll(() => ink([0.56, 0.5])).toBe("tối");

  await page.getByRole("application", { name: "Circle on the picture" }).focus();
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("ArrowDown");
  await expect(page).toHaveURL(/center=0\.6(\+|%20| )0\.51/);
  // Chỗ nào không có vòng tròn thì không kéo được gì.
  await drag([0.1, 0.1], [0.4, 0.4]);
  await expect(page).toHaveURL(/center=0\.6(\+|%20| )0\.51/);
  await page.getByRole("button", { name: "Drag it on the picture" }).click();
  await expect(ring).toHaveCount(0);
  expect(list).toEqual([]);
});

test("trang shader trên điện thoại: vuốt trên hình là cuộn trang, bấm nút rồi thì kéo được vòng tròn mà trang đứng yên", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 760 }, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await page.goto("/shaders/circle?radius=0.3&color=000000");
  await expect(page.frameLocator("iframe").locator("[data-state=live]")).toBeAttached({ timeout: 90_000 });
  const ring = page.locator('[data-part="point center"]');
  await expect(ring).toHaveCount(0);
  await page.getByRole("button", { name: "Drag it on the picture" }).tap();
  await expect(ring).toBeVisible();
  const swipe = await touch(page);
  const { ink } = await board(page);
  const top = await page.evaluate(() => scrollY);
  await swipe([[0.5, 0.5]], [[0.7, 0.75]]);
  await expect.poll(() => setting(page, "center")[1]).toBeCloseTo(0.75, 1);
  await expect.poll(() => ink([0.8, 0.75])).toBe("tối");
  expect(await page.evaluate(() => scrollY)).toBe(top);
  await swipe([[0.2, 0.9]], [[0.2, 0.2]]);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top + 40);
  await expect.poll(() => setting(page, "center")[1]).toBeCloseTo(0.75, 1);
  await context.close();
});
