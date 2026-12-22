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

const scrollTo = (page: Page, top: number) => page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), top);

test("route-line: đường vẽ tới đâu điểm sáng tới đó, về cuối thì đủ", async ({ page }) => {
  await open(page, "route-line");
  const grey = page.locator("[class*=grayscale]");
  await expect(grey).toHaveCount(3);
  await scrollTo(page, 99999);
  await expect(grey).toHaveCount(0);
  await scrollTo(page, 0);
  await expect(grey).toHaveCount(3);
});

test("side-scroll: hết quãng cuộn thì thẻ cuối nằm trọn, Tab đưa thẻ vào tầm nhìn", async ({ page }) => {
  await open(page, "side-scroll", 1200);
  const link = page.getByRole("link", { name: "See the seats" });
  await expect(link).not.toBeInViewport();
  const length = await page.locator("section").evaluate((node) => (node as HTMLElement).offsetHeight - window.innerHeight);
  await scrollTo(page, length);
  await expect(link).toBeInViewport({ ratio: 1 });
  expect(await page.locator("section").evaluate((node) => Math.round(window.innerWidth - node.querySelector("a")!.parentElement!.getBoundingClientRect().right))).toBe(40);
  await scrollTo(page, 0);
  await expect(link).not.toBeInViewport();
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport({ ratio: 1 });
});

test("side-scroll: giảm chuyển động thì thành hàng vuốt ngang, trang không bị kéo dài", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "side-scroll", 1200);
  const row = page.getByRole("group", { name: "Scrolls sideways" });
  await expect(row).toBeVisible();
  expect(await page.locator("section").evaluate((node) => (node as HTMLElement).offsetHeight <= window.innerHeight)).toBe(true);
  await row.evaluate((node) => node.scrollTo({ left: 99999 }));
  await expect(page.getByRole("link", { name: "See the seats" })).toBeInViewport({ ratio: 1 });
});

test("open-wide: cuộn tới thì ảnh kín màn hình và nút mới bấm được", async ({ page }) => {
  await open(page, "open-wide", 1200);
  const pane = page.locator("[data-part=pane]");
  await expect(pane).toHaveCSS("clip-path", /inset\([1-9]/);
  await scrollTo(page, 720 * 1.2);
  await expect(pane).toHaveCSS("clip-path", /^inset\(0(px)?( 0px)*( round 0px)?\)$/);
  await expect(page.getByRole("link", { name: "Find a room" })).toBeInViewport({ ratio: 1 });
  await page.getByRole("link", { name: "Find a room" }).click();
});

test("open-wide: Tab tới nút khi ảnh còn nhỏ thì trang tự cuộn tới chỗ thấy nút", async ({ page }) => {
  await open(page, "open-wide", 1200);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Find a room" })).toBeFocused();
  await expect(page.locator("[data-part=pane]")).toHaveCSS("clip-path", /^inset\(0(px)?( 0px)*( round 0px)?\)$/);
});

test("save-status: lưu, hỏng, thử lại, mất mạng rồi có lại", async ({ page, context }) => {
  await open(page, "save-status");
  const note = page.getByLabel("Sunday dinner");
  const visible = (text: string) => page.locator("span[aria-hidden]", { hasText: text });
  await note.fill("One");
  await expect(visible("Saving")).toBeVisible();
  await expect(visible("Saved")).toBeVisible();
  await page.getByRole("checkbox").check();
  await note.fill("Two");
  await expect(page.getByRole("status")).toHaveText("Could not save");
  await page.getByRole("checkbox").uncheck();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(visible("Saved")).toBeVisible();
  await context.setOffline(true);
  await note.fill("Three");
  await expect(page.getByRole("status")).toHaveText("Offline, saving later");
  await context.setOffline(false);
  await expect(visible("Saved")).toBeVisible();
});

test("skeleton-swap: đổi qua lại không nhảy bố cục, nút giả không bấm hay Tab tới được", async ({ page }) => {
  await open(page, "skeleton-swap");
  const box = page.locator("[aria-busy]");
  const before = (await box.boundingBox())!;
  await expect(page.locator(".kit-bones")).toHaveAttribute("inert", "");
  await expect(page.getByRole("button")).toHaveCount(1);
  await page.getByRole("button", { name: "Let it arrive" }).click();
  await expect(page.getByRole("button", { name: /^Keep/ })).toHaveCount(2);
  const after = (await box.boundingBox())!;
  expect(Math.abs(after.height - before.height)).toBeLessThan(2);
  expect(after.y).toBeCloseTo(before.y, 0);
});

test("paper-pop: bắn rồi tự dọn, giảm chuyển động thì không bắn", async ({ page }) => {
  await open(page, "paper-pop");
  const paper = page.locator("canvas");
  await expect(paper).toHaveCount(1);
  await expect(paper).toHaveCount(0, { timeout: 20_000 });
  await page.getByRole("button", { name: "Celebrate again" }).click();
  await expect(paper).toHaveCount(1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.getByRole("button", { name: "Celebrate again" }).click();
  await page.waitForTimeout(300);
  await expect(paper).toHaveCount(0);
});

test("portfolio-page: trỏ hoặc Tab tới việc nào thì mở việc đó, danh sách không đổi chiều cao", async ({ page }) => {
  await open(page, "portfolio-page", 1200);
  const list = page.getByRole("list", { name: "Work" });
  const row = (name: string) => list.getByRole("link", { name });
  const height = async (name: string) => Math.round((await row(name).boundingBox())!.height);
  const total = await list.evaluate((node) => (node as HTMLElement).offsetHeight);
  await row("The forgiving cup").hover();
  await expect.poll(() => height("The forgiving cup")).toBe(400);
  await expect.poll(() => height("Swimming school gate")).toBe(96);
  expect(await list.evaluate((node) => (node as HTMLElement).offsetHeight)).toBe(total);
  await row("One branch at a time").focus();
  await expect.poll(() => height("One branch at a time")).toBe(400);
});

test("landing-page: trang báo mẫu xếp lại theo thời gian và nguồn, nút trên thanh chỉ hiện khi nút lớn đã khuất", async ({ page }) => {
  await open(page, "landing-page", 1200);
  const paper = page.getByRole("article", { name: "Your page for today" });
  await expect(paper.getByRole("heading")).toHaveCount(5);
  await paper.scrollIntoViewIfNeeded();
  await page.getByText("2 min", { exact: true }).click();
  await expect(paper.getByRole("heading")).toHaveCount(3);
  for (const name of ["The Long Tide", "Small Kitchens", "Desk Notes", "Slow Rail"]) await page.locator("label", { hasText: name }).click();
  await expect(paper.getByText("A blank page")).toBeVisible();
  await scrollTo(page, 0);
  const bar = page.locator("header").getByRole("link", { name: "Get tomorrow's page", includeHidden: true });
  await expect(bar).toHaveCSS("opacity", "0");
  await scrollTo(page, 1500);
  await expect(bar).toHaveCSS("opacity", "1");
});
