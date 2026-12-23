import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import catalog from "../lib/generated/catalog.json" with { type: "json" };

/** Gom lỗi console và lỗi trang. */
function errors(page: Page) {
  const list: string[] = [];
  page.on("pageerror", (error) => list.push(error.message));
  page.on("console", (message) => message.type() === "error" && list.push(message.text()));
  return list;
}

for (const { slug, engine } of catalog) {
  test.describe(slug, () => {
    for (const theme of ["light", "dark"] as const) {
      test(`axe, ${theme}`, async ({ page }) => {
        const list = errors(page);
        // Chuyển động đang chạy dở làm axe đo sai độ tương phản, nên đo ở bản tĩnh.
        await page.emulateMedia({ reducedMotion: "reduce", colorScheme: theme });
        await page.goto(`/preview/${slug}?theme=${theme}`);
        await page.waitForTimeout(400);
        const { violations } = await new AxeBuilder({ page }).disableRules(["page-has-heading-one", "landmark-unique"]).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 160)} ${v.nodes[0].any[0]?.message ?? ""}`)).toEqual([]);
        expect(list).toEqual([]);
      });
    }

    test("375px không tràn, gỡ và chạy lại không lỗi", async ({ page }) => {
      const list = errors(page);
      await page.setViewportSize({ width: 375, height: 700 });
      await page.goto(`/preview/${slug}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      for (let i = 0; i < 3; i++) {
        await page.evaluate(() => window.postMessage({ kit: "replay" }, location.origin));
        await page.waitForTimeout(80);
      }
      // Nằm trong một tab đóng rồi mở lại: khung rộng 0 một lúc, không được vỡ.
      for (const display of ["none", ""]) {
        await page.locator(".stage").evaluate((node: HTMLElement, value) => (node.style.display = value), display);
        await page.waitForTimeout(100);
      }
      await expect(page.locator(".stage")).not.toBeEmpty();
      expect(list).toEqual([]);
    });

    test("giảm chuyển động thì đứng yên", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width: 800, height: 600 });
      // Mấy món này nói giờ thật, đúng lúc sang số thì ảnh đổi. Giữ nguyên giờ để chỉ đo chuyển động.
      if (["round-here", "small-world", "small-island", "open-hours", "long-distance", "product-page", "lend-an-ear"].includes(slug)) await page.clock.setFixedTime(new Date());
      await page.goto(`/preview/${slug}`);
      // Con trỏ chữ nhấp nháy thì không tính. Tự giấu ngay từ đầu: để Playwright giấu lúc chụp thì Chrome vẽ lại ô nhập, góc bo lệch vài điểm màu.
      await page.addStyleTag({ content: "* { caret-color: transparent !important }" });
      // Nền WebGL chỉ gắn vào trang khi đã vẽ xong. Máy không có card đồ hoạ thì lâu hơn 700ms, chụp sớm là chụp khung trống.
      if (engine === "webgl") await page.locator(".stage canvas").first().waitFor();
      await page.waitForTimeout(700);
      const first = await page.screenshot({ caret: "initial" });
      await page.waitForTimeout(500);
      expect(first.equals(await page.screenshot({ caret: "initial" }))).toBe(true);
    });
  });
}
