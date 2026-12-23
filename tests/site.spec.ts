import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import catalog from "../lib/generated/catalog.json" with { type: "json" };
import shaders from "../lib/generated/shader-names.json" with { type: "json" };
import sets from "../data/sets.json" with { type: "json" };

const PAGES = ["/", "/components", "/components/hold-to-confirm", "/shaders", "/shaders/twirl", "/shaders/glass", "/shaders/mesh-gradient", "/sets", "/sets/shop", "/docs", "/changelog"];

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
});
