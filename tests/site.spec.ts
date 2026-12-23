import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

import catalog from "../lib/generated/catalog.json" with { type: "json" };
import shaders from "../lib/generated/shader-names.json" with { type: "json" };
import sets from "../data/sets.json" with { type: "json" };

const PAGES = ["/", "/components", "/components/hold-to-confirm", "/shaders", "/shaders/twirl", "/shaders/glass", "/shaders/mesh-gradient", "/shaders/mix", "/sets", "/sets/shop", "/docs", "/changelog"];

for (const path of PAGES) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`axe ${path} ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      // Nội dung trong iframe đã được soát riêng ở components.spec.ts.
      const { violations } = await new AxeBuilder({ page }).exclude("iframe").analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 200)} ${v.nodes[0].any[0]?.message ?? ""}`)).toEqual([]);
    });
  }
  test(`${path} ở 375px: không tràn, vùng chạm từ 44px`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("button, a, input")]
        .filter((el) => el.checkVisibility() && !el.closest("p, h2, h3, .sr-only, nextjs-portal") && !el.classList.contains("sr-only") && !el.closest("[data-work], [data-phase]"))
        .map((el) => ({ el: el.outerHTML.slice(0, 120), h: Math.round((el.closest("label") ?? el).getBoundingClientRect().height) }))
        .filter(({ h }) => h > 0 && h < 44),
    );
    expect(small).toEqual([]);
    await context.close();
  });
}

test("chỉnh thông số: đổi ngay trong khung, nằm trên URL, có trong code copy", async ({ page }) => {
  await page.goto("/components/hold-to-confirm");
  const label = page.getByRole("textbox", { name: "Label", exact: true });
  await label.fill("Hold to archive");
  await expect(page.frameLocator('iframe[title="Hold to Confirm preview"]').getByRole("button", { name: "Hold to archive" })).toBeVisible();
  await expect(page).toHaveURL(/label=Hold\+to\+archive/);
  await page.getByRole("button", { name: "Copy tuned code" }).first().click();
  await expect(page.getByText("Copied, paste it in").first()).toBeVisible();
  const code = await page.evaluate(() => navigator.clipboard.readText());
  expect(code).toContain('label = "Hold to archive"');
  expect(code).not.toContain('label = "Hold to delete"');
  // Mở lại đúng link thì thấy đúng như vậy, và chấm đỏ đánh dấu đã lấy.
  await page.reload();
  await expect(label).toHaveValue("Hold to archive");
  await expect(page.getByRole("img", { name: "You have taken this one" })).toBeVisible();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page).not.toHaveURL(/label=/);
});

for (const path of ["/components/hold-to-confirm?label=Hold+to+archive&seconds=2", "/shaders/twirl?intensity=2&edges=mirror", "/shaders/mix"])
  test(`${path}: giá trị đã chỉnh trong code đọc được ở nền sáng và nền tối`, async ({ page }) => {
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      await expect(page.locator("pre [data-tuned]").first()).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).include("pre").analyze();
      expect(violations.map((v) => `${colorScheme} ${v.id}: ${v.nodes[0].html.slice(0, 200)}`)).toEqual([]);
    }
  });

test("lệnh cài theo trình quản lý gói đã chọn", async ({ page }) => {
  await page.goto("/components/dock");
  await page.getByRole("button", { name: "pnpm" }).click();
  await page.getByRole("button", { name: "Copy install command" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("pnpm dlx shadcn@latest add hoanghuilinh/healing-kit/dock");
});

test("tìm kiếm: phím tắt, chịu lỗi gõ, mở bằng bàn phím", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("/");
  const box = page.getByRole("combobox");
  await expect(box).toBeFocused();
  await box.fill("marqee");
  await expect(page.getByRole("option").first()).toContainText("Marquee");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/components\/marquee$/);
});

test("tìm kiếm: gõ thứ đang làm thì ra cả bộ, ở ô tìm nhanh và ở trang danh sách", async ({ page }) => {
  await page.goto("/docs");
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox").fill("shop");
  await expect(page.getByRole("option").first()).toContainText("A shop");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/sets\/shop$/);
  await page.goto("/components?q=restaurant");
  await page.getByRole("link", { name: /A place to visit/ }).click();
  await expect(page).toHaveURL(/\/sets\/place$/);
});

test("lọc: theo danh mục trên URL, không có kết quả thì gợi ý gần nhất", async ({ page }) => {
  await page.goto("/components?category=text");
  await expect(page.locator("[data-work]")).toHaveCount(catalog.filter((c) => c.status === "stable" && c.category === "text").length);
  await page.getByRole("textbox", { name: "Search by name or purpose" }).fill("zzqx");
  await expect(page.getByRole("status")).toContainText("These come closest");
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect(page).toHaveURL(/\/components$/);
});

test("trang 404: gợi ý món có tên gần nhất với địa chỉ gõ sai", async ({ page }) => {
  await page.goto("/components/tilt-crad");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("empty");
  await page.getByRole("link", { name: "Tilt Card" }).click();
  await expect(page).toHaveURL(/components\/tilt-card$/);
});

test("lọc Just added: chỉ hiện lô mới nhất, chọn danh mục thì thôi", async ({ page }) => {
  await page.goto("/components");
  await page.getByRole("button", { name: /^Just added/ }).click();
  await expect(page).toHaveURL(/new=1/);
  const newest = Math.max(...catalog.map((c) => c.batch));
  await expect(page.locator("article")).toHaveCount(catalog.filter((c) => c.batch === newest && c.status === "stable").length);
  await page.getByRole("button", { name: /^Text/ }).click();
  await expect(page).not.toHaveURL(/new=/);
});

test("ô lưới: hover thì chạy, rời đi thì gỡ", async ({ page }) => {
  await page.goto("/components");
  const work = page.locator("[data-work]").first();
  await expect(work.locator("iframe")).toHaveCount(0);
  await work.hover();
  await expect(work.locator("iframe")).toHaveCount(1);
  await page.mouse.move(2, 2);
  await expect(work.locator("iframe")).toHaveCount(0);
});

test("nút sáng tối nhớ lựa chọn", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: /dark/i }).first().click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.goto("/docs");
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("bộ sưu tập: một lệnh cài cả bộ, bỏ món nào thì lệnh bớt món đó, link giữ lựa chọn", async ({ page }) => {
  const all = sets.find((set) => set.slug === "shop")!.items.length;
  await page.goto("/sets");
  await page.getByRole("link", { name: "A shop" }).click();
  await expect(page).toHaveURL(/\/sets\/shop/);
  const code = page.locator("code").first();
  await expect(code).toContainText("healing-kit/shelf-card");
  await expect(page.getByRole("status").first()).toContainText(`${all} components`);
  await page.getByRole("checkbox", { name: /Lens Zoom/ }).uncheck();
  await expect(code).not.toContainText("lens-zoom");
  await page.reload();
  await expect(page.getByRole("checkbox", { name: /Lens Zoom/ })).not.toBeChecked();
  await expect(page.getByRole("status").first()).toContainText(`${all - 1} components`);
  await page.getByRole("button", { name: "Copy install command" }).click();
  await expect(page.getByRole("img", { name: "You have taken this one" })).toHaveCount(all - 1);
  await page.getByRole("button", { name: "Take all of them" }).click();
  await expect(code).toContainText("lens-zoom");
});

test("trang nào chỉ tải ảnh của trang đó", async ({ page }) => {
  // Link trong menu được tải trước. Ảnh đầu trang mà dựng ở server component thì đi kèm luôn, nên trang nào cũng phải tải nó.
  const ahead = page.waitForResponse((response) => /\/shaders\b.*\.txt/.test(response.url()));
  const pictures: string[] = [];
  page.on("request", (request) => request.resourceType() === "image" && pictures.push(new URL(request.url()).pathname));
  await page.goto("/docs");
  await ahead;
  await page.waitForLoadState("networkidle");
  expect(pictures.filter((path) => /^\/(thumbs|shaders|art)\//.test(path))).toEqual([]);
});

test("shader dùng ảnh: đoạn Usage dán vào là thấy ngay, chỉnh thông số vẫn đúng chỗ", async ({ page }) => {
  await page.goto("/shaders/halftone?frequency=40#usage");
  await page.getByRole("tab", { name: "Usage" }).click();
  await page.getByRole("tabpanel").getByRole("button", { name: /^Copy/ }).first().click();
  const code = await page.evaluate(() => navigator.clipboard.readText());
  expect(code).toContain('{/* Shows a sample until you add yours: src="/your-photo.jpg" */}');
  expect(code.replace(/\{\/\*.*?\*\/\}/gs, "")).not.toContain("/your-photo.jpg");
  expect(code).toMatch(/<HalftoneShader\s[^>]*frequency=\{40\}/);
});

// Shader chạy thật thì soát ở shaders.spec.ts. Ở đây trình duyệt không có WebGPU, như một số máy của người xem.
test("trang shader: không có WebGPU thì giữ ảnh tĩnh, núm chỉnh vẫn vào URL và vào code", async ({ page }) => {
  await page.goto("/shaders/twirl");
  await expect(page.getByRole("status").filter({ hasText: "no WebGPU" })).toBeVisible();
  await expect(page.locator('img[src="/shaders/twirl.webp"]')).toBeVisible();
  const intensity = page.getByRole("slider", { name: "Intensity" });
  await intensity.focus();
  await page.keyboard.press("End");
  await expect(page).toHaveURL(/intensity=/);
  await page.getByRole("combobox", { name: "Edges" }).selectOption("mirror");
  await page.getByRole("button", { name: "Copy tuned code" }).first().click();
  const code = await page.evaluate(() => navigator.clipboard.readText());
  expect(code).toMatch(/<Twirl[^>]*intensity=\{-?[\d.]+\}/);
  expect(code).toContain('edges="mirror"');
  // Code đang hiện trên trang phải giống hệt code vừa copy.
  const shown = await page.locator("pre").first().innerText();
  expect(shown.replace(/\s+/g, "")).toBe(code.replace(/\s+/g, ""));
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Edges" })).toHaveValue("mirror");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page).toHaveURL(/\/shaders\/twirl$/);
});

test("trang danh sách shader: lọc theo nhóm, tìm theo việc cần làm, không có thì gợi ý", async ({ page }) => {
  await page.goto("/shaders");
  await expect(page.locator("[data-work]")).toHaveCount(shaders.length);
  await page.getByRole("button", { name: /^Transitions/ }).click();
  await expect(page).toHaveURL(/group=transitions/);
  await expect(page.locator("[data-work]")).toHaveCount(13);
  await page.goto("/shaders?q=glass");
  await expect(page.locator("[data-work]").first()).toContainText("Glass");
  await page.getByRole("textbox").first().fill("zzqx");
  await expect(page.getByRole("status")).toContainText("These come closest");
  await page.getByRole("link", { name: "Shaders", exact: true }).first().click();
  await expect(page).toHaveURL(/\/shaders$/);
});

test("shader: tìm nhanh ra được, địa chỉ gõ sai thì gợi ý shader gần nhất", async ({ page }) => {
  await page.goto("/docs");
  await expect(async () => {
    await page.keyboard.press("/");
    await expect(page.getByRole("combobox")).toBeVisible({ timeout: 500 });
  }).toPass();
  await page.getByRole("combobox").fill("halftone");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/shaders\/halftone$/);
  await page.goto("/shaders/liquid-mteal");
  await page.getByRole("link", { name: "Liquid Metal" }).click();
  await expect(page).toHaveURL(/\/shaders\/liquid-metal$/);
  await page.goto("/shaders/mixr");
  await page.getByRole("link", { name: "Shader Mixer" }).last().click();
  await expect(page).toHaveURL(/\/shaders\/mix$/);
});

// Shader Mixer. Chồng lớp chạy thật thì soát ở shaders.spec.ts.
const layers = (page: Page, names: string[]) => expect.poll(async () => (await page.locator("[data-row]").allInnerTexts()).map((text) => text.split("\n")[0])).toEqual(names);
const addLayer = async (page: Page, name: string) => {
  await page.getByRole("button", { name: "Add layer" }).click();
  await page.getByRole("textbox", { name: "Search layers by name or purpose" }).fill(name);
  await page.getByRole("region", { name: "Found" }).getByRole("button", { name, exact: true }).click();
};

test("mixer: thêm, đổi chỗ, ẩn, bỏ, làm lại được; link giữ cả chồng", async ({ page, context }) => {
  await page.goto("/shaders/mix");
  await layers(page, ["Reflective Plane", "Spherize", "Hex Grid"]);
  // Chưa chọn lớp nào thì lớp mới nằm trên cùng, và là lớp đang chọn.
  await addLayer(page, "Halftone");
  await layers(page, ["Halftone", "Reflective Plane", "Spherize", "Hex Grid"]);
  await expect(page.locator("[data-row][aria-current]")).toHaveText("Halftone");
  // Mũi tên trên tay cầm đưa lớp xuống một bậc, bàn phím vẫn ở trên tay cầm đó.
  await page.getByRole("button", { name: "Move Halftone, 1 of 4" }).press("ArrowDown");
  await layers(page, ["Reflective Plane", "Halftone", "Spherize", "Hex Grid"]);
  await expect(page.getByRole("button", { name: "Move Halftone, 2 of 4" })).toBeFocused();
  // Kéo bằng chuột xuống dưới cùng.
  const box = (await page.locator("[data-row]").nth(1).boundingBox())!;
  await page.mouse.move(box.x + 60, box.y + 24);
  await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y + 80, { steps: 4 });
  await page.mouse.move(box.x + 60, box.y + 24 + 96, { steps: 4 });
  await page.mouse.up();
  await layers(page, ["Reflective Plane", "Spherize", "Hex Grid", "Halftone"]);
  await expect(page).toHaveURL(/mix=halftone\.hex-grid\.spherize\.reflective-plane/);
  // Ẩn thì lớp còn trong danh sách mà không còn trong code. Bỏ thì mất hẳn.
  await page.getByRole("button", { name: "Show Spherize" }).click();
  await expect(page.getByRole("button", { name: "Show Spherize" })).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("pre").first()).not.toContainText("Spherize");
  await page.locator("[data-row]").last().press("Delete");
  await layers(page, ["Reflective Plane", "Spherize", "Hex Grid"]);
  await page.getByRole("button", { name: "Undo" }).click();
  await page.keyboard.press("ControlOrMeta+z");
  await layers(page, ["Reflective Plane", "Spherize", "Hex Grid", "Halftone"]);
  await expect(page.getByRole("button", { name: "Show Spherize" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Redo" }).click();
  await expect(page.getByRole("button", { name: "Show Spherize" })).toHaveAttribute("aria-pressed", "false");
  // Người nhận link thấy đúng chồng đó, kể cả lớp đang ẩn.
  await expect(page).toHaveURL(/3\.off=1/);
  const friend = await context.newPage();
  await friend.goto(page.url());
  await layers(friend, ["Reflective Plane", "Spherize", "Hex Grid", "Halftone"]);
  await expect(friend.getByRole("button", { name: "Show Spherize" })).toHaveAttribute("aria-pressed", "false");
});

test("mixer: chỉnh từng lớp, đổi lớp khác, nhân đôi; code copy đúng cả chồng", async ({ page }) => {
  await page.goto("/shaders/mix?mix=aurora.film-grain");
  await layers(page, ["Film Grain", "Aurora"]);
  await page.locator("[data-row]").first().click();
  await page.getByRole("combobox", { name: "Blend" }).selectOption("overlay");
  await page.getByRole("slider", { name: "Opacity" }).focus();
  await page.keyboard.press("Home");
  for (let i = 0; i < 3; i++) await page.keyboard.press("PageUp");
  await expect(page.locator("[data-row]").first()).toContainText("Overlay, 30%");
  // Đổi sang shader khác thì vẫn nằm trên các lớp dưới theo cách cũ.
  await page.getByRole("button", { name: "Swap Film Grain for another shader" }).click();
  await page.getByRole("textbox", { name: "Search layers by name or purpose" }).fill("paper");
  await page.getByRole("region", { name: "Found" }).getByRole("button", { name: "Paper", exact: true }).click();
  await expect(page.locator("[data-row]").first()).toHaveText(/Paper\s*Overlay, 30%/);
  await page.getByRole("button", { name: "Duplicate Paper" }).click();
  await expect(page.locator("[data-row]")).toHaveCount(3);
  await page.getByRole("button", { name: "Copy code" }).first().click();
  const code = await page.evaluate(() => navigator.clipboard.readText());
  expect(code).toContain('import { Aurora, Paper } from "shaders/react";');
  expect(code.match(/<Paper[^>]*blendMode="overlay"/g)).toHaveLength(2);
  expect(code.indexOf("<Aurora")).toBeLessThan(code.indexOf("<Paper"));
  const shown = await page.locator("pre").first().innerText();
  expect(shown.replace(/\s+/g, "")).toBe(code.replace(/\s+/g, ""));
});

test("mixer: link gõ sai thì bỏ phần không hiểu, khung trống thì chỉ đường, hiệu ứng tự có ảnh ở dưới", async ({ page }) => {
  await page.goto("/shaders/mix?mix=nope.aurora..film-grain&2.speed=abc&4.strength=99&bg=zzz");
  await layers(page, ["Film Grain", "Aurora"]);
  await page.goto("/shaders/mix?mix=");
  await expect(page.getByText("An empty frame.")).toBeVisible();
  await addLayer(page, "Twirl");
  await layers(page, ["Twirl", "Image Texture"]);
  await page.locator("[data-row]").last().press("Delete");
  await expect(page.locator("[data-row]")).toHaveText(/Needs a layer below it/);
  // Bắt đầu lại từ một chồng có sẵn.
  await page.getByRole("button", { name: "Riso" }).click();
  await layers(page, ["Paper", "Halftone", "Image Texture"]);
  await expect(page.getByRole("button", { name: "Riso" })).toHaveAttribute("aria-pressed", "true");
});

test("mixer: từ trang một shader sang thì giữ nguyên hình, thông số đã chỉnh và ảnh đang dùng", async ({ page }) => {
  const over = page.getByRole("link", { name: "Stack it with others in the Mixer" });
  await page.goto("/shaders/halftone?frequency=60&picture=cup");
  await over.click();
  await layers(page, ["Halftone", "Image Texture"]);
  const at = new URL(page.url()).searchParams;
  expect([at.get("1.url"), at.get("2.frequency")]).toEqual(["cup", "60"]);
  await page.locator("[data-row]").first().click();
  await page.locator("summary").filter({ hasText: "1 changed" }).click();
  await expect(page.getByRole("slider", { name: "Frequency" })).toHaveValue("60");
  await page.locator("[data-row]").last().click();
  await expect(page.getByRole("button", { name: "Coffee cup" })).toHaveAttribute("aria-pressed", "true");
  // Bố cục nhiều lớp thì sang đó đủ từng lớp.
  await page.goto("/shaders/crescent");
  await over.click();
  await layers(page, ["Film Grain", "Crescent", "Solid Color"]);
  // Cái cần camera thì không làm lớp được, nên không mời.
  await page.goto("/shaders/webcam-texture");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(over).toHaveCount(0);
});

test("mixer: ngón tay kéo tay nắm thì lớp đổi chỗ, vuốt trên tên lớp thì trang cuộn", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 760 }, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await page.goto("/shaders/mix?mix=hex-grid.spherize.reflective-plane");
  const rows = page.locator("[data-row]");
  await expect(rows).toContainText(["Reflective Plane", "Spherize", "Hex Grid"]);
  // Khung xem dính ở mép trên, nên đưa danh sách xuống nửa dưới màn hình.
  await rows.first().evaluate((row) => window.scrollTo({ top: scrollY + row.getBoundingClientRect().top - 440, behavior: "instant" }));
  const finger = await context.newCDPSession(page);
  const swipe = async (from: Locator, by: number) => {
    const box = (await from.boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await finger.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (let i = 1; i <= 10; i++) await finger.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y + (by * i) / 10 }] });
    await finger.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  const top = await page.evaluate(() => scrollY);
  await swipe(page.getByRole("button", { name: "Move Reflective Plane" }), 100);
  await expect(rows).toContainText(["Spherize", "Hex Grid", "Reflective Plane"]);
  expect(await page.evaluate(() => scrollY)).toBe(top);
  await swipe(rows.first(), -120);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top + 40);
  await expect(rows).toContainText(["Spherize", "Hex Grid", "Reflective Plane"]);
  await context.close();
});

test("mixer: không có WebGPU thì nói rõ, vẫn chọn lớp và lấy code được", async ({ page }) => {
  await page.goto("/shaders/mix");
  await expect(page.getByRole("status").filter({ hasText: "no WebGPU" })).toBeVisible();
  await expect(page.locator('img[src="/shaders/mix-honey.webp"][fetchpriority="high"]')).toBeVisible();
  await page.getByRole("button", { name: "Add layer" }).click();
  await expect(page.getByRole("heading", { name: "Add a layer" })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).exclude("iframe").analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 200)}`)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Add layer" })).toBeVisible();
});
