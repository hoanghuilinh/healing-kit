import { expect, test, type Page } from "@playwright/test";

// Hành vi riêng của từng component, nhất là những chỗ đã từng hỏng.
const open = async (page: Page, slug: string, width = 900) => {
  await page.setViewportSize({ width, height: 720 });
  await page.goto(`/preview/${slug}`);
};

test("code-input: mã sai thì gõ lại từ đầu được ngay", async ({ page }) => {
  await open(page, "code-input");
  const input = page.locator("input");
  await input.focus();
  await page.keyboard.type("999", { delay: 20 });
  await expect(page.getByText("did not match")).toBeVisible();
  await page.keyboard.type("246810", { delay: 20 });
  await expect(page.getByText("You are signed in.")).toBeVisible();
});

test("prompt-box: Stop chỉ dừng, không gửi chữ đang gõ dở", async ({ page }) => {
  await open(page, "prompt-box");
  await page.locator("textarea").fill("First question");
  await page.keyboard.press("Enter");
  await page.locator("textarea").fill("Still writing this");
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.locator("textarea")).toHaveValue("Still writing this");
  await expect(page.getByRole("button", { name: "Stop" })).toHaveCount(0);
});

test("toast-stack: gộp theo nhóm, Undo trả lại hết và tự đóng", async ({ page }) => {
  await open(page, "toast-stack");
  await expect(page.getByText("Thursday moved to 14:00").first()).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: /^Archive the/ }).first().click();
  await expect(page.getByText("3 messages archived").first()).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: /^Archive the/ })).toHaveCount(5);
  await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);
});

test("peek-sheet: mở, kéo hết cỡ bằng nút, Escape trả focus về chỗ cũ", async ({ page }) => {
  await open(page, "peek-sheet", 375);
  const trigger = page.getByRole("button", { name: /Stone Island/ });
  await trigger.click();
  await page.getByRole("button", { name: "Show more" }).click();
  await expect(page.locator("[data-up]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("command-bar: bỏ dấu, bỏ chữ, từ khoá phụ vẫn ra", async ({ page }) => {
  await open(page, "command-bar");
  const box = page.getByRole("combobox");
  for (const [typed, first] of [["danang", "Đà Nẵng in March"], ["mum", "Mute until Monday"], ["theme", "Switch to dark"]]) {
    await box.fill(typed);
    await expect(page.getByRole("option").first()).toContainText(first);
  }
  await page.keyboard.press("Enter");
  await expect(page.getByText("You picked “Switch to dark”.")).toBeVisible();
});

test("split-action: chọn cách khác thì cách đó ở lại trên nút", async ({ page }) => {
  await open(page, "split-action");
  await page.getByRole("button", { name: "Other ways" }).click();
  await page.getByRole("menuitemradio", { name: /Keep as draft/ }).click();
  await page.getByRole("button", { name: "Keep as draft" }).click();
  await expect(page.getByText("Saved with your drafts.")).toBeVisible();
});

test("stack-deck: lật bằng phím và bằng cách ném thẻ", async ({ page }) => {
  await open(page, "stack-deck");
  await page.getByRole("button", { name: "Next card" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText("2 of 5")).toBeVisible();
  const deck = (await page.getByRole("group").boundingBox())!;
  await page.mouse.move(deck.x + deck.width / 2, deck.y + 120);
  await page.mouse.down();
  await page.mouse.move(deck.x + deck.width / 2 - 150, deck.y + 120, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByText("3 of 5")).toBeVisible();
});

test("tear-ticket: kéo nhẹ thì chưa rách, Enter thì rách, dán lại được", async ({ page }) => {
  await open(page, "tear-ticket");
  const stub = page.getByRole("button", { name: /Admit one/ });
  const box = (await stub.boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + 40, box.y + 80, { steps: 4 });
  await page.mouse.up();
  await expect(stub).toBeEnabled();
  await stub.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Put it back" }).click();
  await expect(stub).toBeEnabled();
});

test("scrub-chart: Shift và phím mũi tên đo được mức thay đổi", async ({ page }) => {
  await open(page, "scrub-chart");
  const chart = page.getByRole("slider");
  await chart.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("Shift+End");
  await expect(chart).toHaveAttribute("aria-valuetext", /^\+[\d.]+%, Mar 2 to May 10$/);
});

test("pricing-fit: gói vừa nhất đi theo số người", async ({ page }) => {
  await open(page, "pricing-fit", 1200);
  const best = page.getByRole("listitem").filter({ hasText: "Fits you best" });
  await expect(best).toContainText("Studio");
  await page.getByRole("slider").focus();
  await page.keyboard.press("End");
  await expect(best).toContainText("House");
  await page.keyboard.press("Home");
  await expect(best).toContainText("Solo");
});

test("bento-wall: hàng cuối không hở ở mọi bề rộng", async ({ page }) => {
  for (const width of [375, 720, 1280]) {
    await open(page, "bento-wall", width);
    const gap = await page.locator("ul").first().evaluate((wall) => {
      const area = wall.getBoundingClientRect();
      const tiles = [...wall.children].map((tile) => tile.getBoundingClientRect());
      const floor = Math.max(...tiles.map((tile) => tile.bottom));
      return area.right - Math.max(...tiles.filter((tile) => floor - tile.bottom < 2).map((tile) => tile.right));
    });
    expect(Math.abs(gap)).toBeLessThan(2);
  }
});

test("waitlist-page: báo địa chỉ sai, rồi đưa vé, không tràn ở 375px", async ({ page }) => {
  await open(page, "waitlist-page", 375);
  await page.getByLabel("Your email").fill("lam@");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: "unfinished" })).toBeVisible();
  await page.getByLabel("Your email").fill("lam@longway.example");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Your place in line")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
