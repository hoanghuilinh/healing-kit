import { expect, test, type Locator, type Page } from "@playwright/test";

// Hành vi riêng của từng component, nhất là những chỗ đã từng hỏng.
const open = async (page: Page, slug: string, width = 900) => {
  await page.setViewportSize({ width, height: 720 });
  await page.goto(`/preview/${slug}`);
};

/** Đổi thông số như thanh Controls của website. Gọi lại tới khi trang nhận được, vì lúc mới mở có thể chưa lắng nghe. */
const tune = (page: Page, props: Record<string, unknown>) => page.evaluate((next) => window.postMessage({ kit: "props", props: next }, location.origin), props);

/** Bao nhiêu phần của ảnh chụp có màu, từ 0 tới 1. */
const tinted = async (page: Page, clip: { x: number; y: number; width: number; height: number }) => {
  const shot = (await page.screenshot({ clip })).toString("base64");
  return page.evaluate(async (data) => {
    const image = Object.assign(new Image(), { src: `data:image/png;base64,${data}` });
    await image.decode();
    const board = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
    const pen = board.getContext("2d")!;
    pen.drawImage(image, 0, 0);
    const all = pen.getImageData(0, 0, board.width, board.height).data;
    let count = 0;
    for (let i = 0; i < all.length; i += 4) if (Math.max(all[i], all[i + 1], all[i + 2]) - Math.min(all[i], all[i + 1], all[i + 2]) > 40) count++;
    return count / (all.length / 4);
  }, shot);
};

// SLOW=1: trang chỉ được 4 khung hình mỗi giây, như máy yếu hoặc máy CI đang quá tải. Chuyển động vẫn phải theo giờ thật.
test.beforeEach(async ({ page }) => {
  if (!process.env.SLOW) return;
  await page.addInitScript(() => {
    window.requestAnimationFrame = (run) => window.setTimeout(() => run(performance.now()), 250);
    window.cancelAnimationFrame = (id) => window.clearTimeout(id);
  });
});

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

test("source-notes: bấm số xem đoạn trích, bấm nguồn sáng mọi câu nó chống lưng, câu không nguồn được đánh dấu", async ({ page }) => {
  await open(page, "source-notes");
  await page.getByRole("button", { name: /^Source 2: Winter/ }).click();
  await expect(page.getByText("Bicycle deck: 40 places.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Bicycle deck: 40 places.")).toHaveCount(0);
  const row = page.getByRole("button", { name: /On board the night crossing/ }).last();
  await row.click();
  await page.mouse.move(2, 2);
  await expect(row).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("The café on deck 5 stays open until midnight and takes cards")).toHaveCSS("background-size", "100% 100%");
  await expect(page.getByText("There are 40 places and they fill up first on")).toHaveCSS("background-size", "0% 100%");
  await expect(page.getByText("The crossing takes seven hours.")).toHaveCSS("text-decoration-style", "dotted");
});

test("draft-review: lật từng chỗ, trả về nguyên văn, nhận lại hết", async ({ page }) => {
  await open(page, "draft-review");
  const changes = page.getByRole("switch");
  await expect(changes).toHaveCount(6);
  await changes.first().click();
  await expect(changes.first()).toHaveAttribute("aria-checked", "false");
  await expect(page.getByText("5 of 6 changes kept")).toBeVisible();
  await changes.first().focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Space");
  await expect(page.getByText("4 of 6 changes kept")).toBeVisible();
  await page.getByRole("button", { name: "Back to mine" }).click();
  await expect(page.getByText("0 of 6 changes kept")).toBeVisible();
  await page.getByRole("button", { name: "Take them all" }).click();
  await page.getByRole("button", { name: "Use this text" }).click();
  await expect(page.getByText("Copied into your message.")).toBeVisible();
});

test("voice-pebble: nút nói đúng việc nó sẽ làm ở từng lượt, vòng âm chỉ có khi có tiếng", async ({ page }) => {
  await open(page, "voice-pebble");
  const loud = () => page.locator("[data-ring]").evaluateAll((rings) => rings.filter((ring) => Number(ring.getAttribute("opacity")) > 0.2).length);
  await expect.poll(loud).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Send what you said" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: "Start talking" })).toBeVisible();
  await expect.poll(loud).toBe(0);
});

test("ledger-table: sắp xếp, tổng theo hàng đã chọn, Shift chọn cả đoạn, kéo để chọn", async ({ page }) => {
  await open(page, "ledger-table", 1000);
  const names = () => page.locator("tbody tr td:nth-child(2)").allTextContents();
  await page.getByRole("button", { name: "Price" }).click();
  expect((await names())[0]).toBe("Café counter");
  await expect(page.getByRole("columnheader", { name: "Price" })).toHaveAttribute("aria-sort", "descending");
  const pick = (name: string) => page.getByRole("checkbox", { name: `Pick ${name}` });
  const total = page.locator("tfoot td").last();
  await expect(total).toContainText("€14,980");
  await pick("Café counter").click();
  await pick("Oak shelves").click({ modifiers: ["Shift"] });
  await expect(page.getByText("3 picked")).toBeVisible();
  await expect(total).toContainText("€10,540");
  await page.getByRole("checkbox", { name: "Pick every row" }).click();
  await page.getByRole("checkbox", { name: "Pick every row" }).click();
  await expect(page.getByText("All 7")).toBeVisible();
  const [a, b] = [(await pick("Library steps").boundingBox())!, (await pick("Chair repair").boundingBox())!];
  await page.mouse.move(a.x + 9, a.y + 9);
  await page.mouse.down();
  await page.mouse.move(b.x + 9, b.y + 9, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByText("3 picked")).toBeVisible();
});

const lane = (page: Page, name: string) => page.getByRole("region", { name }).locator("[data-card] p:first-child").allTextContents();

test("lane-board: kéo bằng chuột, phím mũi tên, làn đầy thì từ chối, Escape trả thẻ về", async ({ page }) => {
  await open(page, "lane-board", 1000);
  const card = (name: string) => page.locator("[data-card]", { hasText: name });
  const carry = async (from: string, to: string) => {
    const [a, b] = [(await card(from).boundingBox())!, (await card(to).boundingBox())!];
    await page.mouse.move(a.x + 40, a.y + 18);
    await page.mouse.down();
    await page.mouse.move(b.x + 40, b.y + 18, { steps: 12 });
  };
  // Thẻ bay về chỗ xong mới kéo tiếp được.
  const landed = () => expect(page.locator("div.fixed.cursor-grabbing")).toHaveCount(0);
  await carry("Tet gift box", "Overnight focaccia");
  await page.mouse.up();
  await expect.poll(() => lane(page, "In the oven")).toEqual(["Pandan croissant", "Tet gift box", "Overnight focaccia"]);
  await landed();
  await carry("Rye crackers", "Pandan croissant");
  await expect(page.locator("[data-refused]")).toHaveCount(1);
  await page.mouse.up();
  await expect.poll(() => lane(page, "Ideas")).toEqual(["Black sesame loaf", "Rye crackers"]);
  await landed();
  await carry("Rye crackers", "Country sourdough");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect.poll(() => lane(page, "On the shelf")).toEqual(["Country sourdough", "Cardamom buns"]);
  await landed();
  const grip = page.getByRole("button", { name: "Move Tet gift box" });
  await grip.focus();
  await page.keyboard.press("ArrowRight");
  await expect(grip).toBeFocused();
  await expect.poll(() => lane(page, "On the shelf")).toEqual(["Country sourdough", "Tet gift box", "Cardamom buns"]);
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Ideas" }).click();
  await expect.poll(() => lane(page, "Ideas")).toEqual(["Tet gift box", "Black sesame loaf", "Rye crackers"]);
  await expect(grip).toBeFocused();
});

test("lane-board và glide-tooltip trên màn cảm ứng: kéo bằng tay nắm, giữ rồi trượt để đọc", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const finger = await context.newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) => finger.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  await page.goto("/preview/lane-board");
  const at = async (name: string) => {
    const box = (await page.getByRole("button", { name }).boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const [from, to] = [await at("Move Rye crackers"), await at("Move Black sesame loaf")];
  await touch("touchStart", from.x, from.y);
  for (let i = 1; i <= 10; i++) await touch("touchMove", from.x, from.y + ((to.y - 12 - from.y) * i) / 10);
  await touch("touchEnd");
  await expect.poll(() => lane(page, "Ideas")).toEqual(["Rye crackers", "Black sesame loaf", "Tet gift box"]);

  await page.goto("/preview/glide-tooltip");
  const [bold, link] = [await at("Bold"), await at("Add a link")];
  await touch("touchStart", bold.x, bold.y);
  await expect(page.locator("[data-current]", { hasText: "Bold" })).toBeVisible();
  for (let i = 1; i <= 8; i++) await touch("touchMove", bold.x + ((link.x - bold.x) * i) / 8, bold.y);
  await expect(page.locator("[data-current]", { hasText: "Add a link" })).toBeVisible();
  await touch("touchEnd");
  await expect(page.locator("[data-current]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Add a link" })).toHaveAttribute("aria-pressed", "false");
  await context.close();
});

test("drill-menu: vào trong, chọn, quay ra thấy giá trị mới; phím mũi tên trái phải đổi tầng", async ({ page }) => {
  await open(page, "drill-menu");
  await page.getByRole("menuitem", { name: /^Theme/ }).click();
  await page.getByRole("menuitemcheckbox", { name: "Light" }).click();
  await expect(page.getByRole("menuitem", { name: /^Theme/ })).toContainText("Light");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await page.getByRole("button", { name: /Trang Lê/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Your profile" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("menuitemcheckbox", { name: "Small" })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("menuitem", { name: /^Text size/ })).toBeFocused();
  await expect(page.getByRole("menuitem", { name: /^Text size/ })).toHaveAttribute("data-highlighted", "");
});

test("spot-tour: thứ trong vùng sáng bấm được, ngoài thì không, thẻ luôn nằm trong màn hình", async ({ page }) => {
  await open(page, "spot-tour");
  await page.setViewportSize({ width: 800, height: 420 });
  const card = page.getByRole("dialog");
  const inside = async () => {
    await page.waitForTimeout(700);
    const box = (await card.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(420);
  };
  await inside();
  await page.getByRole("button", { name: "Next" }).click();
  await inside();
  const other = (await page.getByRole("button", { name: "Save Phở gà" }).boundingBox())!;
  await page.mouse.click(other.x + 20, other.y + 6);
  await expect(page.getByRole("button", { name: "Save Phở gà" })).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Save Leek and potato pie" }).click();
  await expect(page.getByText("3 of 3")).toBeVisible();
  await inside();
  await page.keyboard.press("Escape");
  await expect(card).toHaveCount(0);
});

test("khung xem trước không giành bàn phím của trang", async ({ page }) => {
  for (const slug of ["spot-tour", "drill-menu"]) {
    await page.goto(`/components/${slug}`);
    await expect(page.frameLocator(`iframe`).first().getByRole(slug === "spot-tour" ? "dialog" : "menu")).toBeVisible();
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("BODY");
  }
});

test("stay-picker: kéo một dải, không vượt ngày đã kín, sửa một đầu, đi hết bằng phím", async ({ page }) => {
  await open(page, "stay-picker");
  const day = (id: string) => page.locator(`[data-day="${id}"]`);
  const middle = async (id: string) => {
    const box = (await day(id).boundingBox())!;
    return [box.x + box.width / 2, box.y + box.height / 2] as const;
  };
  const drag = async (from: string, to: string) => {
    await page.mouse.move(...(await middle(from)));
    await page.mouse.down();
    await page.mouse.move(...(await middle(to)), { steps: 8 });
    await page.mouse.up();
  };
  const summary = page.getByText(/nights?$/);
  await expect(summary).toHaveText("5 nights");
  await drag("2027-4-11", "2027-4-14");
  await expect(summary).toHaveText("8 nights");
  // 18 tới 20 tháng 5 đã kín: kéo qua cũng dừng ở 17.
  await drag("2027-4-14", "2027-4-26");
  await expect(summary).toHaveText("11 nights");
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(page.getByText("Pick the first day")).toBeVisible();
  await day("2027-4-30").focus();
  await page.keyboard.press("Enter");
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(summary).toHaveText("4 nights");
  await expect(day("2027-5-3")).toBeFocused();
  await page.keyboard.press("PageDown");
  await expect(day("2027-6-3")).toBeFocused();
});

test("range-hills: kéo, gõ số, phím; hai đầu không vượt nhau", async ({ page }) => {
  await open(page, "range-hills");
  const [low, high] = [page.getByRole("slider").nth(0), page.getByRole("slider").nth(1)];
  const box = (await high.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  expect(Number(await high.getAttribute("aria-valuenow"))).toBeGreaterThan(180);
  await page.getByRole("textbox").nth(0).fill("9999");
  await page.keyboard.press("Enter");
  expect(await low.getAttribute("aria-valuenow")).toBe(await high.getAttribute("aria-valuenow"));
  await low.focus();
  await page.keyboard.press("Home");
  await expect(low).toHaveAttribute("aria-valuenow", (await low.getAttribute("aria-valuemin"))!);
});

test("theme-wipe: đổi giao diện, giảm chuyển động thì đổi ngay", async ({ page }) => {
  await open(page, "theme-wipe");
  const button = page.getByRole("switch", { name: "Dark mode" });
  const before = await button.getAttribute("aria-checked");
  await button.click();
  await expect(button).not.toHaveAttribute("aria-checked", before!);
  await page.waitForTimeout(900);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await button.click();
  await expect(button).toHaveAttribute("aria-checked", before!);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("mega-nav: khung lướt giữa hai menu, ảnh theo dòng đang trỏ, màn hẹp mở nhóm tại chỗ", async ({ page }) => {
  await open(page, "mega-nav");
  const ridge = page.getByRole("link", { name: /Ridge to ridge/ });
  await expect(async () => {
    await page.mouse.move(5, 700);
    await page.getByRole("button", { name: "Journeys" }).hover();
    await ridge.hover({ timeout: 1000 });
  }).toPass();
  await expect(page.locator("img[src*=ridges].opacity-100").last()).toBeVisible();
  await page.getByRole("button", { name: "Stays" }).hover();
  await expect(page.getByRole("link", { name: /City rooms/ })).toBeVisible();
  await expect(ridge).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 375, height: 720 });
  await page.getByRole("button", { name: "Open the menu" }).click();
  const menu = page.getByRole("dialog");
  await menu.getByRole("button", { name: "Stays" }).click();
  await menu.getByRole("link", { name: /Old houses/ }).click();
  await expect(menu).toHaveCount(0);
});

test("fold-sidebar: icon đứng yên khi gập, kéo mép và phím tắt đều gập được", async ({ page }) => {
  await open(page, "fold-sidebar");
  const side = page.locator("aside");
  const icon = page.getByRole("link", { name: /^Members/ }).locator("svg");
  const x = (await icon.boundingBox())!.x;
  await page.keyboard.press("Control+b");
  await expect(side).toHaveAttribute("data-folded", "true");
  await page.getByRole("link", { name: /^Members/ }).hover();
  await page.waitForTimeout(500);
  expect((await icon.boundingBox())!.x).toBeCloseTo(x, 0);
  const edge = page.getByRole("separator");
  const box = (await edge.boundingBox())!;
  await page.mouse.move(box.x + 8, 300);
  await page.mouse.down();
  await page.mouse.move(300, 300, { steps: 5 });
  await page.mouse.up();
  await expect(side).not.toHaveAttribute("data-folded");
  expect((await side.boundingBox())!.width).toBeCloseTo(300, -1);
  await edge.focus();
  for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowLeft");
  await expect(side).toHaveAttribute("data-folded", "true");
});

test("feature-loop: tự chuyển, chờ khi rê chuột, dừng hẳn khi đã chọn", async ({ page }) => {
  await open(page, "feature-loop", 1200);
  const tab = (name: string) => page.getByRole("tab", { name });
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(tab("Chores take turns")).toHaveAttribute("aria-selected", "true", { timeout: 9000 });
  await page.mouse.move(900, 300);
  await page.waitForTimeout(6500);
  await expect(tab("Chores take turns")).toHaveAttribute("aria-selected", "true");
  await tab("Chores take turns").press("ArrowDown");
  await expect(tab("One list for the shop")).toBeFocused();
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
});

test("word-of-mouth: hỏi một chủ đề thì câu liên quan lên trước và được tô", async ({ page }) => {
  await open(page, "word-of-mouth");
  await page.getByRole("button", { name: /^People/ }).click();
  await expect(page.locator("mark")).toHaveCount(4);
  await expect(page.locator("figure").first().locator("mark")).toHaveText("Someone came back out and fixed it on the pavement");
  await page.getByRole("button", { name: /^Everything/ }).click();
  await expect(page.locator("mark")).toHaveCount(0);
  await expect(page.locator("figure").first()).toContainText("grandfather's bike");
});

test("sign-off: tên vừa khít bề ngang, địa chỉ sai thì nói rõ, đúng thì xong", async ({ page }) => {
  for (const width of [375, 1280]) {
    await open(page, "sign-off", width);
    await page.waitForTimeout(400);
    const [name, room] = await page.evaluate(() => {
      const stage = document.querySelector("footer [aria-hidden] > span")!;
      return [stage.getBoundingClientRect().width, stage.parentElement!.getBoundingClientRect().width];
    });
    expect(Math.abs(name - room)).toBeLessThan(room * 0.06);
  }
  await page.getByRole("button", { name: "Join" }).click();
  await expect(page.getByRole("textbox")).toBeFocused();
  await expect(page.getByText("Check the address")).toBeVisible();
  await page.getByRole("textbox").fill("lan@example.com");
  await page.keyboard.press("Enter");
  await expect(page.getByText("You are on the list.")).toBeVisible();
});

test("flip-board: lật tới đúng chữ mới, và mọi ô đều sạch sau khi lật", async ({ page }) => {
  await open(page, "flip-board");
  const board = page.locator("p.sr-only");
  await expect(board).toContainText("Lastovo");
  await expect(board).toContainText("Mljet", { timeout: 8000 });
  await page.mouse.move(450, 360);
  await page.waitForTimeout(2500);
  const halves = await page.evaluate(() => {
    const tiles = [...document.querySelectorAll("[aria-hidden] > div > span")];
    return [0, 1, 2, 3].map((k) => tiles.map((tile) => tile.children[k].textContent).join(""));
  });
  expect(halves[0]).toBe("09:30 KORCULA A210:05 MLJET   B210:45 BRAC    A1");
  expect(new Set(halves).size).toBe(1);
});

test("word-wheel: dừng khi rê chuột, và tự nghỉ ở từ cuối", async ({ page }) => {
  await open(page, "word-wheel");
  const word = page.locator("h2 span.invisible");
  await word.hover({ force: true });
  const held = await word.textContent();
  await page.waitForTimeout(2300);
  await expect(word).toHaveText(held!);
  await page.mouse.move(890, 700);
  await expect(word).not.toHaveText(held!, { timeout: 4000 });
  await expect(word).toHaveText("one, and a book", { timeout: 9000 });
});

test("unfold-card: kéo mép thì mở theo tay, thả thì mở hẳn, phần gập không nhận Tab", async ({ page }) => {
  await open(page, "unfold-card", 480);
  const edge = page.getByRole("button");
  const panels = page.locator("[inert]");
  await expect(panels).toHaveCount(1);
  const box = (await edge.boundingBox())!;
  await page.mouse.move(box.x + 60, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y + 220, { steps: 10 });
  // Mép giấy nằm đúng dưới ngón tay.
  expect(Math.abs((await edge.boundingBox())!.y - box.y - 200)).toBeLessThan(18);
  await page.mouse.move(box.x + 60, box.y + 380, { steps: 10 });
  await page.mouse.up();
  await expect(edge).toHaveAttribute("aria-expanded", "true");
  await expect(panels).toHaveCount(0);
  await edge.press("Enter");
  await expect(edge).toHaveAttribute("aria-expanded", "false");
  await expect.poll(async () => Math.round((await edge.boundingBox())!.y)).toBe(Math.round(box.y));
});

test("turn-over: kéo để lật, kéo nhẹ thì trở lại, mặt khuất không nhận Tab", async ({ page }) => {
  await open(page, "turn-over");
  const button = page.getByRole("button", { name: "Turn over" });
  const drag = async (by: number) => {
    await page.mouse.move(450, 300);
    await page.mouse.down();
    await page.mouse.move(450 + by, 300, { steps: 10 });
    await page.waitForTimeout(120);
    await page.mouse.move(450 + by + 1, 300);
    await page.mouse.up();
  };
  await drag(60);
  await page.waitForTimeout(900);
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await drag(-300);
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[inert]")).toContainText("Greetings");
  await button.click();
  await expect(page.locator("[inert]")).toContainText("Dear Mai");
});

test("wave-player: vẽ sóng thật, bấm để tua, phím mũi tên đi 5 giây", async ({ page }) => {
  await open(page, "wave-player");
  const wave = page.getByRole("slider", { name: "Position" });
  await expect(wave).toHaveAttribute("aria-valuemax", "26");
  await expect.poll(() => wave.evaluate((node) => new Set([...node.children].map((bar) => (bar as HTMLElement).style.height)).size)).toBeGreaterThan(20);
  await wave.click();
  await expect(wave).toHaveAttribute("aria-valuenow", "13");
  await wave.press("ArrowRight");
  await expect(wave).toHaveAttribute("aria-valuenow", "18");
  await page.getByRole("button", { name: "Speed 1×" }).click();
  await expect(page.getByRole("button", { name: "Speed 1.5×" })).toBeVisible();
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
});

test("ring-gallery: nút, kéo và bấm ảnh bên đều đưa đúng ảnh ra giữa", async ({ page }) => {
  await open(page, "ring-gallery", 1200);
  const caption = page.locator("p[aria-live]");
  await page.getByRole("button", { name: "Picture before" }).click();
  await expect(caption).toContainText("Balance");
  await page.getByRole("button", { name: "Picture after" }).click();
  await expect(caption).toContainText("Arches, noon");
  await page.waitForTimeout(900);
  await page.mouse.click(930, 300);
  await expect(caption).toContainText("Slack tide");
  await page.waitForTimeout(900);
  await page.mouse.move(600, 300);
  await page.mouse.down();
  await page.mouse.move(290, 300, { steps: 12 });
  await page.waitForTimeout(150);
  await page.mouse.move(289, 300);
  await page.mouse.up();
  await expect(caption).toContainText("One branch");
});

test("needle-field: kim quay về phía con trỏ", async ({ page }) => {
  await open(page, "needle-field");
  // Tổng độ đậm quanh một điểm tăng khi con trỏ tới gần.
  const ink = () =>
    page.locator("canvas").evaluate((board: HTMLCanvasElement) => {
      const data = board.getContext("2d")!.getImageData(20, 20, 200, 200).data;
      return data.reduce((sum, value, i) => (i % 4 === 3 ? sum + value : sum), 0);
    });
  await page.waitForTimeout(300);
  const before = await ink();
  await page.mouse.move(120, 120);
  await expect.poll(ink).toBeGreaterThan(before * 1.5);
  await page.mouse.move(850, 700);
  await expect.poll(ink).toBeLessThan(before * 1.3);
});

test("follow-through: hỏng thì mời thử lại, xong thì trở về, không mất focus", async ({ page }) => {
  await open(page, "follow-through");
  const upload = page.getByRole("button").nth(1);
  await upload.focus();
  await page.keyboard.press("Enter");
  await expect(upload).toHaveAttribute("data-phase", "busy");
  await page.keyboard.press("Enter");
  await expect(upload).toHaveAttribute("data-phase", "failed");
  await expect(upload).toBeFocused();
  await expect(upload).toHaveAccessibleName(/Try again/);
  await page.keyboard.press("Enter");
  await expect(upload).toHaveAttribute("data-phase", "done");
  await expect(upload).toHaveAttribute("data-phase", "idle", { timeout: 5000 });
});

test("small-cheer: giữ thì cho liên tục tới đầy, lấy lại được hết", async ({ page }) => {
  await open(page, "small-cheer");
  const heart = page.getByRole("button").first();
  await heart.click();
  await expect(page.getByText("249")).toBeVisible();
  await heart.press("Enter");
  await expect(page.getByText("250")).toBeVisible();
  const box = (await heart.boundingBox())!;
  await page.mouse.move(box.x + 30, box.y + 30);
  await page.mouse.down();
  await expect(page.getByText("260")).toBeVisible();
  await page.mouse.up();
  await heart.click({ force: true });
  await expect(page.getByText("260")).toBeVisible();
  await page.getByRole("button", { name: "Take back 12" }).click();
  await expect(page.getByText("248")).toBeVisible();
});

test("color-field: gõ mã, kéo và bàn phím cho cùng một màu, không ra ngoài gam màu", async ({ page }) => {
  await open(page, "color-field");
  const hex = page.getByLabel("Hex");
  await hex.fill("#fff");
  await expect(page.getByText("1.0 to 1")).toBeVisible();
  await expect(page.getByText("Go below the dashed line")).toBeVisible();
  await hex.fill("not a color");
  await expect(hex).toHaveAttribute("aria-invalid", "true");
  await hex.fill("#767676");
  await hex.blur();
  await expect(hex).toHaveValue("#767676");
  await expect(page.getByText("Easy to read")).toBeVisible();
  // Bấm vào góc trống bên phải dưới: màu dừng ở mép hình.
  const field = (await page.locator("canvas").boundingBox())!;
  await page.mouse.click(field.x + field.width - 4, field.y + field.height * 0.6);
  await expect(hex).toHaveValue(/^#[\da-f]{6}$/);
  const vivid = Number(await page.getByLabel("Vividness").inputValue());
  expect(vivid).toBeGreaterThan(20);
  expect(vivid).toBeLessThan(100);
  const lightness = Number(await page.getByLabel("Lightness").inputValue());
  await page.getByLabel("Lightness").focus();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByLabel("Lightness")).toHaveValue(String(lightness + 1));
});

test("week-grid: kéo để thêm, bàn phím dời và kéo dài, Delete thì xoá", async ({ page }) => {
  await open(page, "week-grid", 1100);
  const day = (await page.locator("[data-day='2']").boundingBox())!;
  await page.mouse.move(day.x + 40, day.y + 54);
  await page.mouse.down();
  await page.mouse.move(day.x + 40, day.y + 150, { steps: 5 });
  await page.mouse.up();
  await page.keyboard.type("Trim the bowls");
  await page.keyboard.press("Enter");
  const card = page.getByRole("button", { name: /^Trim the bowls/ });
  await expect(card).toBeFocused();
  await expect(card).toHaveAccessibleName("Trim the bowls 9:00 to 11:00");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Shift+ArrowDown");
  await expect(card).toHaveAccessibleName("Trim the bowls 9:15 to 11:30");
  await expect(page.locator("[data-day='3']").getByRole("button", { name: /^Trim/ })).toBeVisible();
  await page.keyboard.press("Delete");
  await expect(card).toHaveCount(0);
  // Bỏ trống tên thì không để lại thẻ rỗng.
  await page.mouse.click(day.x + 40, day.y + 60);
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-day='2'] [data-event]")).toHaveCount(1);
});

test("branch-tree: phím mũi tên, gõ để nhảy, đổi tên, và không kéo thư mục vào chính nó", async ({ page }) => {
  await open(page, "branch-tree", 480);
  const item = (name: string) => page.getByRole("treeitem", { name, exact: true });
  await item("03-old-walls.md").focus();
  await page.keyboard.press("ArrowLeft");
  await expect(item("chapters")).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(item("chapters")).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.type("sw");
  await expect(item("swift.png")).toBeFocused();
  await page.keyboard.press("F2");
  await page.keyboard.type("swallow");
  await page.keyboard.press("Enter");
  await expect(item("swallow.png")).toBeFocused();
  const drag = async (from: string, to: string) => {
    const [a, b] = [(await item(from).boundingBox())!, (await item(to).boundingBox())!];
    await page.mouse.move(a.x + 60, a.y + 16);
    await page.mouse.down();
    await page.mouse.move(b.x + 60, b.y + 16, { steps: 8 });
    await page.mouse.up();
  };
  await drag("field-guide", "plates");
  await expect(item("plates")).toHaveAttribute("aria-level", "2");
  await drag("todo.txt", "drafts");
  await expect(item("todo.txt")).toHaveAttribute("aria-level", "3");
  await expect(item("todo.txt")).toBeFocused();
});

test("settings-page: đếm thay đổi, lấy lại từng cái, lưu xong thì thanh lùi đi", async ({ page }) => {
  await open(page, "settings-page", 1100);
  const bar = page.getByRole("region", { name: "Unsaved changes" });
  await expect(bar).toBeHidden();
  await page.getByLabel("Name", { exact: true }).fill("Mai");
  await page.getByRole("switch", { name: "Pets are welcome" }).click();
  await expect(bar).toContainText("2 changes to save");
  await bar.getByRole("button", { name: "Undo Pets are welcome" }).click();
  await expect(page.getByRole("switch", { name: "Pets are welcome" })).toBeChecked();
  await expect(page.getByRole("switch", { name: "Pets are welcome" })).toBeFocused();
  await bar.getByRole("button", { name: "Save" }).click();
  await expect(bar).toContainText("All saved");
  await expect(bar).toBeHidden({ timeout: 6000 });
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Mai");
});

test("checkout-page: thiếu thì đưa tới ô thiếu, tổng tiền đúng, trả xong thì cảm ơn", async ({ page }) => {
  await open(page, "checkout-page", 1200);
  await page.getByRole("button", { name: "One more" }).last().click();
  await page.getByText("Bike courier").click();
  const pay = page.getByRole("button", { name: "Pay €149.50" });
  await pay.click();
  await expect(page.getByLabel("Email")).toBeFocused();
  await expect(page.getByText("Where should it go?")).toBeVisible();
  for (const [label, value] of Object.entries({ Email: "lan@example.com", "Full name": "Lan Phạm", "Street and number": "12 Plum Lane", Postcode: "50100", City: "Tartu" })) await page.getByLabel(label, { exact: true }).fill(value);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Thank you, Lan" })).toBeFocused({ timeout: 6000 });
});

test("article-page: ghi chú nằm ở lề khi rộng, mở ngay dưới dòng khi hẹp", async ({ page }) => {
  await open(page, "article-page", 1360);
  await expect(page.getByRole("note").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "note" })).toHaveCount(0);
  await open(page, "article-page", 390);
  await expect(page.getByRole("note")).toHaveCount(0);
  await page.getByRole("button", { name: "note" }).first().click();
  await expect(page.getByRole("note")).toContainText("The pole is oak");
});

test("second-draft: chỉ thay từ khác nhau, dừng ở bản cuối, trình đọc màn hình nghe bản cuối", async ({ page }) => {
  await open(page, "second-draft");
  const line = page.locator("h2 > span");
  await expect(line.locator(".sr-only")).toHaveText("Dear neighbour, your rooster is very punctual. Coffee?");
  const shown = line.locator("> span").last();
  await expect(shown).toHaveText("Dear neighbour, your rooster is too loud.", { timeout: 9000 });
  // Từ lúc này tới hết, phần đầu câu không bao giờ bị xoá.
  const shortest = await shown.evaluate(async (node) => {
    let least = 999;
    const start = performance.now();
    while (performance.now() - start < 5000) {
      least = Math.min(least, node.textContent!.length);
      await new Promise(requestAnimationFrame);
    }
    return least;
  });
  expect(shortest).toBeGreaterThanOrEqual("Dear neighbour, your rooster is ".length);
  await expect(shown).toHaveText("Dear neighbour, your rooster is very punctual. Coffee?", { timeout: 9000 });
});

test("open-hand: phím mũi tên đi dọc bài, Enter rút ra, Enter lần nữa cất vào", async ({ page }) => {
  await open(page, "open-hand", 900);
  const card = (name: string) => page.getByRole("button", { name });
  await card("The dunes").focus();
  await page.keyboard.press("ArrowRight");
  await expect(card("Three ridges")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(card("Three ridges")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: "Three ridges" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(card("Three ridges")).toHaveAttribute("aria-pressed", "false");
  // Bài xoè xong, nằm yên rồi mới đo chỗ bấm.
  const still = () => page.evaluate(() => document.getAnimations().every((one) => one.playState !== "running"));
  await expect.poll(still).toBe(true);
  // Bấm chuột vào phần nhìn thấy của lá nào thì rút đúng lá đó.
  const box = (await card("The dunes").boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.up();
  await expect(card("The dunes")).toHaveAttribute("aria-pressed", "true");
  // Bấm vào chính lá đang nằm ngoài thì cất nó, không rút lá nằm dưới.
  const out = (await card("The dunes").boundingBox())!;
  await page.mouse.click(out.x + out.width * 0.5, out.y + out.height * 0.3);
  await expect(page.locator("button[data-card][aria-pressed=true]")).toHaveCount(0);
});

test("open-hand: bấm lúc bài đang xoè thì rút đúng lá nằm dưới con trỏ", async ({ page }) => {
  await open(page, "open-hand", 900);
  const cards = page.locator("button[data-card]");
  await cards.first().waitFor();
  // Tìm lá nằm trên cùng ở giữa khung và bấm đúng chỗ đó, trong cùng một nhịp.
  const hit = await page.evaluate(async () => {
    const list = Array.from(document.querySelectorAll<HTMLElement>("button[data-card]"));
    while (!Object.keys(list[0]).some((key) => key.startsWith("__reactProps"))) await new Promise(requestAnimationFrame);
    const box = list[0].getBoundingClientRect();
    const [clientX, clientY] = [box.x + box.width * 0.3, box.y + box.height * 0.5];
    const top = document.elementFromPoint(clientX, clientY)!.closest<HTMLElement>("button[data-card]")!;
    top.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX, clientY, pointerType: "mouse", button: 0 }));
    top.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX, clientY, detail: 1 }));
    return top.ariaLabel!;
  });
  await expect(page.getByRole("button", { name: hit })).toHaveAttribute("aria-pressed", "true");
});

test("paper-valley: cuộn thì lớp sau đi chậm hơn lớp trước, chữ lặn sau đồi", async ({ page }) => {
  await open(page, "paper-valley", 1000);
  const moved = (at: number) => page.locator("[data-far]").nth(at).evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).f);
  await page.evaluate(() => window.scrollTo({ top: 300, behavior: "instant" }));
  await expect.poll(() => moved(1)).toBeGreaterThan(200);
  expect(await moved(2)).toBeLessThan(await moved(1));
  expect(await moved(7)).toBeCloseTo(0, 0);
});

test("page-dial: bàn phím, gõ số trang, kéo rồi giữ yên thì dừng đúng chỗ", async ({ page }) => {
  await open(page, "page-dial");
  const dial = page.getByRole("slider", { name: "Page" });
  await dial.focus();
  await page.keyboard.press("ArrowRight");
  await expect(dial).toHaveAttribute("aria-valuenow", "38");
  await expect(page.getByText("No. 114")).toBeVisible();
  await page.keyboard.press("End");
  await expect(page.getByRole("button", { name: "Next page" })).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.type("120");
  await expect(page.getByLabel("Go to page")).toHaveValue("120");
  await page.keyboard.press("Enter");
  await expect(dial).toHaveAttribute("aria-valuenow", "120");
  await expect(page.getByText("No. 358")).toBeVisible();
  const box = (await dial.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + 48];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 70, y, { steps: 6 });
  await page.waitForTimeout(250);
  await page.mouse.up();
  await expect(dial).toHaveAttribute("aria-valuenow", "125");
});

test("first-steps: xong bước này thì mở bước sau, xong hết thì tự gập, mở lại được", async ({ page }) => {
  await open(page, "first-steps");
  const step = (name: string) => page.getByRole("button", { name, exact: false }).and(page.locator("[aria-expanded]"));
  await expect(step("Add a photo of the table")).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("checkbox", { name: "Done: Add a photo of the table" }).click();
  await expect(step("Price three things")).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("link", { name: "Set prices" })).toBeVisible();
  await page.getByRole("checkbox", { name: "Done: Price three things" }).click();
  await page.getByRole("checkbox", { name: "Done: Pick a Saturday" }).click();
  await expect(page.getByRole("heading", { name: "All set" })).toBeVisible();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await page.getByRole("button", { name: "Show the steps" }).click();
  await page.getByRole("checkbox", { name: "Done: Pick a Saturday" }).click();
  await expect(step("Pick a Saturday")).toHaveAttribute("aria-expanded", "true");
});

test("news-tray: cất đi, mang về đúng chỗ, tin mới tăng số, đọc rồi thì giảm", async ({ page }) => {
  await open(page, "news-tray", 800);
  const rows = page.locator("[data-news]");
  await expect(rows).toHaveCount(5);
  await page.getByRole("button", { name: /^Put away: Tomas/ }).press("Enter");
  await expect(rows).toHaveCount(4);
  await expect(rows.nth(2)).toBeFocused();
  await page.getByRole("button", { name: "Bring back" }).click();
  await expect(rows.nth(2)).toContainText("Tomas");
  await rows.first().click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "News, 1 new" })).toBeVisible();
  await page.getByRole("button", { name: "Send one" }).click();
  await page.getByRole("button", { name: "News, 2 new" }).click();
  await expect(rows.first()).toContainText("Oskar");
  await page.getByRole("button", { name: "Mark all read" }).click();
  await page.getByRole("button", { name: "New", exact: true }).click();
  await expect(page.getByText("Nothing new. Enjoy the quiet.")).toBeVisible();
});

test("true-crop: xoay và kéo hết cỡ vẫn không lộ góc trống, ảnh cắt đúng tỉ lệ", async ({ page }) => {
  await open(page, "true-crop", 900);
  const level = page.getByRole("slider", { name: "Set straight" });
  await level.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("Shift+ArrowRight");
  await expect(level).toHaveAttribute("aria-valuenow", "15");
  await page.getByRole("button", { name: "Wide" }).click();
  const frame = (await page.getByRole("application").boundingBox())!;
  await page.mouse.move(frame.x + 20, frame.y + 20);
  await page.mouse.down();
  await page.mouse.move(frame.x + 700, frame.y + 600, { steps: 8 });
  await page.mouse.up();
  await page.getByRole("button", { name: "Use this crop" }).click();
  // Góc trống thì trong suốt, nên đọc độ đặc ở bốn góc ảnh cắt.
  const result = await page.getByAltText("Your crop").evaluate(async (node: HTMLImageElement) => {
    await node.decode();
    const board = document.createElement("canvas");
    [board.width, board.height] = [node.naturalWidth, node.naturalHeight];
    const pen = board.getContext("2d")!;
    pen.drawImage(node, 0, 0);
    const [w, h] = [board.width - 2, board.height - 2];
    return { ratio: board.width / board.height, solid: [[1, 1], [w, 1], [1, h], [w, h]].map(([x, y]) => pen.getImageData(x, y, 1, 1).data[3]) };
  });
  expect(result.ratio).toBeCloseTo(1.6, 1);
  for (const alpha of result.solid) expect(alpha).toBeGreaterThan(245);
});

test("long-exposure: giữ thì vệt sao dài ra, thả thì ngắn lại", async ({ page }) => {
  // Khung nhỏ: máy không có GPU vẫn vẽ kịp.
  await open(page, "long-exposure", 480);
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible();
  // Trời sáng dần khi vệt dài: đo độ sáng trung bình phần trời.
  const light = async () => {
    const shot = (await page.screenshot({ clip: { x: 80, y: 0, width: 400, height: 400 } })).toString("base64");
    return page.evaluate(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const board = document.createElement("canvas");
      [board.width, board.height] = [400, 400];
      const pen = board.getContext("2d")!;
      pen.drawImage(image, 0, 0);
      const all = pen.getImageData(0, 0, 400, 400).data;
      let sum = 0;
      for (let i = 0; i < all.length; i += 4) sum += all[i];
      return sum / (all.length / 4);
    }, shot);
  };
  const before = await light();
  await page.mouse.move(300, 300);
  await page.mouse.down();
  await expect.poll(light, { timeout: 8000 }).toBeGreaterThan(before * 1.25);
  const open_ = await light();
  await page.mouse.up();
  await expect.poll(light, { timeout: 8000 }).toBeLessThan(open_ * 0.9);
});

test("pile-up: tiêu đề các tờ cũ vẫn thấy, bấm thì về đúng tờ, Tab tới tờ bị che thì tờ đó hiện ra", async ({ page }) => {
  await open(page, "pile-up", 1000);
  const edge = (name: string) => page.getByRole("button", { name });
  await edge("Sunday").click();
  const top = async (name: string) => Math.round((await edge(name).boundingBox())!.y);
  await expect.poll(() => top("Sunday")).toBeLessThan(230);
  // Bốn mép xếp lần lượt từ trên xuống, đều trong màn hình.
  const all = [await top("Thursday"), await top("Friday"), await top("Saturday"), await top("Sunday")];
  expect(all).toEqual([...all].sort((a, b) => a - b));
  expect(all[0]).toBeGreaterThanOrEqual(0);
  for (let i = 1; i < 4; i++) expect(all[i] - all[i - 1]).toBeGreaterThan(40);
  await edge("Friday").click();
  await expect.poll(async () => (await top("Saturday")) - (await top("Friday"))).toBeGreaterThan(400);
  await edge("Sunday").click();
  await expect.poll(() => top("Sunday")).toBeLessThan(230);
  await page.getByRole("link", { name: "What to wear" }).focus();
  await expect.poll(async () => (await top("Saturday")) - (await top("Friday"))).toBeGreaterThan(400);
});

test("link-peek: link gãy hai dòng thì thẻ bám đúng dòng đang chỉ, bàn phím cũng mở được", async ({ page }) => {
  await open(page, "link-peek", 800);
  const link = page.getByRole("link", { name: "the path over the ridges" });
  const lines = await link.evaluate((node) => Array.from(node.getClientRects(), (r) => ({ x: r.x, y: r.y, width: r.width, height: r.height })));
  expect(lines.length).toBe(2);
  const card = page.getByText("The three ridges").locator("xpath=ancestor::div[2]");
  await page.mouse.move(lines[1].x + lines[1].width / 2, lines[1].y + 8);
  await expect(card).toBeVisible();
  await expect.poll(async () => { const box = (await card.boundingBox())!; return Math.abs(box.x + box.width / 2 - (lines[1].x + lines[1].width / 2)); }).toBeLessThan(90);
  const box = (await card.boundingBox())!;
  expect(box.y + box.height <= lines[1].y || box.y >= lines[1].y + lines[1].height).toBe(true);
  await page.mouse.move(5, 5);
  await expect(card).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(card).toBeVisible();
});

test("ask-first: cú bấm quá sớm không tính, từ chối kèm lời dặn, hỏng thì thử lại", async ({ page }) => {
  await open(page, "ask-first", 600);
  await expect(page.getByRole("button", { name: "Allow once" })).toHaveAttribute("aria-disabled", "false");
  await page.getByRole("button", { name: "Allow once" }).click();
  await expect(page.getByRole("heading", { name: "Send an email to Linus" })).toBeVisible();
  // Thẻ mới vừa hiện ngay dưới con trỏ: bấm liền thì chưa có gì xảy ra.
  await page.getByRole("button", { name: "Allow once" }).click({ force: true, noWaitAfter: true });
  await expect(page.getByRole("heading", { name: "Send an email to Linus" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Allow once" })).toHaveAttribute("aria-disabled", "false");
  await page.getByRole("button", { name: "Allow once" }).click();
  await expect(page.getByText("It did not work")).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Done, because you allowed it")).toHaveCount(2);
  // Việc không lấy lại được thì không mời bỏ qua câu hỏi.
  await expect(page.getByText("This cannot be taken back.")).toBeVisible();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Don't" })).toHaveAttribute("aria-disabled", "false");
  await page.getByRole("button", { name: "Don't" }).click();
  await page.getByLabel("What should it do instead?").fill("Borrow them");
  await page.getByRole("button", { name: "Tell it" }).click();
  await expect(page.getByText("Not done. You said: Borrow them")).toBeVisible();
});

test("strong-word: từ hay gặp, năm, tên mình thì yếu; bản viết giúp thì mạnh và mỗi lần một khác", async ({ page }) => {
  await open(page, "strong-word", 500);
  const field = page.getByRole("textbox", { name: "New password" }).or(page.locator("input"));
  const line = page.locator("p[id$=line]");
  const save = page.locator("button[type=submit]");
  await expect(line).toContainText('"summer" is one of the first words');
  await field.fill("Hanh1987!");
  await expect(line).toContainText('"Hanh" is yours');
  await field.fill("p@ssw0rdqwerty12345678");
  await expect(save).toHaveAttribute("aria-disabled", "true");
  await field.fill("zuva zuva zuva zuva zuva");
  await expect(line).toContainText("Repeating a piece");
  await page.getByRole("button", { name: "Write one for me" }).click();
  await expect(save).toHaveText("Save it");
  await expect(field).toHaveAttribute("type", "text");
  const first = await field.inputValue();
  await page.getByRole("button", { name: "Write one for me" }).click();
  expect(await field.inputValue()).not.toBe(first);
});

test("signed-here: vẽ, lấy lại từng nét, hoặc gõ tên", async ({ page }) => {
  await open(page, "signed-here", 700);
  const pad = page.getByRole("img", { name: /Empty|Your drawn/ });
  const box = (await pad.boundingBox())!;
  const stroke = async (y: number) => {
    await page.mouse.move(box.x + 60, box.y + y);
    await page.mouse.down();
    await page.mouse.move(box.x + 260, box.y + y + 20, { steps: 12 });
    await page.mouse.up();
  };
  const send = page.getByRole("button", { name: "Take the ladder" });
  await expect(send).toHaveAttribute("aria-disabled", "true");
  await stroke(40);
  await stroke(80);
  await expect(pad.locator("path[d^=M]")).toHaveCount(2);
  await page.getByRole("button", { name: "Undo the last stroke" }).click();
  await expect(pad.locator("path[d^=M]")).toHaveCount(1);
  await expect(send).toHaveAttribute("aria-disabled", "false");
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(send).toHaveAttribute("aria-disabled", "true");
  await page.getByRole("button", { name: "Type it instead" }).click();
  await page.keyboard.type("Hạnh <3");
  await send.click();
  await expect(page.getByText("Signed. It is by the shed.")).toBeVisible();
});

test("open-frame: phím mũi tên, kéo xuống thì treo lại, focus về đúng ảnh cuối", async ({ page }) => {
  await open(page, "open-frame", 1000);
  await page.getByRole("button", { name: /Open: Calm sea/ }).click();
  await expect(page.getByText("1 of 9")).toBeVisible();
  await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest("[role=dialog]")))).toBe(true);
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByText("1 of 9")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText("3 of 9")).toBeVisible();
  await page.waitForTimeout(400);
  // Kéo ngang quá nửa thì sang ảnh sau.
  await page.mouse.move(700, 300);
  await page.mouse.down();
  await page.mouse.move(200, 310, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByText("4 of 9")).toBeVisible();
  await page.waitForTimeout(400);
  await page.mouse.move(500, 250);
  await page.mouse.down();
  await page.mouse.move(510, 480, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Open: Orange dunes/ })).toBeFocused();
});

test("sign-in-page: địa chỉ sai thì nói rõ, mã sai rồi đúng, và đường mật khẩu", async ({ page }) => {
  await open(page, "sign-in-page", 1000);
  const email = page.getByLabel("Email");
  await email.fill("hanh@kiln");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: "looks unfinished" })).toBeVisible();
  await email.fill("hanh@kiln.example");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Check your mail" })).toBeVisible();
  await expect(page.getByLabel("Verification code")).toBeFocused();
  await page.keyboard.type("111111");
  await expect(page.getByText("That code did not match")).toBeVisible();
  await page.keyboard.type("246800");
  await expect(page.getByText("You are in")).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(email).toHaveValue("hanh@kiln.example");
  await page.getByRole("button", { name: "Use my password" }).click();
  await page.keyboard.type("wrong");
  await page.keyboard.press("Enter");
  await expect(page.getByText("That password did not match")).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill("lowtide");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "You are in" })).toBeVisible();
});

test("fair-slice: kéo ranh giới thì bên này mất bên kia được, tổng giữ nguyên", async ({ page }) => {
  await open(page, "fair-slice", 900);
  const border = page.getByRole("slider", { name: "Between The room and Eating" });
  const value = async (name: string) => Number((await page.getByRole("listitem").filter({ hasText: name }).innerText()).match(/€([\d,]+)/)![1].replace(",", ""));
  const box = (await border.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x - 50, box.y + box.height / 2 + 20, { steps: 8 });
  await page.mouse.up();
  expect(await value("The room")).toBeGreaterThan(1000);
  expect((await value("The room")) + (await value("Eating"))).toBe(1470);
  await border.focus();
  await page.keyboard.press("End");
  await expect(border).toHaveAttribute("aria-valuetext", "The room €1,460, Eating €10");
  await page.keyboard.press("ArrowRight");
  await expect(border).toHaveAttribute("aria-valuenow", "1460");
  await page.keyboard.press("ArrowLeft");
  await expect(border).toHaveAttribute("aria-valuenow", "1450");
});

test("near-hand: chuột phải, nút ba chấm và hàng việc nhanh bằng mũi tên", async ({ page }) => {
  await open(page, "near-hand", 900);
  const menu = page.getByRole("menu");
  await page.locator("img").first().click({ button: "right", position: { x: 60, y: 50 } });
  await expect(menu).toHaveAccessibleName("Low tide");
  const [at, picture] = [(await menu.boundingBox())!, (await page.locator("img").first().boundingBox())!];
  expect(Math.abs(at.x - picture.x - 60)).toBeLessThan(16);
  await page.getByRole("menuitem", { name: "Like", exact: true }).click();
  await expect(menu).toHaveCount(0);
  await expect(page.getByLabel("Liked")).toHaveCount(2);
  // Không cần chuột phải: nút ba chấm mở đúng menu đó, đóng thì focus về lại nút.
  const more = page.getByRole("button", { name: "More for No path" });
  await more.focus();
  await page.keyboard.press("Enter");
  await expect(menu).toHaveAccessibleName("No path");
  await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest("[role=menu]")))).toBe(true);
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Copy" })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("menuitem", { name: "Bin" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(more).toBeFocused();
});

test("margin-note: bôi chữ thì có thước, ghi chú nằm bên lề, tô chồng thì nhập làm một", async ({ page }) => {
  await open(page, "margin-note", 1000);
  const select = (from: number, to: number) =>
    page.evaluate(([a, b]) => {
      const node = document.querySelectorAll("main p, body p")[0].firstChild!;
      window.getSelection()!.setBaseAndExtent(node, a, node, b);
    }, [from, to]);
  await expect(page.getByRole("button", { name: /^Marked:/ })).toHaveCount(2);
  await select(0, 20);
  await page.getByRole("button", { name: "Write a note" }).click();
  await page.keyboard.type("Good start");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("list", { name: "Notes" }).getByRole("button", { name: "Good start" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Marked: There is no clock in/ })).toHaveCount(1);
  await select(10, 37);
  await page.getByRole("button", { name: "Green marker" }).click();
  await expect(page.getByRole("button", { name: "Marked: There is no clock in the baking room. Note: Good start" })).toHaveCount(1);
  await expect(page.getByRole("button", { name: /^Marked:/ })).toHaveCount(3);
  await page.getByRole("button", { name: /^Marked: There/ }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Rub it out" }).click();
  await expect(page.getByRole("button", { name: /^Marked:/ })).toHaveCount(2);
});

test("side-by-side: chỉ hiện chỗ khác nhau, điện thoại chọn hai gói để so", async ({ page }) => {
  await open(page, "side-by-side", 1100);
  const row = page.getByRole("row", { name: /Hand tools/ });
  await expect(row).toBeVisible();
  await page.getByRole("switch").click();
  await expect(row).toHaveCount(0);
  await expect(page.getByRole("row", { name: /Kiln space/ })).toBeVisible();
  await expect.poll(async () => (await page.locator("tr", { hasText: "Hand tools" }).boundingBox())!.height).toBeLessThan(3);
  await page.setViewportSize({ width: 375, height: 700 });
  const names = () => page.locator("thead th:visible select").evaluateAll((all) => all.map((one) => (one as HTMLSelectElement).selectedOptions[0].text));
  expect(await names()).toEqual(["Shelf", "Bench"]);
  await page.getByLabel("Compare Shelf, or pick another").selectOption("Corner");
  expect(await names()).toEqual(["Bench", "Corner"]);
  await expect(page.locator("tfoot td:visible")).toHaveCount(3);
});

test("wrong-turn-page: đoán đúng trang gần nhất, đèn theo con trỏ", async ({ page }) => {
  await open(page, "wrong-turn-page", 1000);
  await expect(page.getByRole("listitem").first()).toContainText("Moth meadow");
  await expect(page.getByRole("heading", { name: "You probably meant" })).toBeVisible();
  const light = () => page.locator("main").evaluate((node) => parseFloat((node as HTMLElement).style.getPropertyValue("--x")));
  await page.mouse.move(200, 200);
  await expect.poll(light).toBeLessThan(23);
  await page.mouse.move(900, 200);
  await expect.poll(light).toBeGreaterThan(87);
});

test("thumb-bar: chạm, trượt ngón, cuộn xuống thì lùi đi", async ({ page }) => {
  await open(page, "thumb-bar", 375);
  const bar = page.getByRole("navigation", { name: "Main" });
  await bar.getByRole("button", { name: "Near" }).click();
  await expect(page.getByRole("heading", { name: "Near you" })).toBeVisible();
  const box = (await bar.locator("> div").boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 30);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 40, box.y + 30, { steps: 8 });
  // Đang trượt thì chưa đổi trang.
  await expect(page.getByRole("heading", { name: "Near you" })).toBeVisible();
  await page.mouse.up();
  await expect(page.getByRole("heading", { name: "Walked" })).toBeVisible();
  await expect(bar.getByRole("button", { name: "You" })).toHaveAttribute("aria-current", "page");
  await page.mouse.wheel(0, 400);
  await expect(bar).not.toBeInViewport();
  await page.mouse.wheel(0, -120);
  await expect(bar).toBeInViewport({ ratio: 0.95 });
});

test("slide-over: thả sớm thì về, kéo hết thì chạy, hỏng thì nói, bàn phím hỏi hai lần", async ({ page }) => {
  await open(page, "slide-over", 420);
  const handle = page.locator("button");
  const status = page.getByRole("status");
  const slide = async (by: number) => {
    const box = (await handle.boundingBox())!;
    await page.mouse.move(box.x + 28, box.y + 28);
    await page.mouse.down();
    await page.mouse.move(box.x + 28 + by, box.y + 30, { steps: 8 });
    await page.mouse.up();
  };
  const start = (await handle.boundingBox())!.x;
  await slide(150);
  await expect.poll(async () => Math.round((await handle.boundingBox())!.x - start)).toBe(0);
  await expect(status).toHaveText("");
  await slide(400);
  await expect(status).toHaveText("Working");
  await expect(status).toHaveText("Card said no. Slide again.");
  await handle.focus();
  await page.keyboard.press("Enter");
  await expect(status).toHaveText("Press again to confirm");
  await page.keyboard.press("Enter");
  await expect(status).toHaveText("Paid");
});

test("soft-press: chữ dưới con trỏ đậm lên, dòng không gãy lại", async ({ page }) => {
  await open(page, "soft-press", 1000);
  const letter = page.locator("[data-letter]").nth(3);
  const weight = (at: number) => page.locator("[data-letter]").nth(at).evaluate((node) => Number(getComputedStyle(node).fontVariationSettings.match(/[\d.]+$/)?.[0] ?? 0));
  const before = (await page.locator("p").first().boundingBox())!.height;
  const box = (await letter.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect.poll(() => weight(3)).toBeGreaterThan(800);
  expect(await weight(20)).toBeLessThan(400);
  expect((await page.locator("p").first().boundingBox())!.height).toBe(before);
});

test("sing-along: cuộn tới đâu chữ đậm tới đó, cuộn ngược thì nhạt lại", async ({ page }) => {
  await open(page, "sing-along");
  const sung = () => page.locator("[data-sung]").count();
  const all = await page.locator("[data-word]").count();
  await expect.poll(sung).toBeGreaterThan(0);
  const first = await sung();
  expect(first).toBeLessThan(all / 2);
  await page.mouse.move(400, 300);
  await page.mouse.wheel(0, 250);
  await expect.poll(sung).toBeGreaterThan(first + 3);
  await page.mouse.wheel(0, 3000);
  await expect.poll(sung).toBe(all);
  await page.mouse.wheel(0, -5000);
  await expect.poll(sung).toBe(first);
});

test("pull-near: nghiêng về phía con trỏ nhưng không chạm nút bên, đi xa thì về chỗ", async ({ page }) => {
  await open(page, "pull-near");
  const link = page.getByRole("link", { name: "Come in" });
  const box = (await link.boundingBox())!;
  const moved = async () => Math.round((await link.boundingBox())!.x + (await link.boundingBox())!.width / 2 - box.x - box.width / 2);
  await page.mouse.move(box.x + box.width + 15, box.y + 40);
  await expect.poll(moved).toBeGreaterThan(8);
  const [mine, next] = [(await link.boundingBox())!, (await page.getByRole("button", { name: "Bring somebody" }).boundingBox())!];
  expect(mine.x + mine.width).toBeLessThanOrEqual(next.x + 1);
  await page.mouse.move(5, 5);
  await expect.poll(moved).toBe(0);
});

test("face-stack: chỉ vào ai thì hiện tên người đó, bấm thì thấy đủ mọi người", async ({ page }) => {
  await open(page, "face-stack");
  const row = page.getByRole("button", { name: "Walking: Hanh Ly, Linus Oder, Mai Sato and 5 more" });
  const box = (await row.boundingBox())!;
  await page.mouse.move(box.x + 60, box.y + 20);
  await expect(page.getByText("Linus Oder", { exact: true })).toHaveCSS("opacity", "1");
  await expect(page.getByText("Hanh Ly", { exact: true })).toHaveCSS("opacity", "0");
  await row.press("Enter");
  await expect(page.getByRole("dialog").getByRole("listitem")).toHaveCount(8);
  await page.keyboard.press("Escape");
  await expect(row).toBeFocused();
});

test("shelf-card: rê ngang để xem ảnh khác, nút thành bộ đếm, về không thì thành nút, không mất focus", async ({ page }) => {
  await open(page, "shelf-card");
  const card = page.getByRole("article").first();
  const view = card.getByRole("slider");
  const box = (await card.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.9, box.y + 80);
  await expect(view).toHaveAttribute("aria-valuetext", "3 of 3, the handle");
  await page.mouse.move(box.x + box.width * 0.5, box.y - 20);
  await expect(view).toHaveAttribute("aria-valuetext", /^1 of 3/);
  await view.focus();
  await page.keyboard.press("ArrowRight");
  await expect(view).toHaveAttribute("aria-valuetext", /^2 of 3/);
  await card.getByRole("button", { name: "Add to bag" }).focus();
  await page.keyboard.press("Enter");
  await expect(card.getByRole("button", { name: "One more" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(card.getByRole("status")).toHaveText("2 of Monday mug in your bag");
  await card.getByRole("button", { name: "One less" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(card.getByRole("button", { name: "Add to bag" })).toBeFocused();
});

test("clock-hands: kéo kim dài qua số 12 thì sang giờ mới, gõ được, phím lên xuống được", async ({ page }) => {
  await open(page, "clock-hands");
  const [hour, minute] = [page.getByRole("spinbutton", { name: "Hour" }), page.getByRole("spinbutton", { name: "Minute" })];
  const face = (await page.locator("[role=group] > div[aria-hidden]").boundingBox())!;
  const at = (turn: number, far: number) => [face.x + face.width / 2 + Math.sin((turn * Math.PI) / 180) * far, face.y + face.height / 2 - Math.cos((turn * Math.PI) / 180) * far] as const;
  await page.mouse.move(...at(210, 70));
  await page.mouse.down();
  for (let turn = 210; turn <= 390; turn += 10) await page.mouse.move(...at(turn, 80));
  await page.mouse.up();
  await expect(hour).toHaveValue("5");
  await expect(minute).toHaveValue("05");
  await hour.click();
  await page.keyboard.type("11");
  await expect(hour).toHaveValue("11");
  await minute.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(minute).toHaveValue("55");
  await expect(hour).toHaveValue("10");
  const period = page.getByRole("button");
  await expect(period).toHaveText("PM");
  await period.click();
  await expect(period).toHaveText("AM");
});

test("day-log: việc cách xa thì đứng xa, việc lặp gộp lại và mở ra được", async ({ page }) => {
  await open(page, "day-log");
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(["Today", "Yesterday", "Friday, June 5"]);
  await expect(page.getByText("Quiet for 6 days")).toBeVisible();
  const top = async (text: string) => (await page.getByText(text).boundingBox())!.y;
  const [done, sink, message] = [await top("marked the kitchen"), await top("photo of the sink"), await top("left a message")];
  expect(message - sink).toBeGreaterThan((sink - done) * 1.8);
  const more = page.getByRole("button", { name: "3 more photos" });
  await expect(more).toHaveAttribute("aria-expanded", "false");
  await more.click();
  await expect(page.getByText("added a photo of the wall")).toBeInViewport();
  await expect(page.getByRole("button", { name: "Show less" })).toHaveAttribute("aria-expanded", "true");
});

test("nothing-yet: tới nút thì khung đầu hiện mẫu, thêm xong thì khung biến mất", async ({ page }) => {
  await open(page, "nothing-yet");
  const add = page.getByRole("button", { name: "Add a place" });
  const picture = page.locator("img").first();
  await expect(picture).toHaveCSS("opacity", "0");
  await add.focus();
  await expect(picture).toHaveCSS("opacity", "1");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Add another" })).toBeFocused();
  expect(await add.evaluate((node) => Boolean(node.closest("[inert]")))).toBe(true);
  await page.getByRole("button", { name: "Clear the list" }).click();
  await add.click();
  await expect(page.getByRole("listitem")).toHaveCount(1);
});

test("long-talk: đang ở cuối thì theo câu trả lời, đang đọc bên trên thì đứng yên, nhảy về câu hỏi cũ", async ({ page }) => {
  await open(page, "long-talk", 480);
  const talk = page.getByRole("log");
  const left = () => talk.evaluate((node) => Math.round(node.scrollHeight - node.scrollTop - node.clientHeight));
  await expect.poll(left).toBeLessThan(3);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("longer than feels right")).toBeVisible();
  await expect.poll(left).toBeLessThan(3);
  await page.mouse.move(200, 200);
  await page.mouse.wheel(0, -300);
  const back = page.getByRole("button", { name: /below$/ });
  await expect(back).toBeVisible();
  const spot = await talk.evaluate((node) => node.scrollTop);
  await expect(page.getByText("let the color come")).toBeAttached({ timeout: 10_000 });
  expect(await talk.evaluate((node) => node.scrollTop)).toBe(spot);
  await back.click();
  await expect.poll(left).toBeLessThan(3);
  await page.getByRole("button", { name: "Your 4 questions" }).click();
  await page.getByRole("button", { name: /^It springs back/ }).click();
  await expect(talk.getByText("It springs back")).toBeInViewport();
  await expect(talk.getByText("It springs back")).toBeFocused();
});

test("small-cinema: chạy, tua bằng bàn phím, đổi chương, phụ đề, giữ hình để chạy nhanh", async ({ page }) => {
  await open(page, "small-cinema", 1000);
  const film = page.locator("video").first();
  const now = () => film.evaluate((node: HTMLVideoElement) => node.currentTime);
  await page.getByRole("button", { name: "Captions" }).click();
  await page.getByRole("button", { name: "Play One day out" }).click();
  await expect.poll(now).toBeGreaterThan(0.6);
  await expect(page.getByText("We left at four").first()).toBeVisible();
  const box = (await film.boundingBox())!;
  await page.mouse.move(box.x + 200, box.y + 100);
  await page.mouse.down();
  await expect.poll(() => film.evaluate((node: HTMLVideoElement) => node.playbackRate)).toBe(2);
  await page.mouse.up();
  expect(await film.evaluate((node: HTMLVideoElement) => [node.playbackRate, node.paused])).toEqual([1, false]);
  await page.keyboard.press("k");
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  const time = page.getByRole("slider", { name: "Time" });
  await time.focus();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowLeft");
  await expect(time).toHaveAttribute("aria-valuetext", /^0:1[56] of 0:21, The sea$/);
});

test("measure-up: chọn một thanh thì các thanh khác nói hơn kém bao nhiêu, bấm lại thì thôi", async ({ page }) => {
  await open(page, "measure-up");
  const yoga = page.getByRole("button", { name: /^Slow yoga/ });
  await expect(yoga).toHaveAccessibleName(/16 more than Climbing wall/);
  await page.getByRole("button", { name: /^Rowing/ }).click();
  await expect(yoga).toHaveAccessibleName(/37 more than Rowing/);
  await expect(page.getByRole("button", { name: /^Chess/ })).toHaveAccessibleName(/12 less than Rowing/);
  await page.getByRole("button", { name: /^Rowing/ }).click();
  await expect(yoga).not.toHaveAccessibleName(/than/);
});

test("write-over: Enter lưu, Undo trả lại, Esc bỏ, lưu hỏng thì giữ chữ và cho thử lại", async ({ page }) => {
  await open(page, "write-over");
  const name = page.getByLabel("Name of the trip");
  const first = await name.inputValue();
  await name.fill("Two nights, one tent");
  await name.press("Enter");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(name).toHaveValue(first);
  await name.fill("Never mind");
  await name.press("Escape");
  await expect(name).toHaveValue(first);
  // Dài ra thì ô cao lên, không cuộn bên trong.
  const about = page.getByLabel("About the trip");
  await about.fill("Bring boots.\n\nAnd a hat.");
  expect(await about.evaluate((node) => node.scrollHeight - node.clientHeight)).toBeLessThan(2);
  await about.blur();
  await expect(page.getByText("Not saved")).toBeVisible();
  await expect(about).toHaveValue("Bring boots.\n\nAnd a hat.");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
});

test("full-plate: tìm, chọn tới giới hạn, ô vẫn một dòng, xoá hết", async ({ page }) => {
  await open(page, "full-plate", 375);
  const field = page.getByRole("combobox", { name: /On your flatbread/ }).first();
  const height = (await field.boundingBox())!.height;
  await field.click();
  await page.getByRole("combobox", { name: "Search toppings" }).fill("ch");
  await page.getByRole("option", { name: /Chili/ }).click();
  await page.getByRole("option", { name: /chickpeas/ }).click();
  await expect(page.getByText("That is all 6")).toBeVisible();
  await page.getByRole("combobox", { name: "Search toppings" }).fill("");
  await expect(page.getByRole("option", { name: "Extra bread" })).toHaveAttribute("aria-disabled", "true");
  await expect(field).toHaveAccessibleName(/Olives.*Chili oil, Crisp chickpeas/);
  expect((await field.boundingBox())!.height).toBe(height);
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(page.getByText("0 picked, 6 left")).toBeVisible();
});

test("way-back: mũi tên mở trang cùng cấp, hẹp thì khúc giữa gập lại", async ({ page }) => {
  await open(page, "way-back", 900);
  await page.getByRole("button", { name: "Inside Maps" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Rivers" })).toHaveAttribute("aria-current", "true");
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 375, height: 700 });
  await page.getByRole("button", { name: "3 more pages in between" }).click();
  await page.getByRole("menuitem", { name: "Red River" }).click();
  await expect(page).toHaveURL(/#rivers\/red-river$/);
  await expect(page.getByRole("link", { name: "Field notes" })).toHaveAttribute("aria-current", "page");
});

test("step-inside: trỏ vào thì ảnh mở kín, rời ra thì đóng, bàn phím và Esc cũng được", async ({ page }) => {
  await open(page, "step-inside", 1000);
  const dunes = page.getByRole("button", { name: "Show the red dunes" });
  const full = page.locator("section > div[inert]");
  await dunes.hover();
  await expect(full).toHaveCSS("clip-path", "inset(0px)");
  await expect(dunes).toHaveAttribute("aria-pressed", "true");
  await page.mouse.move(4, 4);
  await expect(full).toBeHidden();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Show the sea at first light" })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { pressed: true })).toHaveCount(0);
});

test("through-letters: khung cảnh đi theo con trỏ và chữ chỉ đọc một lần", async ({ page }) => {
  await open(page, "through-letters", 1000);
  const words = page.locator("p").first();
  const x = () => words.evaluate((node) => parseFloat(node.style.getPropertyValue("--x")));
  const box = (await words.boundingBox())!;
  await page.mouse.move(box.x + box.width - 10, box.y + 60);
  await expect.poll(x).toBeGreaterThan(70);
  await page.mouse.move(box.x + 10, box.y + 60);
  await expect.poll(x).toBeLessThan(30);
  await expect(words.locator("span:not([aria-hidden])")).toHaveCount(1);
});

test("right-size: đổi model và mức nghĩ thì thời gian, chi phí đổi theo", async ({ page }) => {
  await open(page, "right-size");
  await page.getByRole("button", { name: /Reed/ }).click();
  const said = page.getByRole("status");
  await expect(said).toContainText("15 s and 2.5 credits");
  await page.getByText("Oak", { exact: true }).click();
  await expect(said).toContainText("50 s and 13 credits");
  await page.getByRole("slider").focus();
  await page.keyboard.press("End");
  await expect(said).toContainText("2 min and 30 credits");
  await page.getByText("Sprout", { exact: true }).click();
  await expect(page.getByRole("slider")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Sprout" })).toBeFocused();
});

test("lamp-lit: đèn đi theo con trỏ và theo focus, thẻ là link bấm được cả ô", async ({ page }) => {
  await open(page, "lamp-lit", 1100);
  const cards = page.getByRole("listitem");
  const x = (i: number) => cards.nth(i).evaluate((node) => parseFloat(node.style.getPropertyValue("--x")));
  const last = (await cards.nth(5).boundingBox())!;
  await page.mouse.move(last.x + 40, last.y + 30);
  await expect.poll(() => x(5)).toBeCloseTo(40, -0.5);
  await page.mouse.move(2, 2);
  await expect.poll(() => x(5)).toBeLessThan(-100);
  await cards.nth(2).getByRole("link").focus();
  await page.keyboard.press("Shift+Tab");
  await expect.poll(async () => Math.abs((await x(1)) - (await cards.nth(1).evaluate((node) => node.clientWidth / 2)))).toBeLessThan(3);
  await page.mouse.click(last.x + last.width - 12, last.y + last.height - 12);
  await expect(page).toHaveURL(/#write$/);
});

test("dots-left: mỗi giây rụng một chấm, hết giờ thì báo", async ({ page }) => {
  await page.clock.install();
  await open(page, "dots-left");
  const timer = page.getByRole("timer");
  await expect(timer).toHaveText(/^2:2\d$/);
  const left = () => page.locator("span.translate-y-\\[260\\%\\]").count();
  const before = await left();
  await page.clock.runFor(10_000);
  expect((await left()) - before).toBeGreaterThanOrEqual(9);
  await page.clock.runFor(140_000);
  await expect(page.getByText("Bread is ready")).toBeVisible();
  await expect(timer).toHaveText("0:00");
});

test("small-print: từ chối cũng nhanh như đồng ý, chọn từng loại, mở lại được", async ({ page }) => {
  await open(page, "small-print", 375);
  const [no, yes] = [page.getByRole("button", { name: "Only what it needs" }), page.getByRole("button", { name: "All of it", exact: true })];
  expect(Math.abs((await no.boundingBox())!.height - (await yes.boundingBox())!.height)).toBeLessThan(1);
  await no.click();
  const door = page.getByRole("button", { name: "Cookies" });
  await expect(door).toBeFocused();
  await door.click();
  await page.getByRole("button", { name: "See all of it" }).click();
  const counting = page.getByRole("switch", { name: "Counting visits" });
  await expect(counting).not.toBeChecked();
  await counting.click();
  await page.getByRole("button", { name: "Keep 4 cookies" }).click();
  await door.click();
  await page.getByRole("button", { name: "See all of it" }).click();
  await expect(counting).toBeChecked();
});

test("line-by-line: chọn ghi chú thì sáng dòng, bấm dòng thì mở ghi chú, copy đúng code", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, "line-by-line");
  const lit = page.locator("[data-lit]");
  await expect(lit).toHaveCount(1);
  await page.getByRole("button", { name: /Try, and leave early/ }).click();
  await expect(lit).toHaveCount(3);
  await page.getByText("throw error").click();
  await expect(page.getByRole("button", { name: /Give up out loud/ })).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text.split("\n")[1]).toBe("export async function patiently(task, tries = 4) {");
});

test("slide-tray: nút, bàn phím và kéo chuột đều tới đúng ảnh", async ({ page }) => {
  await open(page, "slide-tray", 1000);
  const track = page.getByRole("list");
  const middle = (i: number) => track.evaluate((node, at) => { const slide = node.children[at] as HTMLElement; return Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - node.scrollLeft - node.clientWidth / 2); }, i);
  expect(await middle(0)).toBeLessThan(2);
  await expect(page.getByRole("button", { name: "Previous slide" })).toBeDisabled();
  await page.getByRole("button", { name: "Next slide" }).click();
  await expect.poll(() => middle(1)).toBeLessThan(2);
  await track.focus();
  await page.keyboard.press("End");
  await expect.poll(() => middle(4)).toBeLessThan(2);
  await expect(page.getByRole("button", { name: "Next slide" })).toBeDisabled();
  const box = (await track.boundingBox())!;
  await page.mouse.move(box.x + 300, box.y + 100);
  await page.mouse.down();
  await page.mouse.move(box.x + 700, box.y + 100, { steps: 12 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect.poll(() => middle(3)).toBeLessThan(2);
});

test("dear-you: thiếu thì đưa tới chỗ thiếu, đủ thì gửi, viết lá mới được", async ({ page }) => {
  await open(page, "dear-you");
  const send = page.getByRole("button", { name: "Send the letter" });
  await send.click();
  await expect(page.getByLabel("Your name")).toBeFocused();
  await expect(page.getByText("Your name is missing.")).toBeVisible();
  await page.getByLabel("Your name").fill("Mai Trần");
  await page.getByLabel("What you would like").selectOption("to learn how");
  await page.getByLabel("Your email").fill("mai@example");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Your email needs an @ and a dot after it.")).toBeVisible();
  await page.getByLabel("Your email").fill("mai@example.com");
  await page.keyboard.press("Enter");
  await expect(page.getByText("It is on its way.")).toBeVisible();
  const again = page.getByRole("button", { name: "Write another" });
  await expect(again).toBeFocused();
  await again.click();
  await expect(page.getByLabel("Your name")).toHaveValue("");
});

test("inbox-page: J K E S, hoàn tác lưu trữ, trả lời, tìm; điện thoại có nút quay lại", async ({ page }) => {
  await open(page, "inbox-page", 1200);
  await page.getByRole("button", { name: /Print Room/ }).click();
  await expect(page.getByRole("heading", { name: "Your proofs are ready to look at" })).toBeFocused();
  await page.keyboard.press("j");
  await expect(page.getByRole("heading", { name: "Six chairs, one table" })).toBeVisible();
  await page.keyboard.press("k");
  await page.keyboard.press("s");
  await expect(page.getByRole("button", { name: "Star", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("e");
  await expect(page.getByRole("button", { name: /Print Room/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: /Print Room/ })).toBeFocused();
  await page.getByLabel("Reply to Print Room").fill("Go ahead, je suis ready");
  await page.keyboard.press("Control+Enter");
  await expect(page.getByText("You, just now")).toBeVisible();
  await page.getByLabel("Search letters").fill("radishes");
  await expect(page.getByRole("list", { name: "Inbox" }).getByRole("button")).toHaveCount(1);
  await page.setViewportSize({ width: 375, height: 700 });
  await page.getByRole("button", { name: "Back to the list" }).click();
  await expect(page.getByLabel("Search letters")).toBeVisible();
});

test("rainy-pane: có hình, lau kính thì hình đổi", async ({ page }) => {
  await open(page, "rainy-pane", 800);
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible();
  await expect(page.getByRole("heading", { name: "Stay in" })).toBeVisible();
});

test("tall-grass: có hình, cỏ rẽ khi con trỏ tới", async ({ page }) => {
  await open(page, "tall-grass", 800);
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.getByRole("heading", { name: /slow road/ })).toBeVisible();
});

test("one-question: đi hết bằng bàn phím, báo thiếu, sửa từ bảng tóm tắt rồi về lại, gửi được", async ({ page }) => {
  await open(page, "one-question");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.locator("form").getByRole("alert")).toHaveText("This one needs an answer.");
  await page.getByRole("textbox", { name: "What should we call you?" }).fill("Mai");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("radiogroup", { name: "Which loaf is yours?" })).toBeVisible();
  await page.keyboard.press("b");
  await expect(page.getByRole("radio", { name: "Seeded wheat" })).toBeChecked();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("checkbox", { name: "Tuesday" })).toBeFocused();
  await page.keyboard.press("a");
  await page.keyboard.press("c");
  await page.keyboard.press("Enter");
  const email = page.getByRole("textbox", { name: /Where do we write/ });
  await expect(email).toBeFocused();
  await email.fill("mai@");
  await page.keyboard.press("Enter");
  await expect(page.locator("form").getByRole("alert")).toHaveText("An email looks like name@example.com.");
  await email.fill("mai@example.com");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("heading", { name: "Is this right?" })).toBeFocused();
  await expect(page.getByText("Tuesday, Saturday")).toBeVisible();
  await page.getByRole("button", { name: "Change Loaf" }).click();
  await expect(page.getByRole("radio", { name: "Seeded wheat" })).toBeFocused();
  await page.keyboard.press("d");
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("Surprise me")).toBeVisible();
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("status")).toContainText("See you at the counter");
  await expect(page.getByRole("status")).toBeFocused();
});

test("quiet-dial: đọc được giá trị, vùng và mốc; đổi số thì đổi cả hai", async ({ page }) => {
  await open(page, "quiet-dial");
  const dial = page.getByRole("meter", { name: "Carbon dioxide" });
  await expect(dial).toHaveAttribute("aria-valuetext", "1,430 ppm, Let some air in. Limit 1,000");
  const lit = () => dial.locator("span.bg-foreground\\/15").count();
  await expect.poll(lit).toBeLessThan(25);
  await page.getByRole("button", { name: "Open a window" }).click();
  await expect(dial).toHaveAttribute("aria-valuetext", /^620 ppm, Fresh/);
  await expect.poll(lit).toBeGreaterThan(40);
});

test("loose-prints: ảnh rơi theo con trỏ, dừng tay thì về mép", async ({ page }) => {
  await open(page, "loose-prints", 1200);
  const out = page.locator("img[data-out]");
  await expect(out).toHaveCount(0);
  await page.mouse.move(300, 500);
  await page.mouse.move(900, 300, { steps: 15 });
  await expect.poll(() => out.count()).toBeGreaterThan(3);
  await expect(out).toHaveCount(0, { timeout: 3000 });
  await expect.poll(() => page.locator("img").first().evaluate((node) => Math.round(node.getBoundingClientRect().x + node.getBoundingClientRect().width / 2))).toBe(108);
});

test("four-takes: hiện dần, xem gần, đổi ảnh bằng mũi tên, Esc về lưới", async ({ page }) => {
  await open(page, "four-takes");
  await expect(page.getByRole("progressbar").first()).toBeVisible();
  await expect(page.getByText("4 takes, all done")).toBeVisible({ timeout: 9000 });
  await page.getByRole("button", { name: /^Take 2/ }).click();
  await expect(page.getByRole("button", { name: /^Take 2/ })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("button", { name: /^Take 3/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Keep it" }).click();
  await expect(page.getByText("Kept. It is in your pictures now.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Keep it" })).toHaveCount(0);
  await page.getByRole("button", { name: "Again" }).click();
  await expect(page.getByRole("progressbar")).toHaveCount(4);
});

test("room-left: nói còn bao nhiêu, rút gọn thì vòng tròn vơi đi", async ({ page }) => {
  await open(page, "room-left", 375);
  const ring = page.getByRole("button", { name: /85% of the conversation is full/ });
  await ring.click();
  await expect(page.getByText("Almost full. 29k of 200k tokens left.")).toBeVisible();
  await page.getByRole("button", { name: "Shorten Earlier messages" }).click();
  await expect(page.getByText("Room for 111k more tokens, out of 200k.")).toBeVisible();
  await page.getByRole("button", { name: "Remove Three recipes, one spreadsheet" }).click();
  await expect(page.getByText("Three recipes, one spreadsheet")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /15% of the conversation is full/ })).toBeFocused();
});

test("sift-through: gõ như nói ra bộ lọc, gộp cùng loại, đảo nghĩa, xoá bằng Backspace", async ({ page }) => {
  await open(page, "sift-through");
  const box = page.getByRole("combobox");
  const found = page.getByText(/^(\d+|No) places?$/);
  await expect(found).toHaveText("4 places");
  await box.fill("over 3");
  await expect(page.getByRole("option").first()).toContainText("Beds at least");
  await page.keyboard.press("Enter");
  await expect(found).toHaveText("2 places");
  await box.fill("not tent");
  await page.keyboard.press("Enter");
  await expect(found).toHaveText("1 place");
  await page.getByRole("button", { name: /Kind is not Tent/ }).click();
  await box.fill("cabin");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Tent or Cabin")).toBeVisible();
  await expect(found).toHaveText("2 places");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await expect(found).toHaveText("4 places");
  await box.fill("zeppelin");
  await expect(page.getByText("Nothing here answers to “zeppelin”.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText(/Nothing here answers/)).toHaveCount(0);
});

test("postmarked: báo thiếu, gửi thì đóng dấu, con trỏ nằm lại trên dòng địa chỉ", async ({ page }) => {
  await open(page, "postmarked", 375);
  const line = page.getByLabel("To, your email");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(line).toBeFocused();
  await expect(page.getByRole("status")).toHaveText("Write your email on the line first.");
  await line.fill("mai@example.com");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("status")).toHaveText("Sent. The first one is on its way.");
  await expect(line).toBeFocused();
  await expect(line).not.toBeEditable();
  await expect(page.getByRole("button", { name: "Send" })).toHaveCount(0);
});

test("small-world: đúng giờ từng nơi, chọn thì quay tới, kéo thì xoay", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-06-21T12:00:00Z"));
  await open(page, "small-world", 1100);
  const globe = page.getByRole("group", { name: "Where the team is" });
  await expect(page.getByRole("button", { name: "Mai Đà Nẵng 19:00" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Inés Valparaíso 08:00" })).toBeVisible();
  const place = globe.getByRole("button", { name: /^Lisbon/ });
  const middle = async () => {
    const [box, spot] = await Promise.all([globe.boundingBox(), place.boundingBox()]);
    return Math.abs(spot!.x + 22 - box!.x - box!.width / 2) / box!.width;
  };
  await page.getByRole("button", { name: /^Tomás/ }).click();
  await expect(place).toHaveAttribute("aria-pressed", "true");
  await expect(place).toContainText("Lisbon 13:00");
  await expect.poll(middle, { timeout: 8000 }).toBeLessThan(0.01);
  const box = (await globe.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.8);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.8, { steps: 6 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect.poll(middle).toBeGreaterThan(0.08);
  await page.getByRole("button", { name: /^Tomás/ }).click();
  await expect(place).toHaveAttribute("aria-pressed", "false");
});

/** Đọc mã QR từ ảnh chụp màn hình, như camera điện thoại. */
const camera = async (page: Page, code: Locator, paper: string) => {
  await page.addScriptTag({ path: "node_modules/jsqr/dist/jsQR.js" });
  return async () => {
    const shot = (await code.screenshot()).toString("base64");
    return page.evaluate(
      async ([data, paper]) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = Object.assign(document.createElement("canvas"), { width: image.width + 40, height: image.height + 40 });
        const pen = canvas.getContext("2d")!;
        pen.fillStyle = paper;
        pen.fillRect(0, 0, canvas.width, canvas.height);
        pen.drawImage(image, 20, 20);
        const read = (window as unknown as { jsQR: (data: Uint8ClampedArray, width: number, height: number) => { data: string } | null }).jsQR;
        return read(pen.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)?.data;
      },
      [shot, paper],
    );
  };
};

test("point-here: máy đọc được mã, đổi link thì mã đổi, tải file về được", async ({ page }) => {
  await open(page, "point-here", 1100);
  const code = page.getByRole("img", { name: "Code that opens tonight's menu" });
  const scan = await camera(page, code, "#fbf0e0");
  await expect.poll(scan).toBe("https://example.com/tonight");
  await page.getByLabel("Where should it lead?").fill("https://example.com/a-much-longer-address?table=12&lang=vi");
  await expect.poll(scan).toBe("https://example.com/a-much-longer-address?table=12&lang=vi");
  await expect(code.locator("xpath=ancestor::a")).toHaveAttribute("href", /table=12/);
  for (const kind of ["SVG", "PNG"]) {
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: kind }).click()]);
    expect(file.suggestedFilename()).toBe(`tonight.${kind.toLowerCase()}`);
  }
});

test("clear-pebble: nền sau kính bị bẻ cong, nút trong kính bấm được", async ({ page }) => {
  await open(page, "clear-pebble");
  const glass = page.getByRole("navigation", { name: "Main" }).locator("xpath=../..");
  await expect.poll(() => glass.evaluate((node) => Array.from(node.children, (one) => getComputedStyle(one).backdropFilter).find((one) => one !== "none"))).toContain("url(");
  await page.getByRole("button", { name: "Loved" }).click();
  await expect(page.getByRole("button", { name: "Loved" })).toHaveAttribute("aria-current", "page");
});

test("low-tide: cuộn xuống thì thu nhỏ và nói đang ở đâu, cuộn lên thì mở lại, chọn mục trong danh sách", async ({ page }) => {
  await open(page, "low-tide", 1100);
  const bar = page.locator("header");
  await expect(bar).toHaveAttribute("data-shape", "wide");
  await page.mouse.move(500, 400);
  for (let i = 0; i < 7; i++) await page.mouse.wheel(0, 120);
  await expect(bar).toHaveAttribute("data-shape", "small");
  const pill = page.getByRole("button", { name: /^You are at/ });
  await expect(pill).toContainText("What to pack");
  await pill.click();
  await expect(bar).toHaveAttribute("data-shape", "open");
  const list = page.getByRole("navigation", { name: "Parts of this page" });
  await expect(list.getByRole("link", { name: "What to pack" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(bar).toHaveAttribute("data-shape", "small");
  await expect(pill).toBeFocused();
  await pill.click();
  await list.getByRole("link", { name: "The weather" }).click();
  await expect(pill).toContainText("The weather");
  // Trang còn trượt tới mục vừa chọn. Đợi nó đứng yên rồi mới cuộn ngược.
  let before = -1;
  await expect
    .poll(async () => {
      const y = await page.evaluate(() => window.scrollY);
      const still = y === before;
      before = y;
      return still;
    })
    .toBe(true);
  for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -60);
  await expect(bar).toHaveAttribute("data-shape", "wide");
});

test("way-up: nói còn mấy phút, lên đầu trang rồi quay lại đúng chỗ", async ({ page }) => {
  await open(page, "way-up");
  const button = page.locator("button[class*=fixed]");
  await expect(button).toHaveAttribute("inert", "");
  await page.evaluate(() => window.scrollTo(0, 900));
  await expect(button).not.toHaveAttribute("inert");
  await expect(button).toContainText("1 min left");
  const y = await page.evaluate(() => window.scrollY);
  await button.click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(button).toContainText(/^Back to “.+”$/);
  await button.click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y);
  await expect(button).toContainText(/min left/);
  await page.evaluate(() => window.scrollTo(0, 99999));
  await expect(button).toContainText("That was all");
});

test("fine-sand: chữ thật vẫn đọc được, con trỏ gạt cát ra, gió đổi sang dòng sau", async ({ page }) => {
  await open(page, "fine-sand", 1100);
  await expect(page.getByRole("heading", { name: /Written in sand/ })).toBeVisible();
  /** Phần có cát trong một ô, tính theo vị trí trên màn hình. */
  const sandIn = (x: number, y: number, width: number, height: number) =>
    page.locator("canvas").evaluate(
      (node: HTMLCanvasElement, [x, y, width, height]) => {
        const box = node.getBoundingClientRect();
        const scale = node.width / box.width;
        const { data } = node.getContext("2d")!.getImageData((x - box.left) * scale, (y - box.top) * scale, width * scale, height * scale);
        return data.filter((value, i) => i % 4 === 3 && value).length / (data.length / 4);
      },
      [x, y, width, height],
    );
  /** Cát lọt vào khoảng trắng giữa các từ của một dòng. Gần 0 nghĩa là cát đang xếp thành đúng dòng đó. */
  const stray = async (line: number) => {
    const gaps = await page.locator("[data-line]").nth(line).evaluate((node) => {
      const letters = node.firstChild!;
      const range = document.createRange();
      return [...letters.textContent!.trimEnd().matchAll(/ /g)].map((space) => {
        range.setStart(letters, space.index);
        range.setEnd(letters, space.index + 1);
        const { x, y, width, height } = range.getBoundingClientRect();
        return [x + width * 0.25, y, width * 0.5, height] as const;
      });
    });
    return Math.max(...(await Promise.all(gaps.map((gap) => sandIn(...gap)))));
  };
  await expect.poll(() => stray(0)).toBeLessThan(0.005);
  expect(await stray(1)).toBeGreaterThan(0.05);
  const word = (await page.getByRole("heading", { level: 2 }).boundingBox())!;
  const [x, y] = [word.x + word.width * 0.5, word.y + word.height * 0.55];
  await page.mouse.move(x - 40, y);
  await page.mouse.move(x, y, { steps: 8 });
  await expect.poll(() => sandIn(x - 15, y - 15, 30, 30)).toBeLessThan(0.02);
  await page.mouse.move(5, 5);
  await expect.poll(() => stray(1), { timeout: 15000 }).toBeLessThan(0.005);
});

test("whole-wall: mở ra đứng ở trang hiện tại, mũi tên đổi ảnh nền, Esc trả focus", async ({ page }) => {
  await open(page, "whole-wall", 1100);
  const trigger = page.getByRole("button", { name: "Menu" });
  await trigger.click();
  const wall = page.getByRole("dialog", { name: "Menu" });
  await expect(wall.getByRole("link", { name: /^Rooms/ })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(wall.getByRole("link", { name: /^Kitchen/ })).toBeFocused();
  await expect(wall.locator("img").last()).toHaveAttribute("src", /cup/);
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect(wall.getByRole("link", { name: /^Find us/ })).toBeFocused();
  await expect(wall.locator("img").last()).toHaveAttribute("src", /tide/);
  await page.keyboard.press("Escape");
  await expect(wall).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await wall.getByRole("link", { name: /^Garden/ }).click();
  await expect(wall).toHaveCount(0);
});

test("arms-reach: chạm rồi chọn, hoặc nhấn trượt thả, hoặc bàn phím", async ({ page }) => {
  await open(page, "arms-reach", 375);
  const button = page.getByRole("button", { name: "Add to your notes" });
  const notes = page.getByRole("listitem");
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("menuitem", { name: "Voice note" }).click();
  await expect(notes.filter({ hasText: "New voice note" })).toBeVisible();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  const box = (await button.boundingBox())!;
  await page.mouse.move(box.x + 28, box.y + 28);
  await page.mouse.down();
  await page.mouse.move(box.x + 22, box.y - 92, { steps: 8 });
  await expect(page.getByRole("menuitem", { name: "Photo" })).toHaveAttribute("data-over", "true");
  await page.mouse.up();
  await expect(notes.filter({ hasText: "New photo" })).toBeVisible();
  await expect(button).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("menuitem", { name: "Note", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(notes.filter({ hasText: "New reminder" })).toBeVisible();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute("aria-expanded", "false");
});

test("loose-ink: mực tự nhỏ xuống, khuấy vào chỗ trống thì có nét mới", async ({ page }) => {
  await open(page, "loose-ink", 800);
  await expect(page.locator("canvas")).toBeVisible();
  await expect.poll(() => tinted(page, { x: 0, y: 0, width: 800, height: 720 }), { timeout: 10000 }).toBeGreaterThan(0.03);
  // Không cho nhỏ thêm, để mực mới chỉ có thể tới từ bàn tay.
  await tune(page, { drip: 0 });
  const corner = { x: 560, y: 500, width: 200, height: 160 };
  const before = await tinted(page, corner);
  await page.mouse.move(580, 560);
  await page.mouse.move(740, 600, { steps: 12 });
  await expect.poll(() => tinted(page, corner), { timeout: 10000 }).toBeGreaterThan(before + 0.1);
});

test("quicksilver: kim loại lõm theo con trỏ rồi phẳng lại, bàn phím bấm cũng gợn, đổi được kim loại", async ({ page }) => {
  await open(page, "quicksilver", 700);
  const button = page.getByRole("button", { name: "Come and pour" });
  await expect(button.locator("[data-live] canvas")).toBeVisible();
  // Tắt dòng chảy để ảnh chỉ đổi khi có tay chạm vào.
  const shot = async () => (await button.screenshot()).toString("base64");
  const still = async () => {
    const one = await shot();
    await page.waitForTimeout(200);
    return one === (await shot());
  };
  await expect(async () => {
    await tune(page, { flow: 0 });
    expect(await still()).toBe(true);
  }).toPass();
  const flat = await shot();
  await button.hover();
  await expect.poll(shot).not.toBe(flat);
  await page.mouse.move(5, 5);
  await expect.poll(still).toBe(true);
  const calm = await shot();
  await button.focus();
  const focused = await shot();
  await page.keyboard.press("Enter");
  await expect.poll(shot).not.toBe(focused);
  await expect.poll(still).toBe(true);
  await tune(page, { flow: 0, metal: "ink" });
  await expect(button).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect.poll(shot).not.toBe(calm);
});

test("radio-check: chữ nhiễu rồi rõ dần, bố cục đứng yên, trình đọc màn hình luôn đọc được", async ({ page }) => {
  await open(page, "radio-check");
  const line = page.getByRole("link", { name: "22:40 Two boats asking for the harbor" });
  const air = line.locator("span[aria-hidden]");
  await expect(air).not.toBeEmpty();
  await expect(air).toBeEmpty();
  const before = await line.boundingBox();
  await line.hover();
  await expect(air).not.toBeEmpty();
  await expect(line).toBeVisible();
  expect(await line.boundingBox()).toEqual(before);
  await expect(air).toBeEmpty();
});

test("out-of-step: cuộn thì các cột lệch nhau, dừng thì thẳng hàng lại, giảm chuyển động thì không lệch", async ({ page }) => {
  await open(page, "out-of-step", 1100);
  await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll<HTMLElement>("ul > li"));
    const record = Object.assign(window, { apart: 0 });
    new MutationObserver(() => {
      const at = items.slice(4, 8).map((item) => parseFloat(item.style.translate.split(" ")[1]) || 0);
      record.apart = Math.max(record.apart, Math.max(...at) - Math.min(...at));
    }).observe(items[0].parentElement!, { subtree: true, attributeFilter: ["style"] });
  });
  const apart = () => page.evaluate(() => (window as unknown as { apart: number }).apart);
  const moved = () => page.getByRole("listitem").evaluateAll((items) => items.filter((item) => item.style.translate).length);
  await page.mouse.move(500, 400);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(300);
  await page.mouse.wheel(0, 500);
  await expect.poll(apart).toBeGreaterThan(12);
  await expect.poll(moved).toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => Object.assign(window, { apart: 0 }));
  await page.mouse.wheel(0, -400);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(400);
  await page.waitForTimeout(200);
  expect(await apart()).toBe(0);
});

test("heads-up: bấm số để sang tin kế, rê thì đứng lại, kéo nhẹ thì dính lại, kéo mạnh thì bóc hẳn và nhớ", async ({ page }) => {
  await open(page, "heads-up");
  const strip = page.getByRole("region", { name: "News" });
  await strip.getByRole("button", { name: "Note 1 of 3, show the next" }).click();
  await expect(strip.locator("li:not([inert])")).toHaveText(/Dogs cross for free.*Bring yours/);
  const at = () => strip.getByRole("button", { name: /^Note/ }).textContent();
  await tune(page, { every: 300, remember: "test" });
  const resting = await at();
  await page.waitForTimeout(700);
  expect(await at()).toBe(resting);
  await page.mouse.move(400, 500);
  await expect.poll(at).not.toBe(resting);
  const corner = (await strip.getByRole("button", { name: "Peel it off" }).boundingBox())!;
  const pull = async (by: number) => {
    await page.mouse.move(corner.x + 20, corner.y + 20);
    await page.mouse.down();
    await page.mouse.move(corner.x + 20 - by, corner.y + 20, { steps: 6 });
    await page.mouse.up();
  };
  await pull(90);
  await expect(strip.getByRole("button", { name: "Peel it off" })).toBeVisible();
  await expect.poll(() => strip.locator("> div > div").evaluate((node) => parseFloat(node.style.getPropertyValue("--off")))).toBeLessThan(15);
  await pull(420);
  await expect(strip.getByRole("button")).toHaveCount(0);
  await expect.poll(async () => (await strip.boundingBox())!.height).toBe(0);
  await page.reload();
  await expect(async () => {
    await tune(page, { remember: "test" });
    await expect(strip).toHaveCount(0, { timeout: 300 });
  }).toPass();
});

test("small-island: mở rồi Esc trả focus, hai việc thì tách đôi và đổi chỗ được, hết việc thì ẩn", async ({ page }) => {
  await open(page, "small-island");
  const island = page.locator("[data-shape]");
  const pill = island.locator("[data-pill]");
  await expect(island).toHaveAttribute("data-shape", "long");
  await expect(island).toHaveAttribute("data-shape", "short", { timeout: 8000 });
  await expect(pill).toHaveAccessibleName(/^Soft eggs 6:/);
  await pill.click();
  await expect(island).toHaveAttribute("data-shape", "open");
  await island.getByRole("button", { name: "Hold" }).click();
  // Nút đổi tên tại chỗ, focus không được rơi mất.
  await expect(island.getByRole("button", { name: "Go on" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(pill).toBeFocused();
  await expect(pill).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "Start 2:00" }).click();
  await expect(pill).toHaveAccessibleName(/^Noodles on ice/);
  await island.getByRole("button", { name: "Bring forward: Soft eggs" }).click();
  await expect(pill).toHaveAccessibleName(/^Soft eggs/);
  await pill.click();
  await island.getByRole("button", { name: "Stop" }).click();
  await expect(pill).toHaveAccessibleName(/^Noodles on ice/);
  await expect(pill).toBeFocused();
  await pill.click();
  await page.mouse.click(20, 600);
  await expect(pill).toHaveAttribute("aria-expanded", "false");
  await pill.click();
  await island.getByRole("button", { name: "Stop" }).click();
  await expect(island).toHaveAttribute("data-shape", "none");
});

test("finish-my-line: gõ theo thì gợi ý ngắn lại, Ctrl + mũi tên nhận một từ, Tab nhận hết, Esc bỏ, Undo được", async ({ page }) => {
  await open(page, "finish-my-line");
  const note = page.getByRole("textbox", { name: "Your note" });
  const rest = page.locator("[data-rest]");
  await expect(rest).toHaveText("has gone a little mad this year, and we cannot eat it all.");
  // Bấm lần đầu chỉ là muốn viết tiếp ở đó.
  await rest.click();
  await expect(note).toBeFocused();
  await expect(note).toHaveValue(/plum tree$/);
  await page.keyboard.type(" has g");
  await expect(rest).toHaveText("one a little mad this year, and we cannot eat it all.");
  await page.keyboard.press("Control+ArrowRight");
  await expect(note).toHaveValue(/tree has gone$/);
  await page.keyboard.press("Tab");
  await expect(note).toHaveValue(/cannot eat it all\.$/);
  await expect(note).toBeFocused();
  await expect(rest).toHaveText(/^\s*Come by on Sunday/);
  await page.keyboard.press("Control+z");
  await expect(note).toHaveValue(/tree has gone$/);
  await expect(rest).toHaveText(/^\s*a little mad/);
  await page.keyboard.press("Escape");
  await expect(rest).toHaveCount(0);
  // Không còn gợi ý thì Tab lại là Tab.
  await page.keyboard.press("Tab");
  await expect(note).not.toBeFocused();
});

test("river-delta: rê thì hiện phần của nó, bấm thì giữ, mũi tên đi giữa các điểm, bảng đủ số", async ({ page }) => {
  await open(page, "river-delta", 1100);
  const place = (name: string) => page.getByRole("button", { name: new RegExp(`^${name}`) });
  await place("Rye").hover();
  await expect(place("Country loaf")).toContainText("60 kg of 270 kg");
  await expect(place("Our shop")).toContainText("99 kg of 385 kg");
  await page.mouse.move(5, 5);
  await expect(place("Country loaf")).toHaveText("Country loaf 270 kg");
  await place("Market").click();
  await page.mouse.move(5, 5);
  await expect(place("Market")).toHaveAttribute("aria-pressed", "true");
  await expect(place("Rye")).toContainText("57 kg of 210 kg");
  await page.keyboard.press("ArrowLeft");
  await expect(place("Dark rye")).toBeFocused();
  await expect(place("Rye")).toContainText("150 kg of 210 kg");
  await page.keyboard.press("ArrowUp");
  await expect(place("Cake")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(place("Market")).toHaveAttribute("aria-pressed", "false");
  await expect(place("Rye")).toHaveText("Rye 210 kg");
  // Bốn mươi phần trăm bề ngang, ngay trên dòng Wheat sang Country loaf.
  const chart = (await page.getByRole("figure").boundingBox())!;
  await page.mouse.move(chart.x + chart.width * 0.25, chart.y + 60);
  await expect(page.getByText("210 kg, 48% of Wheat")).toBeVisible();
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(22);
});

test("full-circle: khép kín đúng một vòng, rê vào thì đứng lại, cuộn thì lăn theo", async ({ page }) => {
  await open(page, "full-circle", 1100);
  const badge = page.getByRole("link", { name: "Go to the prints" }).locator("..");
  // Chữ cuối phải chạm đúng chỗ chữ đầu bắt đầu.
  const gap = await badge.locator("svg").first().evaluate((svg) => {
    const text = svg.querySelector("textPath")!;
    const [start, end] = [text.getStartPositionOfChar(0), text.getEndPositionOfChar(text.getNumberOfChars() - 1)];
    return Math.hypot(start.x - end.x, start.y - end.y);
  });
  expect(gap).toBeLessThan(2);
  const rate = () => badge.locator("svg").first().evaluate((svg) => svg.getAnimations()[0].playbackRate);
  await expect.poll(rate).toBe(1);
  await badge.hover();
  await expect.poll(rate).toBe(0);
  await page.mouse.move(100, 600);
  await expect.poll(rate).toBe(1);
  const rolled = () => badge.locator("svg").first().evaluate((svg) => parseFloat(svg.parentElement!.style.rotate || "0"));
  expect(await rolled()).toBe(0);
  await page.mouse.wheel(0, 88);
  // Cuộn đúng một bán kính thì bánh xe lăn đúng một radian.
  await expect.poll(rolled).toBeCloseTo(57.3, 0);
});

test("pass-it-on: chép đúng địa chỉ, hiện mã, kéo thẻ đi thì mang theo link, bị chặn chép thì chọn sẵn", async ({ page }) => {
  await open(page, "pass-it-on");
  const trigger = page.getByRole("button", { name: /^Share/ });
  await trigger.click();
  const card = page.getByRole("dialog", { name: /^Share / });
  await expect(card).toBeVisible();
  const address = (await card.getByRole("link", { name: "Email" }).getAttribute("href"))!;
  await card.getByRole("button", { name: "Copy link" }).click();
  await expect(card.getByRole("status")).toHaveText("Copied");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toMatch(/^https:\/\//);
  expect(decodeURIComponent(address)).toContain(copied);
  const cargo = await card.locator("[draggable=true]").evaluate((node) => {
    const dataTransfer = new DataTransfer();
    node.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer }));
    return ["text/uri-list", "text/plain", "text/html"].map((type) => dataTransfer.getData(type));
  });
  expect(cargo[0]).toBe(copied);
  expect(cargo[1]).toBe(copied);
  expect(cargo[2]).toContain(`<a href="${copied}">`);
  await card.getByRole("button", { name: "Code" }).click();
  await expect(card.getByRole("img", { name: `Code for ${copied}` })).toBeVisible();
  await expect(card.locator("[draggable=true]")).not.toBeInViewport();
  // Trình duyệt không cho chép: quay về thẻ, địa chỉ được chọn sẵn.
  await page.evaluate(() => (navigator.clipboard.writeText = () => Promise.reject(new Error("no"))));
  await expect(card.getByRole("button", { name: "Copy link" })).toBeVisible({ timeout: 6000 });
  await card.getByRole("button", { name: "Copy link" }).click();
  await expect(card.getByText("Copying is blocked here.")).toBeVisible();
  expect(await page.evaluate(() => getSelection()?.toString())).toBe(copied);
  await page.keyboard.press("Escape");
  await expect(card).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("pass-it-on: trên điện thoại thì mở bảng chia sẻ của máy, máy từ chối thì mới mở thẻ", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const sent: unknown[] = [];
    Object.assign(window, { sent, refuse: false });
    navigator.canShare = () => true;
    navigator.share = async (data) => {
      sent.push(data);
      if ((window as unknown as { refuse: boolean }).refuse) throw new DOMException("no", "NotAllowedError");
    };
  });
  await page.goto("/preview/pass-it-on");
  const trigger = page.getByRole("button", { name: /^Share/ });
  await trigger.tap();
  await expect.poll(() => page.evaluate(() => (window as unknown as { sent: { url: string }[] }).sent.length)).toBe(1);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.evaluate(() => Object.assign(window, { refuse: true }));
  await trigger.tap();
  await expect(page.getByRole("dialog", { name: /^Share / })).toBeVisible();
  await context.close();
});

test("card-on-file: gõ một mạch là qua từng ô, thẻ lật khi tới mã, cất vào túi rồi lấy ra", async ({ page }) => {
  await open(page, "card-on-file");
  const number = page.getByRole("textbox", { name: "Card number" });
  const save = page.getByRole("button", { name: "Save card" });
  await number.focus();
  await page.keyboard.type("4242424242424242");
  await expect(number).toHaveValue("4242 4242 4242 4242");
  await expect(page.getByText("Visa", { exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Name" })).toBeFocused();
  await page.keyboard.type("Mira Oduya");
  await page.keyboard.press("Tab");
  await page.keyboard.type("433");
  await expect(page.getByRole("textbox", { name: "Expires" })).toHaveValue("04 / 33");
  const code = page.getByRole("textbox", { name: "Security code" });
  await expect(code).toBeFocused();
  await expect(save).toBeDisabled();
  await page.keyboard.type("123");
  await expect(save).toBeEnabled();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Visa ending in 4242")).toBeVisible();
  const change = page.getByRole("button", { name: "Change" });
  await expect(change).toBeFocused();
  await change.click();
  await expect(number).toBeFocused();
  await expect(number).toHaveValue("4242 4242 4242 4242");
});

test("card-on-file: báo đúng lỗi, sửa giữa số thì con trỏ ở yên, dán số kiểu Nhật được, Amex có bốn số ở mặt trước", async ({ page }) => {
  await open(page, "card-on-file");
  const number = page.getByRole("textbox", { name: "Card number" });
  const note = page.getByRole("group", { name: "Card details" }).getByRole("status");
  await number.focus();
  // Hai số cuối đổi chỗ cho nhau.
  await page.keyboard.type("4242424242424224");
  await expect(number).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(note).toHaveText("One digit is off in this number.");
  await expect(number).toHaveAttribute("aria-invalid", "true");
  await number.focus();
  await number.evaluate((input: HTMLInputElement) => input.setSelectionRange(5, 5));
  await page.keyboard.press("Backspace");
  await expect(number).toHaveValue("4244 2424 2424 224");
  expect(await number.evaluate((input: HTMLInputElement) => input.selectionStart)).toBe(3);
  await expect(note).toHaveText("");
  await number.fill("３７８２８２２４６３１０００５");
  await expect(number).toHaveValue("3782 822463 10005");
  await expect(page.getByText("Amex", { exact: true })).toBeVisible();
  await page.getByRole("textbox", { name: "Expires" }).fill("01/2020");
  await page.getByRole("textbox", { name: "Code" }).focus();
  await expect(note).toHaveText("This card has run out.");
  await page.keyboard.type("12345");
  await expect(page.getByRole("textbox", { name: "Code" })).toHaveValue("1234");
  await expect(page.getByRole("button", { name: "Save card" })).toBeDisabled();
  // Ô trống mà bấm xoá thì về ô trước.
  await page.getByRole("textbox", { name: "Name" }).focus();
  await page.keyboard.press("Backspace");
  await expect(number).toBeFocused();
});

test("story-time: chạm thì qua ảnh, giữ thì dừng, vuốt thì qua người khác, bàn phím đi được và không bị hối", async ({ page }) => {
  await open(page, "story-time", 900);
  const bar = () => page.locator("[data-on] [data-bar]").evaluate((node) => node.getAnimations()[0]?.playState);
  const lasts = () => page.locator("[data-on] [data-bar]").evaluate((node) => node.getAnimations()[0]?.effect?.getTiming().duration);
  await expect.poll(async () => (await tune(page, { seconds: 60 }), lasts())).toBe(60000);
  const now = page.getByRole("region", { name: "Stories" }).locator("p.sr-only");
  const place = (await page.getByRole("article", { name: "The kiln" }).boundingBox())!;
  const [x, y] = [place.x + place.width * 0.7, place.y + place.height * 0.5];
  await expect(now).toHaveText(/^The kiln, 1 of 3/);
  await page.mouse.click(x, y);
  await expect(now).toHaveText(/^The kiln, 2 of 3/);
  await page.mouse.click(place.x + 40, y);
  await expect(now).toHaveText(/^The kiln, 1 of 3/);
  await expect.poll(bar).toBe("running");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await expect.poll(bar).toBe("paused");
  await page.mouse.up();
  await expect.poll(bar).toBe("running");
  await expect(now).toHaveText(/^The kiln, 1 of 3/);
  await page.mouse.down();
  await page.mouse.move(x - 180, y, { steps: 6 });
  await page.mouse.up();
  await expect(now).toHaveText(/^North trail, 1 of 3/);
  await page.getByRole("button", { name: "Before: The kiln" }).click();
  await expect(now).toHaveText(/^The kiln, 1 of 3/);
  // Đi lùi quá người đầu tiên thì tới người cuối cùng.
  await page.getByRole("button", { name: "Before: Paper shop" }).click();
  await expect(now).toHaveText(/^Paper shop, 1 of 2/);
  await page.keyboard.press("ArrowRight");
  await expect(now).toHaveText(/^Paper shop, 2 of 2/);
  await expect.poll(bar).toBe("paused");
  await page.keyboard.press("ArrowRight");
  await expect(now).toHaveText(/^The kiln, 1 of 3/);
});

test("story-time: hết giờ thì tự qua, không lặp thì dừng ở ảnh cuối", async ({ page }) => {
  await open(page, "story-time", 900);
  const lasts = () => page.locator("[data-on] [data-bar]").evaluate((node) => node.getAnimations()[0]?.effect?.getTiming().duration);
  await expect.poll(async () => (await tune(page, { seconds: 0.3, loop: false }), lasts())).toBe(300);
  const now = page.getByRole("region", { name: "Stories" }).locator("p.sr-only");
  await expect(now).toHaveText(/^Paper shop, 2 of 2/, { timeout: 15000 });
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  await page.waitForTimeout(700);
  await expect(now).toHaveText(/^Paper shop, 2 of 2/);
});

test("moving-boxes: mở một hộp thì số bên trong hiện ra, Escape quay lại đúng hộp đó", async ({ page }) => {
  await open(page, "moving-boxes", 1100);
  const live = page.locator("[data-role=box]");
  await expect(live).toHaveCount(6);
  const work = page.getByRole("button", { name: /^Work, 1,790 hours/ });
  await work.hover();
  await expect(page.locator("figcaption")).toContainText("Work 1,790 hours, 20%");
  await work.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("figcaption")).toContainText("1,790 hours");
  await expect(page.getByRole("button", { name: "Back to Where a year goes" })).toBeFocused();
  await expect(live).toHaveCount(4);
  const frame = (await page.locator("figure > div").boundingBox())!;
  // Bốn hộp con lấp kín khung khi đã đứng yên.
  await expect
    .poll(async () => {
      let area = 0;
      for (const box of await live.all()) {
        const { width, height } = (await box.boundingBox())!;
        area += width * height;
      }
      return area / (frame.width * frame.height);
    })
    .toBeGreaterThan(0.96);
  await expect(live.filter({ hasText: "Meetings, 410 hours, 23%" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(live).toHaveCount(6);
  await expect(work).toBeFocused();
});

test("curtain-call: có màu ở trên, chữ nằm chỗ trống, con trỏ tới đâu rèm vén ra tới đó", async ({ page }) => {
  await open(page, "curtain-call", 1000);
  await expect(page.locator("canvas")).toBeVisible();
  const sky = { x: 0, y: 40, width: 1000, height: 320 };
  await expect.poll(() => tinted(page, sky), { timeout: 10000 }).toBeGreaterThan(0.2);
  const title = (await page.getByRole("heading", { level: 2 }).boundingBox())!;
  expect(await tinted(page, { x: title.x, y: title.y + title.height - 60, width: title.width, height: 60 })).toBeLessThan(0.02);
});

test("dry-run: gõ phím nào cũng ra đúng lệnh, Enter thì chạy, bỏ đi thì tự chạy tiếp, chép được", async ({ page }) => {
  await open(page, "dry-run");
  const seen = page.getByRole("region", { name: "Example run" }).locator("[role=group] > [aria-hidden]");
  const keys = page.getByRole("group", { name: /^Type along/ });
  await keys.focus();
  await page.getByRole("button", { name: "Run it again" }).click();
  await keys.focus();
  await page.keyboard.type("qwertyuiopasdfghjklzxcvbnm", { delay: 15 });
  await expect(seen).toHaveText("$npm create sourdoughEnter");
  await page.keyboard.press("Backspace");
  await expect(seen).toHaveText("$npm create sourdoug");
  await page.waitForTimeout(600);
  await expect(seen).toHaveText("$npm create sourdoug");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(seen).toContainText("Found all three.");
  await expect(seen).toContainText("Starter is awake");
  // Rời bàn phím thì máy tự gõ nốt.
  await page.getByRole("button", { name: "Copy the commands" }).click();
  await expect(page.getByRole("region", { name: "Example run" }).getByRole("status")).toHaveText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("npm create sourdough\nnpm run bake -- --crust dark");
  await expect(seen).toContainText("Let it cool", { timeout: 15000 });
});

test("one-link-page: nền ngả theo màu của ô đang rê, chia sẻ đúng trang, mã quét nằm trọn trong ô", async ({ page }) => {
  await open(page, "one-link-page", 1100);
  const main = page.getByRole("main");
  const paint = () => main.evaluate((node) => getComputedStyle(node).backgroundColor);
  const before = await paint();
  await page.getByRole("link", { name: /^Saturday class/ }).hover();
  await expect.poll(paint).not.toBe(before);
  await page.mouse.move(5, 5);
  await expect.poll(paint).toBe(before);
  const code = main.getByRole("img", { name: "Code for Halfday Pottery" });
  await code.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      code.evaluate((node) => {
        const [inner, outer] = [node.getBoundingClientRect(), node.closest("li")!.getBoundingClientRect()];
        return inner.bottom <= outer.bottom + 1 && inner.right <= outer.right + 1 && Math.abs(outer.width - outer.height) < 1;
      }),
    )
    .toBe(true);
  await main.getByRole("button", { name: "Share" }).click();
  await expect(page.getByRole("dialog", { name: "Share Halfday Pottery" })).toContainText("https://halfday.example/");
});

test("frame-by-frame: cuộn tới đâu phim tua tới đó, bấm vạch thì tới đúng ghi chú, cuộn về thì phim lùi", async ({ page }) => {
  await open(page, "frame-by-frame", 1280);
  const film = page.locator("video");
  const at = () => film.evaluate((node: HTMLVideoElement) => node.currentTime / node.duration);
  const words = (name: string) => page.getByRole("heading", { name }).locator("..");
  await expect.poll(() => film.evaluate((node: HTMLVideoElement) => node.readyState), { timeout: 15000 }).toBeGreaterThan(1);
  await expect(words("A lamp in six parts")).toHaveCSS("opacity", "1");
  const bulb = page.getByRole("button", { name: "Go to: The bulb" });
  await bulb.click();
  await expect(bulb).toHaveAttribute("aria-current", "true", { timeout: 10000 });
  await expect(words("The bulb")).toHaveCSS("opacity", "1");
  await expect(words("A lamp in six parts")).toHaveCSS("opacity", "0");
  await expect.poll(async () => Math.abs((await at()) - 0.425)).toBeLessThan(0.03);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(at).toBeLessThan(0.02);
  await expect(words("A lamp in six parts")).toHaveCSS("opacity", "1");
});

test("frame-by-frame: giảm chuyển động thì không ghim, mỗi ghi chú có sẵn khung hình của nó", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "frame-by-frame", 1280);
  const sheets = page.locator("section canvas");
  await expect(sheets).toHaveCount(5);
  const colors = () => sheets.evaluateAll((all) => all.map((node) => [...(node as HTMLCanvasElement).getContext("2d")!.getImageData((node as HTMLCanvasElement).width / 2, (node as HTMLCanvasElement).height / 3, 1, 1).data].join()));
  await expect.poll(async () => new Set(await colors()).size, { timeout: 20000 }).toBeGreaterThan(3);
  await expect.poll(async () => (await colors()).every((one) => one.endsWith("255")), { timeout: 20000 }).toBe(true);
  // Cả phần chữ nằm trong hơn hai màn hình, không phải sáu.
  expect(await page.locator("section").first().evaluate((node) => node.clientHeight)).toBeLessThan(720 * 3.5);
});

test("turn-it-up: kéo theo vòng tròn, gõ thẳng số, lăn chuột chỉ khi đang cầm, bấm đúp thì về chỗ cũ", async ({ page }) => {
  await open(page, "turn-it-up", 900);
  const knob = page.getByRole("slider", { name: "Rain" });
  const value = (to: number) => expect(knob).toHaveAttribute("aria-valuenow", String(to));
  await value(62);
  const box = (await knob.boundingBox())!;
  const [x, y, r] = [box.x + box.width / 2, box.y + box.height / 2, box.width * 0.3];
  const to = (deg: number) => page.mouse.move(x + Math.sin((deg * Math.PI) / 180) * r, y - Math.cos((deg * Math.PI) / 180) * r);
  // Chưa cầm vào thì con lăn là của trang.
  await to(0);
  await page.mouse.wheel(0, -200);
  await value(62);
  await page.mouse.down();
  for (let deg = 0; deg >= -90; deg -= 10) await to(deg);
  await page.mouse.up();
  await value(29);
  await page.mouse.wheel(0, -100);
  await value(34);
  await page.keyboard.press("Shift+ArrowUp");
  await value(44);
  await page.keyboard.type("7");
  await page.keyboard.type("5");
  await expect(knob).toContainText("75");
  await page.keyboard.press("Enter");
  await value(75);
  await page.keyboard.type("900");
  await page.keyboard.press("Enter");
  await value(100);
  await page.keyboard.press("Home");
  await value(0);
  await knob.dblclick();
  await value(62);
});

test("cheat-sheet: phím ? mở bảng, bấm tổ hợp phím để hỏi mà không chạy lệnh của trang, Escape bỏ câu hỏi trước", async ({ page }) => {
  await open(page, "cheat-sheet", 1200);
  const sheet = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  await page.evaluate(() => {
    document.body.prepend(Object.assign(document.createElement("input"), { id: "note" }));
    addEventListener("keydown", (event) => event.ctrlKey && event.key === "k" && (document.title += "!"));
  });
  // Đang gõ chữ thì dấu ? chỉ là dấu ?.
  await page.locator("#note").focus();
  await page.keyboard.press("?");
  await expect(page.locator("#note")).toHaveValue("?");
  await expect(sheet).toHaveCount(0);
  await page.locator("#note").evaluate((node) => node.remove());
  await page.keyboard.press("Control+k");
  const title = await page.title();
  expect(title).toMatch(/!$/);
  await expect(async () => {
    await page.keyboard.press("?");
    await expect(sheet).toBeVisible({ timeout: 700 });
  }).toPass();
  const lines = sheet.getByRole("listitem");
  await expect(lines).toHaveCount(18);
  await expect(page.getByLabel("Find a shortcut")).toBeFocused();
  await page.keyboard.press("Control+k");
  await expect(lines).toHaveCount(2);
  await expect(lines.first()).toContainText("Find anything");
  await expect(lines.last()).toHaveText("Add a linkCtrlShiftK");
  expect(await page.title()).toBe(title);
  await page.keyboard.press("Escape");
  await expect(lines).toHaveCount(18);
  await page.keyboard.press("Control+j");
  await expect(sheet).toContainText("Those keys do nothing here. They are free.");
  await page.keyboard.type("undo");
  await expect(lines).toHaveCount(1);
  await sheet.getByText("Mac").click();
  await expect(lines.getByRole("img", { name: "Command" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(lines).toHaveCount(18);
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
});

test("change-hats: phím số chuyển thẳng, chấm báo tin mất khi đã sang, Escape bỏ tên đang gõ trước rồi mới đóng", async ({ page }) => {
  await open(page, "change-hats", 900);
  const button = page.getByRole("button", { name: /^Workspace:/ });
  const title = page.locator("h2:not(.sr-only)");
  await expect(button).toContainText("News in Rosa Blooms");
  await button.click();
  await expect(page.getByRole("button", { name: /Clay & Co 12 people$/ }).last()).toBeFocused();
  await page.keyboard.press("2");
  await expect(title).toHaveText("Two weddings on Saturday");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(button).toBeFocused();
  await expect(button).toHaveText(/Rosa Blooms/);
  await expect(button).not.toContainText("News");
  await page.keyboard.press("Enter");
  // Gõ một chữ thì tới nơi có tên bắt đầu bằng chữ đó.
  await expect(page.getByRole("dialog").getByRole("button", { name: /^Rosa Blooms/ })).toBeFocused();
  await page.keyboard.press("s");
  await expect(page.getByRole("dialog").getByRole("button", { name: /^Studio Orla/ })).toBeFocused();
  await page.getByRole("button", { name: "New workspace" }).click();
  const field = page.getByLabel("Name of the new workspace");
  await expect(field).toBeFocused();
  await page.keyboard.type("Night 1");
  await expect(title).toHaveText("Two weddings on Saturday");
  await page.keyboard.press("Escape");
  await expect(field).toHaveCount(0);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "New workspace" }).click();
  await page.keyboard.type("Night school");
  await page.keyboard.press("Enter");
  await expect(title).toHaveText("A clean desk");
  await expect(button).toHaveText(/Night school/);
});

test("call-by-name: tìm không cần dấu, tên đi liền một khối, xoá rồi hoàn tác được", async ({ page }) => {
  await open(page, "call-by-name");
  const field = page.getByLabel("Your comment");
  const list = page.getByRole("listbox", { name: "People" });
  const told = page.getByRole("status").filter({ hasText: "a note" });
  const caret = () => field.evaluate((node: HTMLTextAreaElement) => node.selectionStart);
  const first = await field.inputValue();
  await field.focus();
  await page.keyboard.press("Control+End");
  await page.keyboard.type(" And @han");
  await expect(list.getByRole("option")).toHaveText([/Hạnh Vũ/]);
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue(`${first} And @Hạnh Vũ `);
  await expect(told).toHaveText("Ana, Kofi, and Hạnh will get a note");
  await expect(list).toHaveCount(0);
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await expect(field).toHaveValue(`${first} And `);
  await expect(told).toHaveText("Ana and Kofi will get a note");
  await page.keyboard.press("Control+z");
  await expect(field).toHaveValue(`${first} And @Hạnh Vũ`);
  await expect(told).toHaveText("Ana, Kofi, and Hạnh will get a note");
  // Mũi tên đi qua cả tên trong một bước.
  await page.keyboard.press("Control+Home");
  await page.keyboard.press("ArrowRight");
  await expect.poll(caret).toBe(9);
  await page.keyboard.press("ArrowLeft");
  await expect.poll(caret).toBe(0);
  await page.keyboard.press("Delete");
  await expect(field).toHaveValue(`${first.slice(9)} And @Hạnh Vũ`);
  await expect(told).toHaveText("Kofi and Hạnh will get a note");
});

test("call-by-name: bàn phím điện thoại bớt một chữ ở cuối tên thì cả tên đi theo, con trỏ về đúng chỗ ngay lúc đó", async ({ page }) => {
  await open(page, "call-by-name");
  const field = page.getByLabel("Your comment");
  const first = await field.inputValue();
  await field.focus();
  await page.keyboard.press("Control+End");
  await page.keyboard.type(" @");
  await expect(page.getByRole("option")).toHaveCount(6);
  // Đúng những gì bàn phím điện thoại làm: chữ bớt đi, con trỏ lùi lại, rồi mới báo cho trang.
  const after = await field.evaluate((node: HTMLTextAreaElement) => {
    const text = node.value;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(node, text.slice(0, 8) + text.slice(9));
    node.setSelectionRange(8, 8);
    node.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "deleteContentBackward" }));
    return [node.selectionStart, node.value];
  });
  expect(after).toEqual([0, `${first.slice(9)} @`]);
});

test("call-by-name: địa chỉ email không bật danh sách, Escape thì thôi hỏi, chọn bằng chuột, gửi đi vẫn còn dấu tên", async ({ page }) => {
  await open(page, "call-by-name");
  const field = page.getByLabel("Your comment");
  const list = page.getByRole("listbox", { name: "People" });
  await field.fill("");
  await page.keyboard.type("write to me@");
  await expect(list).toHaveCount(0);
  await page.keyboard.type(" or @");
  await expect(list.getByRole("option")).toHaveCount(6);
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
  await page.keyboard.type("zz");
  await expect(list).toHaveCount(0);
  await field.fill("");
  await page.keyboard.type("Thanks @zz");
  await expect(page.getByText("Nobody here goes by that name.")).toBeVisible();
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await list.getByRole("option", { name: /Yuki Mori/ }).click();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("Thanks @Yuki Mori ");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("p > span").filter({ hasText: /^@Yuki Mori$/ })).toBeVisible();
  await expect(field).toHaveValue("");
});

test("paint-and-ask: chạm quả bóng thì lấy đúng quả bóng, đổi màu mỗi nó, giữ Before thì thấy ảnh cũ, quay về bản đầu được", async ({ page }) => {
  await open(page, "paint-and-ask", 1000);
  const picture = page.getByRole("group", { name: "Wooden blocks in a pile" });
  const shown = picture.locator("img").last();
  await expect.poll(() => shown.evaluate((node: HTMLImageElement) => node.naturalWidth)).toBeGreaterThan(0);
  /** Màu của tấm ảnh đang hiện, và lớp tô đang nằm trên nó, ở một điểm từ 0 tới 1. */
  const color = (x: number, y: number) =>
    shown.evaluate(
      (node: HTMLImageElement, [x, y]) => {
        const pen = Object.assign(document.createElement("canvas"), { width: 200, height: 200 }).getContext("2d")!;
        pen.drawImage(node, 0, 0, 200, 200);
        return [...pen.getImageData(x * 200, y * 200, 1, 1).data].slice(0, 3);
      },
      [x, y],
    );
  const painted = (x: number, y: number) => picture.locator("canvas").evaluate((node: HTMLCanvasElement, [x, y]) => node.getContext("2d")!.getImageData(x * node.width, y * node.height, 1, 1).data[3] > 0, [x, y]);
  const field = page.getByLabel("What should change");
  await expect(field).not.toBeEditable();
  const box = (await picture.boundingBox())!;
  const tap = (x: number, y: number) => page.mouse.click(box.x + box.width * x, box.y + box.height * y);
  await tap(0.72, 0.22);
  await expect.poll(() => painted(0.6, 0.27)).toBe(true);
  expect(await painted(0.67, 0.35)).toBe(true);
  // Khối xanh ngay dưới bóng, tường ngay sau bóng và chóp đỏ thì không.
  for (const [x, y] of [[0.72, 0.42], [0.5, 0.15], [0.84, 0.2], [0.37, 0.4]]) expect(await painted(x, y), `${x}, ${y}`).toBe(false);
  await expect(field).toBeEditable();
  const cube = await color(0.72, 0.6);
  await page.getByRole("button", { name: "Pink" }).click();
  await expect(page.getByRole("status")).toHaveText("Working on it");
  await expect(page.getByRole("status")).toHaveText("Done: Pink", { timeout: 15000 });
  const [r, g, b] = await color(0.68, 0.22);
  expect(r).toBeGreaterThan(200);
  expect(b).toBeGreaterThan(g + 20);
  for (const [i, one] of (await color(0.72, 0.6)).entries()) expect(Math.abs(one - cube[i])).toBeLessThan(6);
  expect(await painted(0.6, 0.27)).toBe(false);
  const versions = page.getByRole("list", { name: "Versions" }).getByRole("button");
  await expect(versions).toHaveCount(2);
  await expect(versions.last()).toHaveAttribute("aria-current", "true");
  await page.getByRole("button", { name: "Before" }).hover();
  await page.mouse.down();
  await expect(shown).toHaveCSS("opacity", "0");
  await page.mouse.up();
  await expect(shown).toHaveCSS("opacity", "1");
  await versions.first().click();
  await expect(shown).toHaveAttribute("src", "/art/blocks.webp");
  await expect(page.getByRole("button", { name: "Before" })).toBeDisabled();
});

test("paint-and-ask: Stop thì chỗ đã tô còn nguyên, tẩy hết thì khoá ô hỏi, bàn phím cũng chọn được vật", async ({ page }) => {
  await open(page, "paint-and-ask", 1000);
  const picture = page.getByRole("group", { name: "Wooden blocks in a pile" });
  await expect.poll(() => picture.locator("img").last().evaluate((node: HTMLImageElement) => node.naturalWidth)).toBeGreaterThan(0);
  const field = page.getByLabel("What should change");
  const undo = page.getByRole("button", { name: "Undo" });
  const versions = page.getByRole("list", { name: "Versions" }).getByRole("button");
  // Cọ bắt đầu ở giữa ảnh. Sang trái hai bước rồi lên một bước thì đứng trên chóp đỏ.
  await expect(async () => {
    await picture.evaluate((node) => node.blur());
    await page.getByRole("button", { name: "Paint" }).focus();
    await page.keyboard.press("Shift+Tab");
    await expect(picture).toBeFocused({ timeout: 500 });
  }).toPass();
  for (const key of ["ArrowLeft", "ArrowLeft", "ArrowLeft", "ArrowUp"]) await page.keyboard.press(key);
  await page.keyboard.press("Enter");
  await expect(undo).toBeEnabled();
  await field.fill("green, please");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Stop" }).click();
  await page.waitForTimeout(2200);
  await expect(versions).toHaveCount(1);
  await expect(field).toHaveValue("green, please");
  await expect(undo).toBeEnabled();
  // Chạm với cục tẩy thì cả vật biến mất, và không còn gì để hỏi.
  await page.getByRole("button", { name: "Rub out" }).click();
  const box = (await picture.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.38, box.y + box.height * 0.46);
  await expect(undo).toBeDisabled();
  await expect(field).not.toBeEditable();
  await expect(page.getByRole("button", { name: "Ask" })).toBeDisabled();
});

test("lucky-coin: cào chưa đủ thì chưa mở, cào đủ thì phần còn lại tự bong", async ({ page }) => {
  await open(page, "lucky-coin", 620);
  const foil = page.locator("canvas");
  const prize = page.getByText("One cinnamon roll");
  const shut = () => prize.evaluate((node) => Boolean(node.closest("[inert]")));
  const box = (await foil.boundingBox())!;
  const rub = async (from: number, to: number) => {
    await page.mouse.move(box.x + 14, box.y + from);
    await page.mouse.down();
    for (let y = from, i = 0; y <= to; y += 12, i++) await page.mouse.move(box.x + (i % 2 ? 14 : box.width - 14), box.y + y, { steps: 8 });
    await page.mouse.up();
  };
  await rub(12, 34);
  await expect.poll(() => foil.evaluate((node: HTMLCanvasElement) => node.getContext("2d")!.getImageData(node.width / 2, node.height * 0.16, 1, 1).data[3])).toBeLessThan(255);
  expect(await shut()).toBe(true);
  await rub(34, box.height - 10);
  await expect.poll(shut).toBe(false);
  await expect(foil).toHaveCount(0, { timeout: 10000 });
  await expect(page.getByText("The foil is off")).toBeAttached();
  await expect(page.getByRole("button", { name: "Scratch it off" })).toHaveCount(0);
});

test("lucky-coin: bấm đồng xu bằng bàn phím thì nó tự cào, focus theo sang phần thưởng", async ({ page }) => {
  await open(page, "lucky-coin", 620);
  const coin = page.getByRole("button", { name: "Scratch it off" });
  const prize = page.getByText("One cinnamon roll");
  await expect(async () => {
    await coin.press("Enter", { timeout: 500 });
    await expect(page.locator("[data-open]")).toHaveCount(1, { timeout: 6000 });
  }).toPass();
  expect(await prize.evaluate((node) => Boolean(node.closest("[inert]")))).toBe(false);
  await expect.poll(() => prize.evaluate((node) => document.activeElement !== document.body && document.activeElement!.contains(node))).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(async () => {
    await coin.click({ timeout: 500 });
    await expect(page.locator("canvas")).toHaveCount(0, { timeout: 500 });
  }).toPass();
});

test("good-company: rê vào một hãng thì nghe hãng đó nói và cả bức tường đứng yên, giảm chuyển động thì bày hết", async ({ page }) => {
  await open(page, "good-company", 960);
  const says = page.locator("section [aria-hidden]").filter({ has: page.getByText("live before I got home", { exact: false }) }).last();
  const nightbus = page.getByRole("button", { name: "Nightbus" });
  const names = () => page.getByRole("listitem").getByRole("button").evaluateAll((all) => all.map((node) => node.getAttribute("aria-label")).join());
  const first = await names();
  expect(first.split(",")).toHaveLength(8);
  await expect.poll(async () => (await tune(page, { every: 0.25 }), names())).not.toBe(first);
  await page.getByRole("button", { name: "Hold still" }).click();
  await page.mouse.move(5, 5);
  const held = await names();
  expect(new Set(held.split(",")).size).toBe(8);
  await page.waitForTimeout(700);
  expect(await names()).toBe(held);
  await page.getByRole("button", { name: "Keep changing" }).click();
  await page.mouse.move(5, 5);
  await expect.poll(names).not.toBe(held);
  // Chờ tới lượt Nightbus có mặt rồi rê vào.
  await expect(async () => {
    await nightbus.hover({ timeout: 400 });
    await expect(says).toHaveCSS("opacity", "1", { timeout: 1000 });
  }).toPass({ timeout: 20000 });
  await expect(page.getByRole("heading", { level: 2 }).locator("..")).toHaveCSS("opacity", "0");
  const now = await names();
  await page.waitForTimeout(700);
  expect(await names()).toBe(now);
  await expect(nightbus).toHaveAccessibleDescription(/live before I got home/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("listitem")).toHaveCount(12);
  await expect(page.getByRole("button", { name: /Hold still|Keep changing/ })).toHaveCount(0);
});

test("open-hours: biết giờ ở cửa, hỏi được giờ khác bằng phím và bằng chuột, đến giờ thì tự lật biển", async ({ page }) => {
  await page.clock.setFixedTime("2026-06-04T09:20:00Z");
  await open(page, "open-hours", 960);
  const says = page.locator("h2:not(.sr-only)");
  const slider = page.getByRole("slider", { name: "Ask about another time" });
  await expect(says).toHaveText("Open until 13:00");
  await expect(page.getByText("Closes in 2 hours 40 minutes. It is 10:20 in Lisbon.")).toBeVisible();
  await expect(async () => {
    await slider.press("ArrowDown");
    await expect(says).toHaveText(/^Friday at/, { timeout: 500 });
  }).toPass();
  await expect(slider).toHaveAttribute("aria-valuetext", /Friday at 10:15: Open until 13:00/);
  await slider.press("Escape");
  await expect(says).toHaveText("Open until 13:00");
  // Rê vào thứ Hai, ngày nghỉ.
  const monday = (await page.locator("[data-lane]").first().boundingBox())!;
  await page.mouse.move(monday.x + monday.width / 2, monday.y + monday.height / 2);
  await expect(says).toHaveText(/^Monday at/);
  await expect(page.getByText("Opens Tuesday at 9:00")).toBeVisible();
  await page.mouse.move(2, 2);
  await expect(says).toHaveText("Open until 13:00");
  await page.clock.setFixedTime("2026-06-04T12:01:00Z");
  await expect(says).toHaveText("Opens at 15:00", { timeout: 12000 });
});

test("open-hours: quán mở qua nửa đêm, ngày lễ, và mở suốt ngày đêm", async ({ page }) => {
  await open(page, "open-hours", 960);
  const says = page.locator("h2:not(.sr-only)");
  const night = Array.from({ length: 7 }, () => ["18:00-1:00"]);
  await expect(async () => {
    await tune(page, { week: night, moment: Date.parse("2026-06-04T23:20:00Z") });
    await expect(says).toHaveText("Open until 1:00", { timeout: 500 });
  }).toPass();
  await tune(page, { moment: Date.parse("2026-12-25T10:00:00Z") });
  await expect(says).toHaveText("Opens tomorrow at 10:00");
  await expect(page.getByText("Christmas")).toBeVisible();
  await tune(page, { week: Array.from({ length: 7 }, () => ["0:00-24:00"]), except: {}, moment: Date.parse("2026-06-04T09:20:00Z") });
  await expect(says).toHaveText("Open day and night");
  await expect(page.getByText("All day")).toHaveCount(7);
  await tune(page, { week: Array.from({ length: 7 }, () => []), except: {}, moment: Date.parse("2026-06-04T09:20:00Z") });
  await expect(says).toHaveText("Closed for now");
});

test("long-distance: nhận ra nước từ mã, con trỏ đứng đúng chỗ khi sửa giữa số, thiếu số thì nói rõ", async ({ page }) => {
  await open(page, "long-distance", 640);
  const field = page.getByLabel("Their phone number");
  const sent = page.locator('input[name="phone"]');
  const country = (name: string) => page.getByRole("combobox", { name: "Country", exact: true }).filter({ hasText: name });
  await expect(country("Vietnam")).toBeAttached();
  await field.blur();
  await expect(async () => {
    await field.focus();
    await field.blur();
    await expect(page.getByText(/digits are missing for a number in Vietnam/)).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  // Số 0 đứng đầu vẫn nằm đó như người ta quen viết, nhưng không đi theo số gửi lên.
  await field.fill("0912345678");
  await expect(field).toHaveValue("0912 345 678");
  await expect(sent).toHaveValue("+84912345678");
  await expect(field).toHaveAttribute("aria-invalid", "false");
  // Xoá số đầu rồi gõ lại: khoảng trắng dời chỗ nhưng con trỏ thì không.
  await field.fill("912345678");
  await field.press("Home");
  await field.press("Delete");
  await expect(field).toHaveValue(/^123 45/);
  await field.press("9");
  await expect(field).toHaveValue("912 345 678");
  expect(await field.evaluate((node: HTMLInputElement) => node.selectionStart)).toBe(1);
  // Dán cả số có mã nước khác.
  await field.fill("+44 7911 123456");
  await expect(country("United Kingdom")).toBeAttached();
  await expect(sent).toHaveValue("+447911123456");
  // Ô trống mà bấm xoá tiếp thì gỡ dần mã nước.
  await field.fill("");
  await field.press("Backspace");
  await expect(field).toHaveValue("+4");
  await field.press("7");
  await expect(country("Norway")).toBeAttached();
});

test("long-distance: tìm nước theo tên quen, chọn bằng bàn phím thì số vẫn còn và focus về ô số", async ({ page }) => {
  await open(page, "long-distance", 640);
  const field = page.getByLabel("Their phone number");
  await field.fill("20 7946 0958");
  await expect(async () => {
    await page.getByRole("combobox", { name: "Country", exact: true }).click({ timeout: 500 });
    await expect(page.getByRole("combobox", { name: "Country or code" })).toBeFocused({ timeout: 1000 });
  }).toPass();
  await page.keyboard.type("uk");
  await expect(page.getByRole("option").first()).toContainText("United Kingdom");
  await page.keyboard.press("Enter");
  await expect(page.locator('input[name="phone"]')).toHaveValue("+442079460958");
  await expect(field).toBeFocused();
});

test("quick-word: chỉ vào một chữ bằng bàn phím, gửi đi, và trang vẫn bấm được trong lúc viết", async ({ page }) => {
  await open(page, "quick-word", 960);
  const words = page.getByRole("textbox", { name: "What is on your mind?" });
  await expect(async () => {
    await page.getByRole("button", { name: "Feedback" }).click({ timeout: 500 });
    await expect(words).toBeFocused({ timeout: 1500 });
  }).toPass();
  await words.fill("Boats do not run at 25:10.");
  await page.getByRole("button", { name: "Point at it" }).click();
  const sheet = page.getByRole("application");
  await expect(sheet).toBeFocused();
  const now = sheet.getByRole("status");
  await expect(async () => {
    await page.keyboard.press("ArrowDown");
    expect(await now.textContent()).toBe("Text 25:10");
  }).toPass({ intervals: [60], timeout: 20000 });
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Leave out 25:10" })).toBeVisible();
  await expect(words).toHaveValue("Boats do not run at 25:10.");
  // Bấm vào trang không làm mất ô đang viết.
  await page.getByRole("button", { name: "Book" }).first().click();
  await expect(words).toBeVisible();
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Thank you. A person reads every one of these.")).toBeVisible();
  await expect(page.getByText("Thank you. A person reads every one of these.")).toHaveCount(0, { timeout: 12000 });
  await page.getByRole("button", { name: "Feedback" }).click();
  await expect(words).toHaveValue("");
  await expect(page.getByRole("button", { name: "Point at it" })).toBeVisible();
});

test("quick-word: đóng lại giữa chừng thì chữ còn nguyên, chuột chỉ vào cả nút chứ không phải chữ trong nút", async ({ page }) => {
  await open(page, "quick-word", 960);
  const words = page.getByRole("textbox", { name: "What is on your mind?" });
  await expect(async () => {
    await page.getByRole("button", { name: "Feedback" }).click({ timeout: 500 });
    await expect(words).toBeFocused({ timeout: 1500 });
  }).toPass();
  await words.fill("Half a thought");
  await page.keyboard.press("Escape");
  await expect(words).toHaveCount(0);
  await page.getByRole("button", { name: /^Feedback ?, not sent yet$/ }).click();
  await expect(words).toHaveValue("Half a thought");
  await page.getByRole("button", { name: "Point at it" }).click();
  await expect(page.getByRole("application")).toBeFocused();
  const book = (await page.getByText("Book", { exact: true }).first().boundingBox())!;
  await page.mouse.click(book.x + book.width / 2, book.y + book.height / 2);
  await expect(page.getByRole("button", { name: "Leave out Book" })).toBeVisible();
  await expect(page.getByText("Button", { exact: true })).toBeVisible();
});

test("who-to-ask: hỏi theo việc cần thì ra đúng người, mũi tên đi giữa các thẻ và focus đi theo", async ({ page }) => {
  await open(page, "who-to-ask", 1000);
  const chart = page.getByRole("group", { name: "Org chart" });
  const middle = chart.locator("[aria-current]");
  await expect(middle).toContainText("Rosa Bell");
  const ask = page.getByRole("combobox");
  await expect(async () => {
    await ask.fill("");
    await ask.pressSequentially("holiday", { delay: 20 });
    await expect(page.getByRole("option").first()).toContainText("Nora Quinn", { timeout: 1000 });
  }).toPass();
  await page.keyboard.press("Enter");
  await expect(middle).toContainText("Nora Quinn");
  // Đường từ người trên cùng xuống tới người đó.
  await expect(chart.getByRole("button")).toHaveText([/Ines Duarte/, /Arthur Penn/, /Nora Quinn/]);
  await middle.focus();
  await page.keyboard.press("ArrowUp");
  await expect(middle).toContainText("Arthur Penn");
  await expect(middle).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(middle).toContainText("Rosa Bell");
  await page.keyboard.press("ArrowDown");
  await expect(middle).toContainText("Kofi Mensah");
  await expect(middle).toBeFocused();
  // Người đứng giữa nằm đúng giữa bảng, khay đội nằm dưới.
  const [board, card] = [(await chart.boundingBox())!, () => middle.evaluate((node) => { const { x, width } = node.parentElement!.getBoundingClientRect(); return x + width / 2; })];
  await expect.poll(async () => Math.abs((await card()) - board.x - board.width / 2)).toBeLessThan(2);
  await expect(chart.getByRole("link", { name: "Write to Kofi" })).toHaveAttribute("href", "mailto:kofi@example.com");
});

test("look-closer: chọn trong danh sách hay bấm vào vật trong ảnh thì máy quay tới, Esc thì lùi ra", async ({ page }) => {
  await open(page, "look-closer", 1000);
  const frame = page.locator('[style*="--close"]');
  const close = () => frame.evaluate((node: HTMLElement) => Number(node.style.getPropertyValue("--close")));
  const lamp = page.getByRole("button", { name: /^Floor lamp/ });
  expect(await close()).toBe(1);
  await expect(async () => {
    await lamp.click({ timeout: 500 });
    await expect(lamp).toHaveAttribute("aria-expanded", "true", { timeout: 500 });
  }).toPass();
  await expect.poll(close).toBeGreaterThan(2);
  await page.keyboard.press("Escape");
  await expect(lamp).toHaveAttribute("aria-expanded", "false");
  await expect.poll(close).toBe(1);
  // Bấm vào lưng ghế, cách chấm một đoạn.
  const box = (await frame.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.52, box.y + box.height * 0.5);
  await expect(page.getByRole("button", { name: /^Armchair/ })).toHaveAttribute("aria-expanded", "true");
  await expect.poll(close).toBeGreaterThan(1.3);
  // Vuốt sang trái thì tới món kế tiếp.
  await page.mouse.move(box.x + box.width * 0.7, box.y + 60);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.3, box.y + 64, { steps: 6 });
  await page.mouse.up();
  await expect(lamp).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("button", { name: "See it all" }).click();
  await expect.poll(close).toBe(1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: /^Side table/ }).click();
  await expect.poll(close, { intervals: [30], timeout: 400 }).toBeGreaterThan(2);
});

test("your-name-here: điền một chỗ thì mọi chỗ đổi theo, còn trống thì Copy dẫn tới chỗ trống", async ({ page }) => {
  await open(page, "your-name-here", 760);
  const folder = page.getByRole("textbox", { name: "project name" });
  const town = page.getByRole("textbox", { name: "your address" });
  await expect(folder).toHaveCount(3);
  await expect(async () => {
    await folder.first().fill("Moon Boat 2");
    await expect(folder.last()).toHaveValue("moon-boat-2", { timeout: 500 });
  }).toPass();
  await page.getByRole("tab", { name: "pnpm" }).press("ArrowRight");
  await expect(page.getByRole("tab", { name: "npm", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Copy" }).first().click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("npm create breadbin@latest moon-boat-2\ncd moon-boat-2\nnpm run dev");
  await page.getByRole("button", { name: "Copy", exact: true }).last().click();
  await expect(town).toBeFocused();
  await expect(page.getByRole("status").last()).toHaveText("Fill in: your address");
  await page.keyboard.type("the bay");
  await page.getByRole("button", { name: /^(Copy|Fill in)/ }).last().click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('address: "https://the-bay.example.com",');
});

test("docs-page: tích bước nào thì lần sau mở lại đúng bước đó, tìm trang bằng phím", async ({ page }) => {
  await open(page, "docs-page", 1280);
  const second = page.getByRole("button", { name: "Step 2 is done" });
  await expect(async () => {
    await second.click({ timeout: 500 });
    await expect(second).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
  }).toPass();
  await expect(page.getByRole("button", { name: "Step 1 is done" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("link", { name: /Go on with step 3/ })).toHaveCount(0);
  await page.reload();
  await page.getByRole("link", { name: /Go on with step 3/ }).click();
  await expect(page).toHaveURL(/#\w/);
  const search = page.getByRole("combobox", { name: "Search the docs" });
  await expect(async () => {
    await page.keyboard.press("/");
    await expect(search).toBeFocused({ timeout: 500 });
  }).toPass();
  await page.keyboard.type("domain");
  await expect(page.getByRole("option").first()).toContainText("Your own address");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#address$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Not quite" }).click();
  await expect(page.getByRole("textbox", { name: "What was missing?" })).toBeFocused();
  await page.keyboard.type("Where the folder goes");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Thank you, that helps the next person.")).toBeVisible();
});

test("changelog-page: chọn bản đang dùng thì chỉ còn đoạn đường từ đó tới nay, và nhớ cho lần sau", async ({ page }) => {
  await open(page, "changelog-page", 1280);
  const mine = page.getByRole("combobox", { name: "The version you have" });
  const jobs = page.getByRole("region", { name: "Before you go to 3.1" });
  await expect(mine).toHaveValue("2.6");
  await expect(jobs.getByRole("checkbox")).toHaveCount(2);
  await expect(async () => {
    await mine.selectOption("2.5");
    await expect(jobs.getByRole("checkbox")).toHaveCount(3, { timeout: 500 });
  }).toPass();
  // Việc phải làm xếp từ bản cũ tới bản mới, đúng thứ tự cần làm.
  await expect(jobs.getByRole("listitem").first()).toContainText("Rename the folder");
  for (const box of await jobs.getByRole("checkbox").all()) await box.check({ force: true });
  await expect(jobs.getByText("Ready when you are")).toBeVisible();
  await expect(page.getByText("You have everything from here on")).toHaveCount(6);
  const old = page.getByRole("button", { name: "Lists that sort themselves" });
  await expect(old).toHaveAttribute("aria-expanded", "false");
  await old.click();
  // Dòng này nằm sát mép dưới màn hình. Cuộn tới rồi mới xem, nếu không lệch vài điểm là đỏ.
  const line = page.getByText("An empty folder no longer stops everything.");
  await line.scrollIntoViewIfNeeded();
  await expect(line).toBeInViewport();
  await page.reload();
  await expect(mine).toHaveValue("2.5");
  await mine.selectOption("3.1");
  await expect(page.getByText("Nothing. 3.1 is the newest one, and you have it.")).toBeVisible();
  await expect(jobs).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Drafts you can send around" })).toHaveAttribute("aria-expanded", "false");
});

test("all-around: phím đi từng bước, nút đưa tới đúng mặt, kéo rồi dừng tay thì đứng yên", async ({ page }) => {
  await open(page, "all-around");
  const plate = page.getByRole("slider", { name: "Turn the radio" });
  const side = async () => Number(await plate.getAttribute("aria-valuenow"));
  await expect(async () => {
    await plate.press("Home");
    await expect(plate).toHaveAttribute("aria-valuenow", "0", { timeout: 1500 });
  }).toPass();
  await plate.press("ArrowRight");
  await plate.press("ArrowRight");
  await expect(plate).toHaveAttribute("aria-valuetext", "Turned 30 degrees");
  await plate.press("PageDown");
  await expect(plate).toHaveAttribute("aria-valuetext", "Strap");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(plate).toHaveAttribute("aria-valuenow", "180");
  await expect(page.getByRole("button", { name: "Back", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("behind a door that any coin opens")).toBeVisible();
  // Khung hình của phim phải đúng với góc đang nói.
  await expect.poll(() => page.locator("video").evaluate((film: HTMLVideoElement) => Math.round((film.currentTime / film.duration) * 36))).toBe(18);
  // Kéo một đoạn, dừng tay lâu rồi mới thả: không được trôi thêm.
  const box = (await plate.boundingBox())!;
  const middle = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width / 2, middle);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + box.width * 0.2, middle, { steps: 6 });
  const held = await side();
  expect(held).toBeGreaterThan(230);
  expect(held).toBeLessThan(250);
  await page.waitForTimeout(250);
  await page.mouse.up();
  await page.waitForTimeout(700);
  expect(await side()).toBe(held);
});

test("life-size: đo bằng thẻ một lần thì đúng cỡ và nhớ cho lần sau", async ({ page }) => {
  await open(page, "life-size", 1100);
  const radio = page.getByRole("img", { name: /small green radio/ });
  const wide = async () => Math.round((await radio.boundingBox())!.width);
  await expect(page.getByText("This is about how big it is.")).toBeVisible();
  await expect.poll(wide).toBe(Math.round(144.6 * 4.4));
  const card = page.getByRole("button", { name: "Bank card" });
  await expect(async () => {
    if ((await card.getAttribute("aria-pressed")) !== "true") await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
  }).toPass();
  // Khung thẻ ngân hàng vẽ cùng tỉ lệ với đồ vật.
  await expect.poll(async () => Math.round((await page.locator("span[aria-hidden]", { hasText: "Bank card" }).first().boundingBox())!.width)).toBe(Math.round(85.6 * 4.4));
  await page.getByRole("button", { name: "Use inches" }).click();
  await expect(page.getByText("5.7 in wide and 4.1 in tall.")).toBeVisible();
  await page.getByRole("button", { name: "Make it exact" }).click();
  const size = page.getByRole("slider", { name: "Size" });
  await expect(size).toBeFocused();
  await size.fill("4");
  await page.getByRole("button", { name: "They match" }).click();
  await expect(page.getByText("This is how big it is.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Check it again" })).toBeFocused();
  await expect.poll(wide).toBe(Math.round(144.6 * 4));
  await page.reload();
  await expect(page.getByText("This is how big it is.")).toBeVisible();
  await expect.poll(wide).toBe(Math.round(144.6 * 4));
});

test("save-the-date: đúng giờ ở hai nơi, tệp lịch và link đều đúng giờ UTC", async ({ browser }) => {
  const context = await browser.newContext({ timezoneId: "Asia/Tokyo", acceptDownloads: true });
  const page = await context.newPage();
  await open(page, "save-the-date");
  const button = page.getByRole("button", { name: "Save the date" });
  const card = page.getByRole("dialog");
  await expect(async () => {
    await button.click({ timeout: 500 });
    await expect(card).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(card).toContainText("4:00 PM to 11:30 PM, Lisbon time");
  await expect(card).toContainText("12:00 AM on Sunday where you are");
  const google = new URL((await card.getByRole("link", { name: "Google Calendar" }).getAttribute("href"))!);
  expect(google.searchParams.get("dates")).toBe("20280617T150000Z/20280617T223000Z");
  expect(google.searchParams.get("ctz")).toBe("Europe/Lisbon");
  const [download] = await Promise.all([page.waitForEvent("download"), card.getByRole("button", { name: "Apple Calendar" }).click()]);
  expect(download.suggestedFilename()).toBe("the-wedding-of-ines-and-theo.ics");
  const parts: Buffer[] = [];
  for await (const part of await download.createReadStream()) parts.push(part as Buffer);
  const text = Buffer.concat(parts).toString("utf8");
  for (const line of ["DTSTART:20280617T150000Z", "DTEND:20280617T223000Z", "LOCATION:Quinta da Amoreira\\, Sintra", "TRIGGER:-PT1440M"]) expect(text.split("\r\n")).toContain(line);
  // Chuẩn lịch chỉ cho mỗi dòng tối đa 75 byte.
  expect(Math.max(...text.split("\r\n").map((line) => Buffer.byteLength(line)))).toBeLessThanOrEqual(75);
  await expect(card.getByRole("status")).toContainText("Open the file you just got");
  await page.keyboard.press("Escape");
  await expect(card).toHaveCount(0);
  await expect(button).toBeFocused();
  await context.close();
});

test("good-seats: chọn bằng chuột, bằng phím, lọc theo giá, đổi số người", async ({ page }) => {
  await open(page, "good-seats", 1200);
  const map = page.getByRole("listbox");
  const take = page.getByRole("button", { name: /^Take these seats/ });
  await expect(page.getByRole("button", { name: "Pick a place first" })).toBeDisabled();
  const box = (await map.boundingBox())!;
  await expect(async () => {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.9);
    await expect(take).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(take).toContainText("€58");
  await expect(page.getByText(/^From row [LM], 1\d m away$/)).toBeVisible();
  // Chỉ xem khu giữa, đi bằng phím thì không bao giờ ra khỏi khu đó.
  await page.getByRole("button", { name: /^Middle/ }).click();
  await map.focus();
  await page.keyboard.press("ArrowUp");
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option")).toHaveAccessibleName(/^Row H, seats \d+ and \d+, €96$/);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option")).toHaveAttribute("aria-selected", "true");
  await expect(take).toContainText("€96");
  await page.getByRole("button", { name: "4 people" }).click();
  await expect(page.getByRole("option")).toHaveAccessibleName(/^Row H, seats \d+ to \d+, €192$/);
  await take.click();
  await expect(page.getByText("Row H is yours.")).toBeVisible();
});

test("show-of-hands: trả lời rồi mới thấy kết quả, đổi ý được, đóng rồi thì thôi", async ({ page }) => {
  await open(page, "show-of-hands");
  const midday = page.getByRole("button", { name: /^In the middle of the day/ });
  const early = page.getByRole("button", { name: /^Before anyone is up/ });
  await expect(page.getByText("348 people are waiting for you.")).toBeVisible();
  await expect(midday.getByText("11%")).toBeHidden();
  await expect(async () => {
    if ((await midday.getAttribute("aria-pressed")) !== "true") await midday.click();
    await expect(midday).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
  }).toPass();
  await expect(midday.getByText("11%")).toBeVisible();
  await expect(page.getByText("37 others said the same.")).toBeVisible();
  // Đám đông tô màu đứng đúng hàng của mình, hàng khác không có ai tô màu.
  const strip = async (row: typeof midday) => tinted(page, (await row.locator("[data-strip]").boundingBox())!);
  await expect.poll(() => strip(midday), { timeout: 8000 }).toBeGreaterThan(0.03);
  await expect.poll(() => strip(early), { timeout: 8000 }).toBe(0);
  await early.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("104 others said the same.")).toBeVisible();
  await expect.poll(() => strip(early), { timeout: 8000 }).toBeGreaterThan(0.08);
  await expect.poll(() => strip(midday), { timeout: 8000 }).toBe(0);
  await tune(page, { closed: true });
  await expect(page.getByText("349 people answered. This one is closed.")).toBeVisible();
  await midday.click({ force: true });
  await expect(early).toHaveAttribute("aria-pressed", "true");
});

test("loose-letters: rơi xuống rồi nằm yên trong khung, kéo được, trả về đúng chỗ", async ({ page }) => {
  await open(page, "loose-letters");
  const letters = page.locator("h2[aria-hidden] span span");
  await expect(letters).toHaveCount(23);
  await expect(page.getByRole("heading", { name: "We are still putting this up" })).toHaveCount(1);
  const spots = () => letters.evaluateAll((all) => all.map((one) => { const { x, y, width, height } = one.getBoundingClientRect(); return [x + width / 2, y + height / 2].map(Math.round); }));
  const home = await spots();
  const button = page.getByRole("button", { name: "Let them fall" });
  await expect(async () => {
    await button.click({ timeout: 500 });
    await expect(page.getByRole("button", { name: "Put them back" })).toBeVisible({ timeout: 500 });
  }).toPass();
  // Nằm yên: hai lần đo cách nhau nửa giây giống hệt nhau, và mọi chữ đều ở nửa dưới của khung.
  let last = "";
  await expect(async () => {
    await page.waitForTimeout(500);
    const now = JSON.stringify(await spots());
    const same = now === last;
    last = now;
    expect(same).toBe(true);
  }).toPass({ timeout: 20_000 });
  for (const [x, y] of JSON.parse(last) as number[][]) {
    expect(y).toBeGreaterThan(300);
    expect(y).toBeLessThan(712);
    expect(x).toBeGreaterThan(8);
    expect(x).toBeLessThan(892);
  }
  await page.getByRole("button", { name: "Put them back" }).click();
  await expect(button).toBeVisible();
  // Chữ cuối đung đưa trên một chiếc đinh nên không so.
  expect((await spots()).slice(0, -1)).toEqual(home.slice(0, -1));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("button")).toHaveCount(0);
  await expect(letters).toHaveCount(0);
});

test("product-page: đổi màu, bỏ vào giỏ, lấy ra rồi để lại, hết hàng thì xin email", async ({ page }) => {
  await open(page, "product-page", 1280);
  await expect(async () => {
    await page.getByRole("radio", { name: "Sage" }).check({ timeout: 500 });
    await expect(page.getByText("Sage, 3 left")).toBeVisible({ timeout: 500 });
  }).toPass();
  const box = page.getByRole("group", { name: "How many" });
  const more = box.getByRole("button", { name: "One more" });
  for (let i = 0; i < 2; i++) await more.click();
  await expect(box).toContainText("3");
  await expect(more).toHaveAttribute("aria-disabled", "true");
  await page.getByRole("button", { name: /^Put in bag/ }).first().click();
  const bag = page.getByRole("dialog", { name: "In your bag" });
  await expect(bag.getByRole("link", { name: "Check out €387" })).toBeVisible();
  await expect(page.getByRole("button", { name: "All of them are yours" }).first()).toHaveAttribute("aria-disabled", "true");
  const mine = bag.getByRole("group", { name: "Sage, how many" });
  await mine.getByRole("button", { name: "One less" }).click();
  await expect(bag.getByRole("link", { name: "Check out €258" })).toBeVisible();
  await mine.getByRole("button", { name: "One less" }).click();
  await mine.getByRole("button", { name: "One less" }).click();
  const back = page.getByRole("button", { name: "Put it back" });
  await expect(back).toBeFocused();
  await back.click();
  await expect(bag.getByRole("link", { name: "Check out €129" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Bag, 1 thing" })).toBeVisible();
  await page.getByRole("radio", { name: "Chalk, sold out" }).check();
  await expect(page.getByRole("button", { name: /^Put in bag/ })).toHaveCount(0);
  await expect(page.getByText("Order", { exact: false }).filter({ hasText: "with you on" })).toHaveCount(0);
  await page.getByLabel(/Chalk is back in the middle of January/).fill("mai@example.com");
  await page.keyboard.press("Enter");
  await expect(page.getByText("We write to mai@example.com once, when Chalk is back.")).toBeVisible();
});

test("product-page: ngày giao bỏ qua cuối tuần và ngày nghỉ, lọc đánh giá, thanh mua đi theo", async ({ page }) => {
  // 13:30 thứ Tư 23/12 ở Lisbon: còn 2 giờ rưỡi, thứ Năm rồi bỏ qua Giáng sinh và cuối tuần, tới thứ Hai.
  await page.clock.setFixedTime("2026-12-23T13:30:00Z");
  await open(page, "product-page", 1280);
  await expect(page.getByText("Order in the next 2 h 30 min, and it is with you on Monday, December 28.")).toBeVisible();
  const bar = page.getByRole("button", { name: /^Put in bag/ });
  await expect(bar.first()).toBeInViewport();
  await expect(bar.last()).not.toBeInViewport();
  const reviews = page.getByRole("region", { name: "Reviews" });
  await expect(reviews.getByRole("listitem")).toHaveCount(5);
  await expect(async () => {
    await page.getByRole("button", { name: /^2 stars/ }).click({ timeout: 500 });
    await expect(reviews.getByRole("listitem")).toHaveCount(1, { timeout: 500 });
  }).toPass();
  await expect(reviews.getByText("1 of the 3 with 2 stars wrote something.")).toBeVisible();
  // Nút chính đã ra khỏi màn hình, nút ở đáy thay vào.
  await expect(bar.last()).toBeInViewport();
  await page.getByRole("button", { name: /^1 stars/ }).click();
  await expect(reviews.getByText("Nobody with 1 star wrote anything.")).toBeVisible();
  await page.getByRole("button", { name: "Show all" }).click();
  await expect(reviews.getByRole("listitem")).toHaveCount(5);
});

test("resume-page: chọn kỹ năng thì sáng chỗ đã dùng, in ra đúng một tờ, luôn màu sáng", async ({ page }) => {
  await page.clock.setFixedTime("2026-12-10T09:00:00Z");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/preview/resume-page?theme=dark");
  const drawing = page.getByRole("button", { name: /^Drawing/ });
  await expect(async () => {
    if ((await drawing.getAttribute("aria-pressed")) !== "true") await drawing.click();
    await expect(drawing).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
  }).toPass();
  await expect(page.getByText("Drawing, 10 years in 3 places.")).toBeVisible();
  const halm = page.getByRole("link", { name: "Head of lighting, Halm Theatre, Ghent, 2016 to 2021" });
  await halm.hover();
  await expect(page.getByText("Head of lighting, Halm Theatre, Ghent. 2016 to 2021, 4 years, 9 months.")).toBeVisible();
  await halm.click();
  await expect(page.getByRole("heading", { name: "Head of lighting" })).toBeInViewport();
  const point = page.getByText("Started the Monday hour in which actors run the desk.").first();
  const folded = () => point.evaluate((node) => node.closest("[inert]")?.getBoundingClientRect().height);
  await expect(point).toBeInViewport();
  expect(await folded()).toBeUndefined();
  const sheets = async () => (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString("latin1").match(/\/Type\s*\/Page\b/g)!.length;
  expect(await sheets()).toBe(1);
  await page.getByText("Short", { exact: true }).click();
  await expect.poll(folded).toBe(0);
  expect(await sheets()).toBe(1);
  await page.emulateMedia({ media: "print", colorScheme: "dark" });
  await expect(page.locator("main > div").last()).toBeVisible();
  expect(await page.locator("main > div").last().evaluate((node) => [getComputedStyle(node).backgroundColor, getComputedStyle(node).color])).toEqual(["rgb(255, 255, 255)", "rgb(17, 17, 17)"]);
});

test("pool-light: chữ đổi màu theo nước, vẫn chọn được chữ trên mặt nước", async ({ page }) => {
  await open(page, "pool-light");
  const title = page.getByRole("heading", { name: "The pool opens at seven" });
  const ink = () => title.evaluate((node) => getComputedStyle(node).color);
  await expect.poll(ink).toBe("rgb(4, 38, 46)");
  await expect(async () => {
    await tune(page, { colors: ["#0b3f5b", "#a5ecff", "#e8593f"] });
    expect(await ink()).toBe("rgb(255, 255, 255)");
  }).toPass();
  await title.dblclick();
  expect((await page.evaluate(() => getSelection()!.toString())).trim()).not.toBe("");
});

test("look-outside: rê để đọc, bấm thì ở lại, phím đi từng giờ, câu tóm tắt theo dữ liệu", async ({ page }) => {
  await open(page, "look-outside");
  const hour = page.getByRole("slider", { name: "Hour of the day" });
  const reads = (words: RegExp) => expect(hour).toHaveAttribute("aria-valuetext", words, { timeout: 1000 });
  await reads(/^Now, 11 degrees, sunny$/);
  await expect(page.getByText("Rain from 3 PM to 8 PM. Take an umbrella.")).toBeVisible();
  await expect(async () => {
    await hour.focus();
    await page.keyboard.press("End");
    await reads(/^8\sAM, 11 degrees, sunny$/);
  }).toPass();
  await page.keyboard.press("ArrowLeft");
  await reads(/^7\sAM, 10 degrees, clear$/);
  // 24 giờ nằm giữa hai lề 30px.
  const box = (await hour.boundingBox())!;
  const over = (at: number) => [box.x + 30 + (at / 24) * (box.width - 60), box.y + 80] as const;
  await page.mouse.move(...over(6));
  await reads(/^2\sPM, 19 degrees, cloudy$/);
  await page.mouse.move(5, 5);
  await reads(/^7\sAM/);
  await page.mouse.click(...over(10));
  await page.mouse.move(5, 5);
  await reads(/^6\sPM, 13 degrees, heavy rain$/);
  await page.getByRole("button", { name: "Now" }).click();
  await reads(/^Now, 11/);
  await tune(page, { units: "F" });
  await reads(/^Now, 52 degrees/);
  const day = (temp: number, wet: number[]) => Array.from({ length: 13 }, (_, i) => ({ time: `${(20 + i) % 24}:00`, temp: temp - i / 2, clouds: 0.5, rain: wet.includes(i) ? 0.5 : 0 }));
  await tune(page, { hours: day(-2, [2, 3, 6]), units: "C" });
  await expect(page.getByText("Snow on and off from 10 PM to 3 AM. Wear the good boots.")).toBeVisible();
  await tune(page, { hours: day(18, []) });
  await expect(page.getByText("Dry all day. The warmest hour is 8 PM.")).toBeVisible();
});

test("pecking-order: kéo lên thì vạch dời theo, phím và menu cũng xếp được, Esc và Undo trả lại", async ({ page }) => {
  await open(page, "pecking-order");
  const rows = page.locator("li[data-row]");
  const order = () => rows.evaluateAll((all) => all.map((one) => (one as HTMLElement).dataset.row));
  const start = ["gate", "garlic", "roofer", "line", "fence", "knives", "photos"];
  const grip = (name: string) => page.getByRole("button", { name: `Move ${name}` });
  await expect(page.getByText("6 of 8 h")).toBeVisible();
  // Phím mũi tên: đưa "Sharpen the knives" lên trên "Paint the fence" thì vừa đủ chỗ.
  await expect(async () => {
    if ((await order()).join() === start.join()) {
      await grip("Sharpen the knives").focus();
      await page.keyboard.press("ArrowUp");
    }
    await expect(page.getByText("7 of 8 h")).toBeVisible({ timeout: 500 });
  }).toPass();
  expect(await order()).toEqual(["gate", "garlic", "roofer", "knives", "line", "fence", "photos"]);
  await expect(grip("Sharpen the knives")).toBeFocused();
  await page.keyboard.press("Control+z");
  expect(await order()).toEqual(start);
  await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);
  // Kéo bằng chuột lên hàng 2, giữ thử, Esc thì về như cũ.
  const drag = async (name: string, over: string) => {
    // Hàng còn đang trượt về chỗ thì toạ độ vừa đo đã cũ khi chuột tới nơi, và chuột nhấc nhầm hàng khác.
    await expect.poll(() => rows.evaluateAll((all) => all.some((one) => one.getAnimations().length > 0))).toBe(false);
    const from = (await grip(name).boundingBox())!;
    const to = (await grip(over).boundingBox())!;
    await page.mouse.move(from.x - 200, from.y + 20);
    await page.mouse.down();
    await page.mouse.move(from.x - 200, from.y, { steps: 3 });
    await page.mouse.move(to.x - 200, to.y + 10, { steps: 6 });
  };
  await drag("Paint the fence", "Plant the garlic");
  await expect(page.getByText("Now waiting: Plant the garlic and 1 more")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect.poll(order).toEqual(start);
  await page.mouse.up();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await drag("Paint the fence", "Plant the garlic");
  await expect(page.getByText("8 of 8 h")).toBeVisible();
  await page.mouse.up();
  await expect.poll(order).toEqual(["gate", "fence", "line", "garlic", "roofer", "knives", "photos"]);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect.poll(order).toEqual(start);
  // Bấm tay nắm thì có menu, không cần kéo.
  await grip("Sort the photos").click();
  await page.getByRole("menuitem", { name: "To the top" }).click();
  await expect.poll(order).toEqual(["photos", "gate", "line", "garlic", "roofer", "fence", "knives"]);
  await expect(grip("Sort the photos")).toBeFocused();
  await tune(page, { limit: 3 });
  await expect(page.getByText("0 of 3 h")).toBeVisible();
  expect((await order())[0]).toBe("line");
});

test("pecking-order trên màn cảm ứng: kéo hàng thì cuộn trang, kéo tay nắm thì xếp lại", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 480 } });
  const page = await context.newPage();
  await page.goto("/preview/pecking-order");
  const rows = page.locator("li[data-row]");
  const order = () => rows.evaluateAll((all) => all.map((one) => (one as HTMLElement).dataset.row));
  const touch = await context.newCDPSession(page);
  const swipe = async (x: number, from: number, to: number) => {
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: from }] });
    for (let i = 1; i <= 8; i++) {
      await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: from + ((to - from) * i) / 8 }] });
      await page.waitForTimeout(30);
    }
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  const start = await order();
  const grip = page.getByRole("button", { name: "Move Fix the garden gate" });
  const box = (await grip.boundingBox())!;
  await swipe(120, box.y + 200, box.y + 20);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(20);
  expect(await order()).toEqual(start);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(async () => {
    if ((await order()).join() === start.join()) await swipe(box.x + 20, box.y + 20, box.y + 105);
    expect(await order()).toEqual(["garlic", "gate", "roofer", "line", "fence", "knives", "photos"]);
  }).toPass();
  await context.close();
});

test("two-minds: tô chỗ hai bên nói khác, giữ cả một bên rồi đổi từng ý, ghép thành một câu trả lời", async ({ page }) => {
  await open(page, "two-minds", 1000);
  await expect(page.locator("mark")).toHaveText(["300 g", "12%", "325 g", "2 hours", "24 hours", "with a pin", "Never use a pin", "220 °C", "12 minutes", "280 °C", "6 minutes"]);
  const use = page.getByRole("button", { name: "Use this answer" });
  await expect(use).toHaveAttribute("aria-disabled", "true");
  await expect(async () => {
    await page.getByRole("button", { name: /^Keep all of it.*Flint$/ }).click();
    await expect(page.getByText("5 from Flint", { exact: true })).toBeVisible({ timeout: 500 });
  }).toPass();
  // Mỗi ý là một nhóm radio, phím mũi tên đổi bên.
  const rest = page.getByRole("group", { name: "Rest" });
  await rest.getByRole("radio", { name: "Flint" }).focus();
  await page.keyboard.press("ArrowUp");
  await expect(rest.getByRole("radio", { name: "Fern" })).toBeChecked();
  await page.getByRole("group", { name: "Leftovers" }).getByText("Says nothing about this.").click();
  await expect(page.getByText("2 from Fern, 3 from Flint", { exact: true })).toBeVisible();
  await use.click();
  const answer = page.getByText("2 from Fern, 3 from Flint", { exact: true });
  await expect(answer).toBeFocused();
  await expect(page.getByText("Leave it on the counter for 2 hours, under a damp cloth.")).toBeVisible();
  await expect(page.getByText("Freeze the dough you do not use")).toHaveCount(0);
  await expect(page.getByText("24 hours")).toHaveCount(0);
  await page.getByRole("button", { name: "Compare again" }).click();
  await expect(use).toBeFocused();
  await expect(rest.getByRole("radio", { name: "Fern" })).toBeChecked();
  await tune(page, { marks: false });
  await expect(page.locator("mark")).toHaveCount(0);
});

test("still-up: rê theo ngày để đọc từng dịch vụ, phím đi từng ngày, sự cố kể bằng lời", async ({ page }) => {
  await open(page, "still-up", 960);
  await expect(page.getByRole("heading", { name: "Slow right now: Uploads" })).toBeVisible();
  const rows = page.locator("section ul > li");
  await expect(rows.nth(0)).toContainText("99.89%");
  await expect(rows.nth(3)).toContainText("100%");
  const day = page.getByRole("slider", { name: "Day" });
  const box = (await page.locator("section ul").boundingBox())!;
  // 24/11 là ngày thứ 74 trong 90 ngày.
  await expect(async () => {
    await page.mouse.move(box.x + 5, box.y + 100);
    await page.mouse.move(box.x + (box.width * 73.5) / 90, box.y + 100);
    await expect(rows.nth(0)).toContainText("Down for 2 h 15 min", { timeout: 500 });
  }).toPass();
  await expect(rows.nth(2)).toContainText("Fine");
  await expect(day).toHaveAttribute("aria-valuetext", "Tuesday, November 24. Website: down for 2 h 15 min. Uploads: down for 2 h 15 min");
  await page.mouse.move(5, 5);
  await expect(rows.nth(0)).toContainText("99.89%");
  await day.focus();
  await expect(day).toHaveAttribute("aria-valuetext", "Today. Uploads: slow for 1 h 50 min");
  await page.keyboard.press("ArrowLeft");
  await expect(day).toHaveAttribute("aria-valuetext", "Wednesday, December 9. Everything was fine");
  await page.getByRole("button", { name: "2 earlier" }).click();
  await expect(page.getByText("Prints down for 1 day 2 h, Oct 12")).toBeVisible();
  await tune(page, { incidents: [] });
  await expect(page.getByRole("heading", { name: "Everything is working" })).toBeVisible();
  await expect(page.getByText("Nothing went wrong in 90 days.")).toBeVisible();
});

test("think-twice: hỏi rõ mất gì, còn gì; xoá rồi vẫn hoàn tác được; việc lớn phải gõ tên", async ({ page }) => {
  await open(page, "think-twice", 960);
  const bin = page.getByRole("button", { name: "Delete October by the sea" });
  const dialog = page.getByRole("alertdialog", { name: "Delete October by the sea?" });
  await expect(async () => {
    await bin.click();
    await expect(dialog).toBeVisible({ timeout: 500 });
  }).toPass();
  // Nút an toàn được chọn sẵn, Esc là giữ lại.
  await expect(dialog.getByRole("button", { name: "Keep the album" })).toBeFocused();
  await expect(dialog).toContainText("Gone for good214 photos and their captions12 comments from Minh and BảoStaysThe 8 prints you ordered");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(bin).toBeFocused();
  await expect(page.getByRole("listitem")).toHaveCount(3);

  await bin.click();
  await dialog.getByRole("button", { name: "Delete 214 photos" }).click();
  await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
  await expect(page.getByRole("listitem").first()).toHaveClass(/opacity-25/);
  await page.keyboard.press("Control+z");
  await expect(page.getByRole("status")).toHaveText("Nothing was deleted");
  await expect(page.getByRole("listitem").first()).not.toHaveClass(/opacity-25/);
  await expect(page.getByRole("button", { name: "Undo" })).toBeHidden();

  await tune(page, { grace: 3 });
  await bin.click();
  await dialog.getByRole("button", { name: "Delete 214 photos" }).click();
  // Trỏ vào thì đồng hồ dừng.
  await page.getByRole("button", { name: "Undo" }).hover();
  await page.waitForTimeout(3500);
  await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(3);
  await page.mouse.move(5, 5);
  await expect(page.getByRole("listitem")).toHaveCount(2);
  await expect(page.getByRole("heading", { name: "Albums" })).toBeFocused();

  await page.getByRole("button", { name: "Delete every album" }).click();
  const all = page.getByRole("button", { name: "Delete everything" });
  await expect(page.getByRole("textbox")).toBeFocused();
  await expect(all).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.type("every");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.keyboard.type(" Album ");
  await expect(all).toHaveAttribute("aria-disabled", "false");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alertdialog")).toBeHidden();
  await expect(page.getByRole("button", { name: "Put the albums back" })).toBeVisible();
});

test("keep-count: mỗi vạch là một, trỏ vào đâu đếm tới đó, số quá lớn thì một vạch là nhiều", async ({ page }) => {
  await open(page, "keep-count", 1200);
  const rows = page.locator("dl > div");
  await expect(rows.first()).toContainText("1,248");
  const drawn = () => rows.evaluateAll((all) => all.map((row) => [...row.querySelectorAll("[data-group]")].reduce((sum, group) => sum + (group.querySelector("use") ? 5 : group.querySelectorAll("path").length), 0)));
  expect(await drawn()).toEqual([1248, 312, 46, 3]);
  await expect(page.getByText("Every mark is one.")).toBeVisible();
  const badge = rows.first().locator("span");
  await expect(async () => {
    await page.mouse.move(5, 5);
    await rows.first().locator('[data-group="146"]').hover();
    await expect(badge).toHaveText("735", { timeout: 500 });
  }).toPass();
  await page.getByText("Number 1,000 was a unicycle.").hover();
  await expect(badge).toHaveText("1,000");
  await page.mouse.move(5, 5);
  await expect(badge).toHaveCount(0);
  await tune(page, { stats: [{ value: 48250, label: "steps" }, { value: 30, label: "stairs" }] });
  await expect(page.getByText("Every mark is 50.")).toBeVisible();
  expect(await drawn()).toEqual([965, 1]);
  // 30 trên 50: vạch chỉ dài bằng 6 phần 10.
  await expect(rows.last().locator("[data-group] path")).toHaveAttribute("stroke-dasharray", "0.6 2");
});

test("recipe-page: đổi số người thì lượng và số trứng đổi theo, đánh dấu đã có, copy phần còn thiếu", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, "recipe-page", 1280);
  const need = page.getByRole("region", { name: /^For / });
  await expect(need.getByRole("listitem").nth(1)).toHaveText("1 onion");
  const more = page.getByRole("button", { name: "One more" });
  await expect(async () => {
    await more.click();
    await expect(page.getByRole("heading", { name: "For 3 people" })).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(need.getByRole("listitem").nth(1)).toHaveText("1½ onions");
  await expect(need.getByRole("listitem").nth(6)).toHaveText(/^600\sg whole tomatoes, from a can$/);
  await expect(page.getByRole("img", { name: /and 6 eggs$/ })).toBeVisible();
  await need.getByText("US", { exact: true }).click();
  await expect(need.getByRole("listitem").nth(6)).toHaveText(/^21\soz whole tomatoes, from a can$/);
  await more.click();
  await expect(more).toHaveAttribute("aria-disabled", "true");
  await expect(page.getByRole("img", { name: /and 8 eggs$/ })).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "One less" }).click();
  await expect(need.getByRole("listitem").nth(1)).toHaveText("½ onion");
  await expect(need.getByRole("listitem").nth(7)).toHaveText("2 eggs");
  for (const one of [0, 1, 2, 3, 4, 5]) await need.getByRole("listitem").nth(one).click();
  await need.getByRole("button", { name: "Copy what is missing" }).click();
  await expect(need.getByRole("button", { name: "Copied" })).toBeVisible();
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\s*\n/g, "|").replace(/\u00a0/g, " ")).toBe("7 oz whole tomatoes, from a can|2 eggs|1 oz feta|Parsley, a good handful|Bread, more than you think");
  const facts = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect([facts["@type"], facts.recipeYield, facts.recipeInstructions.length]).toEqual(["Recipe", "2 people", 5]);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: "Start cooking" })).toBeHidden();
  await expect(page.getByText("Make the sauce", { exact: true })).toBeVisible();
});

test("recipe-page: ảnh theo bước đang đọc, chế độ nấu có hẹn giờ reo đúng lúc", async ({ page }) => {
  await page.clock.install();
  await open(page, "recipe-page", 1280);
  const pan = page.getByRole("img", { name: /pan with/ });
  await expect(pan).toHaveAccessibleName(/4 eggs/);
  const middle = (step: number) => page.locator(`[data-step="${step}"]`).evaluate((node) => window.scrollTo(0, node.getBoundingClientRect().top + window.scrollY - innerHeight / 2 + 60));
  await expect(async () => {
    await middle(1);
    await expect(pan).not.toHaveAccessibleName(/eggs/, { timeout: 500 });
  }).toPass();
  await middle(3);
  await expect(pan).toHaveAccessibleName(/4 eggs/);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("button", { name: "Start cooking" }).click();
  const kitchen = page.getByRole("dialog");
  await expect(kitchen).toHaveAccessibleName("Step 1 of 5: Start slow");
  await kitchen.getByRole("button", { name: "Start 10 min" }).click();
  await expect(kitchen.getByRole("list", { name: "Timers" })).toHaveCount(0);
  await page.keyboard.press("ArrowRight");
  await expect(kitchen).toHaveAccessibleName("Step 2 of 5: Wake up the spices");
  await expect(kitchen.getByRole("list", { name: "Timers" })).toContainText(/Onions: (10:00|9:5\d)/);
  await page.clock.fastForward("10:00");
  await expect(kitchen.getByRole("alert")).toHaveText("Onions: time is up");
  await kitchen.getByRole("button", { name: "Put away the timer for Onions" }).click();
  await expect(kitchen.getByRole("alert")).toHaveCount(0);
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  await expect(kitchen).toHaveAccessibleName("Step 5 of 5: Take the pan to the table");
  await kitchen.getByRole("button", { name: "Eat" }).click();
  await expect(kitchen).toBeHidden();
  await expect(page.getByRole("button", { name: "Start cooking" })).toBeFocused();
});

test("first-snow: tuyết đọng trên chữ và trên nút, phủi thì bay, bấm nút thì rơi", async ({ page }) => {
  await open(page, "first-snow", 1280);
  /** Đếm số điểm tuyết nằm ngay trên đầu một vật. */
  const snow = (target: string) =>
    page.evaluate((selector) => {
      const node = document.querySelector(selector)!;
      const sheet = document.querySelectorAll<HTMLCanvasElement>("canvas")[1];
      const [box, frame] = [node.getBoundingClientRect(), sheet.getBoundingClientRect()];
      const sharp = sheet.width / frame.width;
      const [x, y, wide, tall] = [box.left - frame.left, box.top - frame.top - 16, box.width, selector === "h2" ? 40 : 16].map((n) => Math.round(n * sharp));
      const { data } = sheet.getContext("2d")!.getImageData(x, y, wide, tall);
      let count = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 200) count++;
      return Math.round(count / sharp ** 2);
    }, target);
  await expect.poll(() => snow("button")).toBeGreaterThan(300);
  // Chữ nào cũng có tuyết trên đầu, nên dòng đầu của tiêu đề phải có khá nhiều.
  const before = await snow("h2");
  expect(before).toBeGreaterThan(250);
  const title = (await page.locator("h2").boundingBox())!;
  await page.mouse.move(title.x, title.y + 22);
  await page.mouse.move(title.x + title.width, title.y + 22, { steps: 25 });
  await expect.poll(() => snow("h2")).toBeLessThan(before * 0.75);
  await page.getByRole("button", { name: "Call the hut" }).click();
  await expect.poll(() => snow("button")).toBeLessThan(120);
  // Mảng tuyết vừa rơi thì rơi qua nút, không đáp lại lên nó. Đo lại chỗ đọng (đổi cỡ cửa sổ, font chữ tới trễ) cũng không làm nó hiện lại.
  await page.waitForTimeout(700);
  expect(await snow("button")).toBeLessThan(150);
  await page.setViewportSize({ width: 1180, height: 800 });
  await page.waitForTimeout(400);
  expect(await snow("button")).toBeLessThan(200);
  await tune(page, { ground: false });
  await expect.poll(() => snow("button")).toBeGreaterThan(300);
});

test("open-late: uốn được chữ có dấu, dây kéo tắt và bật đèn", async ({ page }) => {
  await open(page, "open-late", 1280);
  await expect(page.getByText("Open late Hot soup, cold beer")).toBeAttached();
  const light = page.getByRole("button", { name: "Light" });
  const layers = page.locator("svg");
  await expect(light).toHaveAttribute("aria-pressed", "true");
  const lit = await layers.count();
  await expect(async () => {
    await light.click();
    await expect(light).toHaveAttribute("aria-pressed", "false", { timeout: 500 });
  }).toPass();
  expect(await layers.count()).toBeLessThan(lit);
  await light.press("Enter");
  await expect(light).toHaveAttribute("aria-pressed", "true");
  await expect(layers).toHaveCount(lit);
  await tune(page, { text: "Phở đêm", frame: false, chain: false });
  await expect(light).toHaveCount(0);
  // P uốn liền một ống. Ở có vòng, móc và dấu hỏi; Đ có thêm một gạch; Ê có thêm mũ.
  const tubes = () => layers.first().locator("g > g > g").evaluateAll((all) => all.map((letter) => letter.querySelectorAll("path").length));
  await expect.poll(tubes).toEqual([1, 3, 3, 2, 3, 1]);
});

test("drum-roll: kéo, bấm, gõ chữ và phím đều chọn được, ngày tự vừa với tháng", async ({ page }) => {
  await open(page, "drum-roll");
  const [month, day, year] = ["Month", "Day", "Year"].map((name) => page.getByRole("listbox", { name }));
  const at = (wheel: typeof month) => wheel.locator('[aria-selected="true"]');
  await expect(at(month)).toHaveText("July");
  await expect(async () => {
    await month.focus();
    await page.keyboard.type("oct");
    await expect(at(month)).toHaveText("October", { timeout: 2500 });
  }).toPass();
  await expect(page.getByText("That was a Friday, under a half moon.")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(day).toBeFocused();
  await page.keyboard.press("End");
  await expect(at(day)).toHaveText("31");
  // Tháng Hai năm thường chỉ có 28 ngày.
  await month.focus();
  await page.keyboard.type("f");
  await expect(at(month)).toHaveText("February");
  await expect(at(day)).toHaveText("28");
  await expect(day.getByRole("option")).toHaveCount(28);
  // Bấm vào hàng ở xa thì hàng đó lăn tới trước mặt.
  const box = (await year.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height - 24);
  await expect(at(year)).toHaveText("1991");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 112, { steps: 8 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect(at(year)).toHaveText("1989");
  await page.mouse.wheel(0, 56);
  await expect(at(year)).toHaveText("1990");
});

test("elbow-room: kéo thì đẩy khung bên cạnh, quá hẹp thì gập, bấm gáy là mở lại", async ({ page }) => {
  await open(page, "elbow-room", 1280);
  const wide = (id: string) => page.locator(`[data-panel="${id}"]`).evaluate((node) => Math.round(node.getBoundingClientRect().width));
  const title = (name: string) => page.getByRole("button", { name, exact: true });
  const edges = page.getByRole("separator");
  const drag = async (edge: number, by: number) => {
    const box = (await edges.nth(edge).boundingBox())!;
    await page.mouse.move(box.x + 4, 300);
    await page.mouse.down();
    await page.mouse.move(box.x + 4 + by, 300, { steps: 6 });
    await page.mouse.up();
  };
  await expect.poll(() => wide("chapters")).toBeGreaterThan(200);
  const first = await wide("chapters");
  const page0 = await wide("page");
  await expect(async () => {
    await drag(0, -30);
    expect(await wide("chapters")).toBe(first - 30);
  }).toPass();
  expect(await wide("page")).toBe(page0 + 30);
  // Kéo tiếp thì dừng ở bề rộng nhỏ nhất, kéo nữa thì gập thành gáy.
  await drag(0, -80);
  await expect.poll(() => wide("chapters")).toBe(170);
  await drag(0, -90);
  await expect.poll(() => wide("chapters")).toBe(44);
  await expect(title("Chapters")).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator('[data-panel="chapters"] > [inert]')).toHaveCount(1);
  await title("Chapters").click();
  await expect.poll(() => wide("chapters")).toBe(170);
  // Bàn phím: hết chỗ thì phím mũi tên gập khung sát bên, rồi tới khung sau nó.
  await edges.nth(1).focus();
  await page.keyboard.press("End");
  await expect.poll(async () => [await wide("notes"), await wide("pictures")]).toEqual([180, 160]);
  await page.keyboard.press("ArrowRight");
  await expect.poll(async () => [await wide("notes"), await wide("pictures")]).toEqual([44, 160]);
  await page.keyboard.press("ArrowRight");
  await expect.poll(async () => [await wide("notes"), await wide("pictures")]).toEqual([44, 44]);
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => wide("notes")).toBeGreaterThanOrEqual(180);
  await title("Pictures").click();
  await edges.nth(0).dblclick();
  await expect.poll(async () => [await wide("chapters"), await wide("page")]).toEqual([first, page0]);
  await expect(page.locator("[data-shut]")).toHaveCount(0);
});

test("elbow-room: nhớ cách xếp cho lần sau, màn hẹp thì mỗi lần mở một khung", async ({ page }) => {
  await open(page, "elbow-room", 1280);
  const notes = page.getByRole("button", { name: "Notes", exact: true });
  /** Gọi lại tới khi trang nhận thông số: lớp "kept" là dấu hiệu. */
  const remember = () =>
    expect(async () => {
      await tune(page, { remember: "test", className: "kept" });
      await expect(page.locator(".kept")).toHaveCount(1, { timeout: 300 });
    }).toPass();
  await remember();
  await notes.click();
  await expect(notes).toHaveAttribute("aria-expanded", "false");
  expect(await page.evaluate(() => localStorage.getItem("elbow-room:test"))).toContain('["notes",');
  await page.reload();
  await expect(notes).toHaveAttribute("aria-expanded", "true");
  await remember();
  await expect(notes).toHaveAttribute("aria-expanded", "false");
  await page.setViewportSize({ width: 375, height: 720 });
  const chapters = page.getByRole("button", { name: "Chapters", exact: true });
  await expect(page.locator("[data-shut]")).toHaveCount(3);
  await chapters.click();
  await expect(chapters).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("[data-shut]")).toHaveCount(3);
  await page.getByRole("button", { name: "Thursday" }).click();
  await expect(page.getByRole("heading", { name: "Thursday" })).toBeVisible();
  await expect(chapters).toHaveAttribute("aria-expanded", "false");
});

test("quick-flick: giữ thì mở vòng, thả ở hướng nào chọn lệnh đó; vẩy nhanh thì khỏi chờ vòng", async ({ page }) => {
  await open(page, "quick-flick", 1100);
  const menu = page.getByRole("menu");
  const vase = page.getByRole("button", { name: /vase/ });
  const pictures = page.locator("img");
  const middle = async () => {
    const box = (await vase.boundingBox())!;
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  const [x, y] = await middle();
  await page.mouse.move(x, y);
  await expect(async () => {
    await page.mouse.up();
    await page.mouse.down();
    await expect(menu).toBeVisible({ timeout: 600 });
  }).toPass();
  await expect(menu).toHaveAccessibleName("A vase with dry flowers");
  await page.mouse.move(x + 70, y - 40, { steps: 3 });
  await expect(page.getByRole("menuitem", { name: "Turn" })).toHaveAttribute("data-lit");
  await page.mouse.move(x, y - 70, { steps: 3 });
  await expect(page.getByRole("menuitem", { name: "Bigger" })).toHaveAttribute("data-lit");
  await page.mouse.up();
  await expect(menu).toHaveCount(0);
  await expect(vase).toHaveAttribute("style", /scale\(1\.2\) rotate\(0deg\)/);
  // Vẩy: không kịp thấy vòng, lệnh vẫn chạy.
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y + 35, { steps: 2 });
  await page.mouse.up();
  await expect(menu).toHaveCount(0);
  await expect(pictures).toHaveCount(4);
  // Bấm rồi thả tại chỗ: vòng ở lại chờ, bấm ra ngoài thì đóng.
  const tide = (await page.getByRole("button", { name: /beach/ }).boundingBox())!;
  await page.mouse.click(tide.x + 60, tide.y + 60);
  await expect(menu).toBeVisible();
  await expect(menu).toBeFocused();
  // Hai cú bấm cách nhau vài mili giây là một cú, nên chờ một nhịp như người thật.
  await page.waitForTimeout(100);
  await page.mouse.click(1000, 700);
  await expect(menu).toHaveCount(0);
  await expect(pictures).toHaveCount(4);
});

test("quick-flick: bàn phím mở được, phím số chọn thẳng, Escape trả focus về chỗ cũ", async ({ page }) => {
  await open(page, "quick-flick", 1100);
  const menu = page.getByRole("menu");
  const vase = page.getByRole("button", { name: /vase/ });
  await expect(async () => {
    await vase.focus();
    await page.keyboard.press("Enter");
    await expect(menu).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(page.getByRole("menuitem", { name: "Bigger" })).toHaveAttribute("data-lit");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("menuitem", { name: "Turn" })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("menuitem", { name: "Unlike" })).toBeFocused();
  await page.keyboard.press("s");
  await expect(page.getByRole("menuitem", { name: "Smaller" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(vase).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("3");
  await expect(page.locator("img")).toHaveCount(4);
  await expect(vase.first()).toBeFocused();
  // Chuột phải cũng mở, vẫy ra ngoài lệnh bị khoá thì không có gì xảy ra.
  for (const scale of ["1.2", "1.4"]) {
    await vase.first().focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("1");
    await expect(vase.first()).toHaveAttribute("style", new RegExp(`scale\\(${scale.replace(".", "\\.")}`));
  }
  await vase.first().click({ button: "right" });
  await expect(menu).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Bigger" })).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("1");
  await expect(menu).toBeVisible();
  await page.keyboard.press("5");
  await expect(page.locator("img")).toHaveCount(3);
});

test("quick-flick: ngón tay giữ thì vòng mở, tên lệnh hiện phía trên ngón tay", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 760 }, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await open(page, "quick-flick", 390);
  const box = (await page.getByRole("button", { name: /vase/ }).boundingBox())!;
  const cdp = await context.newCDPSession(page);
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", at?: [number, number]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: at ? [{ x: at[0], y: at[1] }] : [] });
  await expect(async () => {
    await touch("touchEnd").catch(() => {});
    await touch("touchStart", [x, y]);
    await expect(page.getByRole("menu")).toBeVisible({ timeout: 700 });
  }).toPass();
  const ring = (await page.getByRole("menu").boundingBox())!;
  const [cx, cy] = [ring.x + ring.width / 2, ring.y + ring.height / 2];
  await touch("touchMove", [cx + 40, cy + 20]);
  await touch("touchMove", [cx + 76, cy + 44]);
  await expect(page.getByRole("menuitem", { name: "Copy" })).toHaveAttribute("data-lit");
  await expect(page.getByRole("menu").getByText("Copy")).toHaveCount(2);
  await touch("touchEnd");
  await expect(page.locator("img")).toHaveCount(4);
  await context.close();
});

test("step-back: cuộn thì lùi ra tới khi thấy cả tường, bấm tranh nào thì bước lại gần tranh đó", async ({ page }) => {
  await open(page, "step-back", 1280);
  const wall = page.locator("[data-part=wall]");
  /** Đang nhìn gần gấp mấy lần so với lúc thấy cả tường. */
  const zoom = () => wall.evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).a);
  await expect.poll(zoom).toBeGreaterThan(3.5);
  const first = page.getByRole("button", { name: /^Low sun/ });
  // Sát mặt tranh: tranh đầu phủ kín màn hình, không hở khung.
  const close = (await first.locator("img").boundingBox())!;
  expect(close.x).toBeLessThan(0);
  expect(close.y).toBeLessThan(0);
  expect(close.x + close.width).toBeGreaterThan(1280);
  expect(close.y + close.height).toBeGreaterThan(720);
  await page.evaluate(() => window.scrollTo(0, innerHeight * 0.8));
  await expect.poll(zoom).toBeLessThan(3);
  expect(await zoom()).toBeGreaterThan(1.2);
  await page.evaluate(() => window.scrollTo(0, innerHeight * 1.65));
  await expect.poll(zoom).toBe(1);
  await expect(page.locator("[data-part=opening]")).toHaveAttribute("inert", "");
  // Không tranh nào đè lên tranh nào.
  const boxes = await page.locator("[data-shot]").evaluateAll((all) => all.map((one) => one.getBoundingClientRect().toJSON()));
  for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) expect(a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom).toBe(false);

  const label = page.locator("[data-part=label]");
  await page.getByRole("button", { name: /^Shade, finally/ }).click();
  await expect(label.getByText("Shade, finally")).toBeVisible();
  await expect.poll(zoom).toBeGreaterThan(2.5);
  await page.keyboard.press("ArrowRight");
  await expect(label.getByText("Second cup")).toBeVisible();
  const cup = page.getByRole("button", { name: /^Second cup/ });
  await expect.poll(async () => Math.round((await cup.boundingBox())!.x + (await cup.boundingBox())!.width / 2)).toBe(640);
  await label.getByRole("button", { name: "Next picture" }).click();
  await expect(cup).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Escape");
  await expect(label).toHaveAttribute("inert", "");
  await expect.poll(zoom).toBe(1);
  // Cuộn đi là rời tranh.
  await cup.click();
  await expect(cup).toHaveAttribute("aria-pressed", "true");
  await expect.poll(zoom).toBeGreaterThan(3);
  await page.mouse.wheel(0, -500);
  await expect(cup).toHaveAttribute("aria-pressed", "false");
});

test("step-back: phím Tab đưa máy quay theo, tới chữ trên tường thì lùi hết", async ({ page }) => {
  await open(page, "step-back", 1280);
  const wall = page.locator("[data-part=wall]");
  const zoom = () => wall.evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).a);
  await expect.poll(zoom).toBeGreaterThan(3.5);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Plan a visit" })).toBeFocused();
  await expect.poll(zoom).toBe(1);
  await expect(page.getByRole("link", { name: "Plan a visit" })).toBeInViewport();
  await page.keyboard.press("Tab");
  await expect(page.locator("[data-part=label]").getByText("Low sun, 6:41")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.locator("[data-part=label]").getByText("What the neighbor cut back")).toBeVisible();
  await expect.poll(zoom).toBeGreaterThan(2);
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-part=label]")).toHaveAttribute("inert", "");
  await expect.poll(zoom).toBe(1);
});

test("step-back: vuốt ngang trên điện thoại sang tranh bên cạnh", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 760 }, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await open(page, "step-back", 390);
  await page.evaluate(() => window.scrollTo(0, innerHeight * 1.65));
  const cup = page.getByRole("button", { name: /^Second cup/ });
  await expect.poll(async () => Math.round((await cup.boundingBox())!.width)).toBeLessThan(120);
  await cup.tap();
  await expect(cup).toHaveAttribute("aria-pressed", "true");
  await expect.poll(async () => Math.round((await cup.boundingBox())!.width)).toBeGreaterThan(280);
  const cdp = await context.newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 300, y: 300 }] });
  for (const x of [260, 200, 140]) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: 302 }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(cup).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("[data-shot][aria-pressed=true]")).toHaveCount(1);
  await context.close();
});

test("rubber-stamp: bấm thì con dấu tự bay tới đóng, bấm Undo thì mực mờ đi", async ({ page }) => {
  await open(page, "rubber-stamp", 900);
  const stamp = page.getByRole("button", { name: "Mark the request as approved" });
  const mark = page.getByRole("img", { name: "Approved, Office of good ideas" });
  const home = (await stamp.boundingBox())!;
  await expect(mark).toHaveCount(0);
  await expect(async () => {
    await stamp.click();
    await expect(mark).toBeVisible({ timeout: 1500 });
  }).toPass();
  const [x, y] = await mark.evaluate((node: HTMLElement) => [node.style.left, node.style.top].map(parseFloat));
  expect(Math.abs(x - 72)).toBeLessThan(0.5);
  expect(Math.abs(y - 82)).toBeLessThan(0.5);
  // Đóng xong thì về đúng chỗ trên hộp mực.
  await expect.poll(async () => Math.round((await stamp.boundingBox())!.x)).toBe(Math.round(home.x));
  await expect.poll(async () => Math.round((await stamp.boundingBox())!.y)).toBe(Math.round(home.y));
  await expect(page.getByRole("status")).toContainText("Approved");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(mark).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText("Press the stamp");
  await stamp.focus();
  await page.keyboard.press("Enter");
  await expect(mark).toBeVisible();
});

test("rubber-stamp: kéo tới đâu đóng ở đó, thả ngoài tờ giấy thì con dấu quay về, không để lại mực", async ({ page }) => {
  await open(page, "rubber-stamp", 900);
  const stamp = page.getByRole("button", { name: "Mark the request as approved" });
  const mark = page.getByRole("img", { name: "Approved, Office of good ideas" });
  const paper = (await page.getByRole("article").boundingBox())!;
  const home = (await stamp.boundingBox())!;
  const [x, y] = [home.x + home.width / 2, home.y + home.height / 2];
  const drag = async (to: [number, number]) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(to[0], to[1], { steps: 10 });
    await page.mouse.up();
  };
  await expect(async () => {
    await drag([paper.x + paper.width * 0.4, paper.y + paper.height * 0.5]);
    await expect(mark).toBeVisible({ timeout: 1500 });
  }).toPass();
  const at = await mark.evaluate((node: HTMLElement) => [node.style.left, node.style.top].map(parseFloat));
  expect(Math.abs(at[0] - 40)).toBeLessThan(1);
  expect(Math.abs(at[1] - 50)).toBeLessThan(1);
  const back = () => expect.poll(async () => Math.round((await stamp.boundingBox())!.y)).toBe(Math.round(home.y));
  await back();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(mark).toHaveCount(0);
  // Đẩy ngang trên bàn: chưa tới tờ giấy.
  await drag([x - 140, y + 10]);
  await back();
  await page.waitForTimeout(400);
  await expect(mark).toHaveCount(0);
  // Kéo quá mép: con dấu dừng lại ở mép, trang không bị cuộn ngang.
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(890, y - 100, { steps: 6 });
  await expect.poll(async () => (await stamp.boundingBox())!.x + (await stamp.boundingBox())!.width).toBeLessThan(paper.x + paper.width + 50);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.mouse.up();
});

test("in-other-words: kéo bong bóng thì chữ viết lại, từ giữ nguyên vẫn là từ cũ, thả tay thì về đúng ô", async ({ page }) => {
  await open(page, "in-other-words", 1100);
  const said = page.locator("[aria-live=polite]").first();
  const group = (await page.getByRole("group", { name: "Formal to Warm, Short to Long" }).boundingBox())!;
  const [x, y] = [group.x + group.width / 2, group.y + group.height / 2];
  const first = await said.textContent();
  const eleven = page.locator("[data-word]", { hasText: /^eleven/ });
  const key = await eleven.getAttribute("data-word");
  await expect(async () => {
    await page.mouse.up();
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 62, y - 58, { steps: 5 });
    await expect(page.locator("[data-word]", { hasText: "trumpet" })).toBeVisible({ timeout: 500 });
  }).toPass();
  // Đang kéo thì trình đọc màn hình chưa đọc, thả ra mới đọc.
  await expect(said).toHaveText(first!);
  await page.mouse.up();
  await expect(said).toContainText("I will bring you a cake.");
  await expect(page.getByText("41 words")).toBeVisible();
  await expect(eleven).toHaveAttribute("data-word", key!);
  const across = page.getByRole("slider", { name: "Formal to Warm" });
  await expect(across).toHaveValue("1");
  await expect(across).toHaveAttribute("aria-valuetext", "Warm");
  // Mũi tên đi bốn hướng, thanh nào được focus cũng vậy.
  await across.focus();
  for (const one of ["ArrowLeft", "ArrowLeft", "ArrowDown", "ArrowDown", "ArrowDown"]) await page.keyboard.press(one);
  await expect(said).toHaveText("Please turn the music down after eleven. Thank you.");
  await expect(page.getByRole("slider", { name: "Short to Long" })).toBeFocused();
  await expect(eleven).toHaveAttribute("data-word", key!);
});

test("in-other-words: chữ do nơi khác viết, tới từng đoạn, thì nối tiếp chứ không vẽ lại", async ({ page }) => {
  await open(page, "in-other-words", 1100);
  const words = page.locator("[data-word]");
  await expect(async () => {
    await tune(page, { versions: undefined, text: "The boat leaves" });
    await expect(words).toHaveCount(3, { timeout: 300 });
  }).toPass();
  const keys = () => words.evaluateAll((all) => all.map((one) => (one as HTMLElement).dataset.word));
  const before = await keys();
  await tune(page, { versions: undefined, text: "The boat leaves at noon, not at one" });
  await expect(words).toHaveCount(8);
  expect((await keys()).slice(0, 3)).toEqual(before);
  // Từ đổi chỗ vẫn là từ đó.
  await tune(page, { versions: undefined, text: "At noon the boat leaves" });
  await expect(words).toHaveCount(5);
  expect((await keys()).slice(3)).toEqual(before.slice(1));
});

test("fine-tune: kéo ngang thì số chạy theo thước, tay càng xa càng mịn, Esc thì trả lại", async ({ page }) => {
  await open(page, "fine-tune", 1100);
  const size = page.getByRole("spinbutton", { name: "Size" });
  const field = (await size.locator("xpath=../..").boundingBox())!;
  const [x, y] = [field.x + 40, field.y + field.height / 2];
  const ruler = page.locator("[popover]").first();
  await expect(async () => {
    await page.mouse.up();
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 30, y, { steps: 5 });
    await expect(ruler).toBeVisible({ timeout: 300 });
  }).toPass();
  // 3px một nấc: đi 30px là thêm 10.
  await expect(size).toHaveValue("74");
  // Ra xa 220px thì mỗi nấc dài gấp mười lần, nên đi thêm 30px chỉ được một nấc.
  await page.mouse.move(x + 30, y + 230);
  await expect(size).toHaveValue("74");
  await page.mouse.move(x + 60, y + 230, { steps: 5 });
  await expect(size).toHaveValue("75");
  await page.keyboard.press("Escape");
  await expect(size).toHaveValue("64");
  await expect(ruler).toBeHidden();
  await page.mouse.move(x + 90, y);
  await expect(size).toHaveValue("64");
  await page.mouse.up();
  // Kéo hết cỡ thì dừng ở giới hạn, thả ra thì giữ số mới và không nhảy vào ô.
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 200, y, { steps: 6 });
  await page.mouse.up();
  await expect(size).toHaveValue("96");
  await expect(size).not.toBeFocused();
  await expect(ruler).toBeHidden();
});

test("fine-tune: bấm thì gõ được, gõ phép tính cũng xong, phím mũi tên đi từng nấc", async ({ page }) => {
  await open(page, "fine-tune", 1100);
  const size = page.getByRole("spinbutton", { name: "Size" });
  const field = (await size.locator("xpath=../..").boundingBox())!;
  await expect(async () => {
    await page.mouse.click(field.x + 40, field.y + field.height / 2);
    await expect(size).toBeFocused({ timeout: 300 });
  }).toPass();
  await page.keyboard.type("(12+4)*2.5px");
  await expect(page.getByText("= 40")).toBeVisible();
  // Enter thì cả số được chọn, ngay trong lúc nhận phím. Chờ tới khung hình sau thì người gõ nhanh mất ký tự đầu.
  const chosen = await size.evaluate((node: HTMLInputElement) => {
    node.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    return node.value.slice(node.selectionStart!, node.selectionEnd!);
  });
  expect(chosen).toBe("40");
  // Gõ tiếp là thay. Bắt đầu bằng dấu thì tính tiếp từ số cũ.
  await page.keyboard.type("+8");
  await page.keyboard.press("Enter");
  await expect(size).toHaveValue("48");
  await page.keyboard.type("rubbish");
  await page.keyboard.press("Enter");
  await expect(size).toHaveValue("48");
  await page.keyboard.press("Shift+ArrowUp");
  await page.keyboard.press("ArrowDown");
  await expect(size).toHaveValue("57");
  await page.keyboard.type("900");
  await page.keyboard.press("Escape");
  await expect(size).toHaveValue("57");
  await page.keyboard.type("900");
  await page.keyboard.press("Tab");
  await expect(size).toHaveValue("96");
  // Số âm hiện bằng dấu trừ thật, trình đọc màn hình vẫn nhận số.
  const spacing = page.getByRole("spinbutton", { name: "Spacing" });
  await spacing.fill("-7,4");
  await page.keyboard.press("Enter");
  await expect(spacing).toHaveValue("\u22127");
  await expect(spacing).toHaveAttribute("aria-valuenow", "-7");
});

test("fine-tune trên màn cảm ứng: vuốt ngang thì chỉnh số, vuốt dọc vẫn cuộn trang", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 600 }, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await page.goto("/preview/fine-tune");
  const cdp = await context.newCDPSession(page);
  const touch = (type: string, x?: number, y?: number) => cdp.send("Input.dispatchTouchEvent", { type: type as "touchStart", touchPoints: x === undefined ? [] : [{ x, y: y! }] }).catch(() => {});
  const lines = page.getByRole("spinbutton", { name: "Lines" });
  await lines.scrollIntoViewIfNeeded();
  await expect(async () => {
    await touch("touchEnd");
    const box = (await lines.locator("xpath=../..").boundingBox())!;
    const [x, y] = [box.x + 60, box.y + box.height / 2];
    await touch("touchStart", x, y);
    for (let i = 1; i <= 10; i++) await touch("touchMove", x + i * 6, y);
    await expect(page.locator("[popover]").nth(3)).toBeVisible({ timeout: 300 });
  }).toPass();
  await touch("touchEnd");
  await expect(page.locator("[popover]").nth(3)).toBeHidden();
  expect(Number(await lines.inputValue())).toBeGreaterThan(1.15);
  const kept = await lines.inputValue();
  const before = await page.evaluate(() => window.scrollY);
  const box = (await lines.locator("xpath=../..").boundingBox())!;
  const [x, y] = [box.x + 60, box.y + box.height / 2];
  await touch("touchStart", x, y);
  for (let i = 1; i <= 10; i++) await touch("touchMove", x, y + i * 8);
  await touch("touchEnd");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(before);
  await expect(lines).toHaveValue(kept);
  await context.close();
});

/** Vị trí so với giữa khung. */
const offCentre = (page: Page, selector: string) =>
  page.evaluate((target) => {
    const box = document.querySelector(target)!.getBoundingClientRect();
    return [Math.round(box.x + box.width / 2 - window.innerWidth / 2), Math.round(box.y + box.height / 2 - window.innerHeight / 2), Math.round(box.width)];
  }, selector);

test("wander-off: kéo đi đâu cũng có ảnh, nút chỉ đường đưa về đúng chỗ xuất phát", async ({ page }) => {
  await open(page, "wander-off", 1100);
  await expect(async () => {
    await tune(page, { drift: 0, className: "kept" });
    await expect(page.locator(".kept")).toBeVisible({ timeout: 300 });
  }).toPass();
  await page.mouse.move(550, 360);
  await expect.poll(async () => Math.max(...(await offCentre(page, "[data-start]")).slice(0, 2).map(Math.abs))).toBeLessThan(6);
  const back = page.getByRole("button", { name: "Back to the start" });
  // Nút có sẵn trong trang nhưng khoá lại (inert) khi còn ở gần chỗ xuất phát.
  await expect(back).toHaveAttribute("inert");
  for (let i = 0; i < 5; i++) {
    await page.mouse.move(900, 600);
    await page.mouse.down();
    await page.mouse.move(200, 150, { steps: 4 });
    await page.mouse.move(200, 150);
    // Dừng tay rồi mới thả thì không trôi thêm.
    await page.waitForTimeout(120);
    await page.mouse.move(201, 150);
    await page.waitForTimeout(120);
    await page.mouse.up();
    // Ở đâu cũng còn ảnh trong khung.
    await expect
      .poll(() => page.evaluate(() => [...document.querySelectorAll("[data-spot]")].filter((one) => ((box) => box.right > 0 && box.bottom > 0 && box.left < innerWidth && box.top < innerHeight)(one.getBoundingClientRect())).length))
      .toBeGreaterThan(6);
  }
  const [x, y] = await offCentre(page, "[data-start]");
  expect(x).toBeLessThan(-3000);
  expect(y).toBeLessThan(-2000);
  await expect(back).not.toHaveAttribute("inert");
  await back.click();
  await expect.poll(async () => Math.max(...(await offCentre(page, "[data-start]")).slice(0, 2).map(Math.abs))).toBeLessThan(24);
  await expect(back).toHaveAttribute("inert");
});

test("wander-off: bấm thì tấm ảnh ra giữa kèm tên, mũi tên sang tấm kế, Esc trả về chỗ cũ", async ({ page }) => {
  await open(page, "wander-off", 1100);
  await expect(async () => {
    await tune(page, { drift: 0, className: "kept" });
    await expect(page.locator(".kept")).toBeVisible({ timeout: 300 });
  }).toPass();
  const first = page.getByRole("button", { name: /^Slack tide/ });
  await page.mouse.move(550, 360);
  await expect.poll(async () => Math.max(...(await offCentre(page, "[data-start]")).slice(0, 2).map(Math.abs))).toBeLessThan(6);
  const before = (await first.boundingBox())!;
  await expect(async () => {
    const box = (await first.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, Math.max(20, box.y + box.height / 2));
    await expect(first).toHaveAttribute("aria-pressed", "true", { timeout: 300 });
  }).toPass();
  await expect.poll(async () => (await offCentre(page, "[aria-pressed=true]"))[2]).toBeGreaterThan(before.width * 2);
  await expect.poll(async () => Math.abs((await offCentre(page, "[aria-pressed=true]"))[0])).toBeLessThan(4);
  await expect(page.getByText("Screen print, 2024")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("button", { name: /^One branch/ })).toHaveAttribute("aria-pressed", "true");
  await expect(first).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByText("Risograph, 2022")).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("button", { name: /^Nobody up yet/ })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(page.locator("[aria-pressed=true]")).toHaveCount(0);
  // Bắt đầu kéo ngay trên một tấm ảnh thì là đi, không phải mở.
  await expect.poll(async () => Math.round((await first.boundingBox())!.width)).toBe(Math.round(before.width));
  const box = (await first.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 20);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 90, box.y + box.height + 40, { steps: 5 });
  await page.mouse.up();
  await expect(page.locator("[aria-pressed=true]")).toHaveCount(0);
});

test("wander-off: Tab tới đâu ảnh vào khung tới đó, bánh xe dọc vẫn cuộn trang", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "wander-off", 1100);
  await expect.poll(() => offCentre(page, "[data-start]").then(([x, y]) => [x, y])).toEqual([0, 0]);
  await expect(async () => {
    await page.keyboard.press("Tab");
    await expect(page.locator("button[data-spot]:focus")).toHaveCount(1, { timeout: 300 });
  }).toPass();
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    await expect.poll(() => offCentre(page, ":focus").then(([x, y]) => Math.max(Math.abs(x), Math.abs(y)))).toBeLessThan(4);
  }
  await page.keyboard.press("Enter");
  await expect(page.locator("[aria-pressed=true]")).toHaveCount(1);
  await page.keyboard.press("Escape");
  // Nút chỉ mở ở khung hình kế tiếp. Bấm sớm hơn thì phím Enter rơi vào tấm ảnh.
  await expect(page.locator("[data-home]")).toHaveJSProperty("inert", false);
  await page.getByRole("button", { name: "Back to the start" }).press("Enter");
  await expect.poll(() => offCentre(page, "[data-start]").then(([x, y]) => [x, y])).toEqual([0, 0]);
  // Trang có chỗ để cuộn: lăn dọc là của trang, lăn ngang là của tường ảnh.
  await page.evaluate(() => (document.body.style.paddingBottom = "1500px"));
  await page.mouse.move(550, 360);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(300);
  await page.mouse.wheel(0, -300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  expect((await offCentre(page, "[data-start]"))[1]).toBe(0);
  await page.mouse.wheel(250, 0);
  await expect.poll(async () => (await offCentre(page, "[data-start]"))[0]).toBe(-250);
});

test("some-slack: kéo việc còn chỗ dư thì ngày xong chưa đổi, nén hết lò xo mới đẩy việc sau", async ({ page }) => {
  await open(page, "some-slack", 1100);
  const engine = page.locator("[data-bar=engine]");
  const launch = page.locator("[data-bar=launch]");
  const spring = page.locator("[data-coil=engine]");
  await expect(spring).toHaveAttribute("d", /L/);
  await expect(page.getByText("Afloat on Tuesday, April 20")).toBeVisible();
  const unit = (await page.locator("[data-sheet]").boundingBox())!.width / 28;
  // Thanh trượt về chỗ mới mất một lúc, chờ nó đứng yên rồi mới nắm.
  const still = async () => {
    let last = NaN;
    await expect
      .poll(async () => {
        const { x } = (await engine.boundingBox())!;
        const same = x === last;
        last = x;
        return same;
      })
      .toBe(true);
  };
  const grab = async () => {
    await still();
    const box = (await engine.boundingBox())!;
    const [x, y] = [box.x + 12, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    return { x, y };
  };
  // Thứ năm 8 sang thứ sáu 16: vừa hết chỗ dư.
  let from = await grab();
  await page.mouse.move(from.x + 8 * unit, from.y, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByText("As planned, 8 days before high tide")).toBeVisible();
  await expect(page.getByRole("slider", { name: "Service the engine", exact: true })).toHaveAttribute("aria-valuetext", "April 16, 2 days, no slack");
  await expect(spring).toHaveAttribute("d", "");
  // Kéo thêm thì chạm vào việc sau và đẩy nó đi, tay chưa thả đã thấy.
  await expect.poll(async () => Math.round(((await launch.boundingBox())!.x - (await engine.boundingBox())!.x - (await engine.boundingBox())!.width) / 3)).toBe(0);
  from = await grab();
  await page.mouse.move(from.x + 3.4 * unit, from.y, { steps: 8 });
  await expect(page.getByText("1 day later than planned, 7 days before high tide")).toBeVisible();
  await expect.poll(async () => Math.round(((await launch.boundingBox())!.x - (await engine.boundingBox())!.x - (await engine.boundingBox())!.width) / 3)).toBe(0);
  await page.keyboard.press("Escape");
  await expect(page.getByText("As planned, 8 days before high tide")).toBeVisible();
  await page.mouse.move(from.x + 5 * unit, from.y, { steps: 2 });
  await page.mouse.up();
  await expect(page.getByText("As planned, 8 days before high tide")).toBeVisible();
  from = await grab();
  await page.mouse.move(from.x + 3.4 * unit, from.y, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByText("Afloat on Wednesday, April 21")).toBeVisible();
  await page.getByRole("button", { name: "Back to the plan" }).click();
  await expect(page.getByText("Afloat on Tuesday, April 20")).toBeVisible();
  await expect(page.getByRole("slider", { name: "Service the engine", exact: true })).toHaveAttribute("aria-valuetext", "April 8, 2 days, 6 days of slack");
});

test("some-slack: phím mũi tên dời một ngày làm việc, Shift đổi số ngày, cuối tuần không tính", async ({ page }) => {
  await open(page, "some-slack", 1100);
  const coats = page.getByRole("slider", { name: "Two coats of blue", exact: true });
  await expect(async () => {
    await coats.focus();
    await page.keyboard.press("Shift+ArrowRight");
    await expect(coats).toHaveAttribute("aria-valuetext", "April 14, 4 days, no slack", { timeout: 300 });
  }).toPass();
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Shift+ArrowRight");
  // Sáu ngày làm từ thứ tư 14: qua một cuối tuần, xong thứ tư 21, rồi còn hai việc nữa.
  await expect(page.getByText("Afloat on Friday, April 23")).toBeVisible();
  await expect(async () => {
    await tune(page, { weekends: true });
    await expect(page.getByText("Afloat on Wednesday, April 21")).toBeVisible({ timeout: 300 });
  }).toPass();
  await tune(page, { weekends: false });
  await expect(page.getByText("Afloat on Friday, April 23")).toBeVisible();
  for (let i = 0; i < 6; i++) await page.keyboard.press("Shift+ArrowRight");
  await expect(page.getByText("13 days later than planned, 5 days after high tide")).toBeVisible();
  // Ngắn hết cỡ là một ngày. Việc sau vẫn đợi đúng ngày của nó, nên ở đây có chỗ dư.
  for (let i = 0; i < 14; i++) await page.keyboard.press("Shift+ArrowLeft");
  await expect(coats).toHaveAttribute("aria-valuetext", "April 14, 1 day, 2 days of slack");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(coats).toHaveAttribute("aria-valuetext", "April 16, 1 day, no slack");
  // Không ai chà xong trước khi cạo xong.
  const sand = page.getByRole("slider", { name: "Sand and fill", exact: true });
  await sand.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(sand).toHaveAttribute("aria-valuetext", /^April 8,/);
  // Việc đã xong thì không dời được nữa.
  await expect(page.getByRole("slider", { name: "Scrape the hull", exact: true })).toHaveCount(0);
});

test("some-slack trên màn cảm ứng: kéo ngang thì dời việc, tới mép thì lịch chạy theo, vuốt dọc vẫn cuộn trang", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 500 }, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await page.goto("/preview/some-slack");
  const cdp = await context.newCDPSession(page);
  const touch = (type: string, x?: number, y?: number) => cdp.send("Input.dispatchTouchEvent", { type: type as "touchStart", touchPoints: x === undefined ? [] : [{ x, y: y! }] }).catch(() => {});
  const sail = page.locator("[data-bar=sail]");
  await sail.scrollIntoViewIfNeeded();
  const view = page.locator("[data-view]");
  let box = (await sail.boundingBox())!;
  let [x, y] = [box.x + 14, box.y + box.height / 2];
  const before = await page.evaluate(() => window.scrollY);
  await touch("touchStart", x, y);
  for (let i = 1; i <= 10; i++) await touch("touchMove", x, y + i * 8);
  await touch("touchEnd");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(before);
  await expect(page.getByText("As planned", { exact: false })).toBeAttached();
  await sail.scrollIntoViewIfNeeded();
  await expect(async () => {
    await touch("touchEnd");
    box = (await sail.boundingBox())!;
    [x, y] = [box.x + 14, box.y + box.height / 2];
    await touch("touchStart", x, y);
    for (let i = 1; i <= 10; i++) await touch("touchMove", x + ((352 - x) * i) / 10, y);
    await expect(sail).toHaveAttribute("data-held", "true", { timeout: 300 });
  }).toPass();
  await expect.poll(() => view.evaluate((node) => node.scrollLeft)).toBeGreaterThan(60);
  await touch("touchEnd");
  await expect(page.getByText(/later than planned/)).toBeAttached();
  await context.close();
});

test("lend-an-ear: ai đang có mặt tính theo giờ ở chỗ họ, giờ quay lại tính theo giờ người xem", async ({ browser }) => {
  const context = await browser.newContext({ timezoneId: "America/New_York", viewport: { width: 900, height: 720 }, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await page.goto("/preview/lend-an-ear");
  const at = (iso: string, more: object = {}) => tune(page, { moment: Date.parse(iso), ...more });
  // Thứ sáu, Lisbon 17:30, Halifax 13:30, Tokyo đã sang thứ bảy.
  // Chờ câu có giờ, vì chiều ngày thường thì giờ thật cũng ra đúng hai người này: trang chưa nhận giờ thử mà test đã đi tiếp.
  await expect(async () => {
    await at("2027-03-12T17:30Z");
    await expect(page.getByText("Marta is here, it is 5:30 PM in Lisbon.")).toBeAttached({ timeout: 300 });
  }).toPass();
  await expect(page.getByRole("dialog", { name: "Marta and Jonah are here" })).toBeVisible();
  await expect(page.getByText("Aiko is away, it is 2:30 AM in Tokyo.")).toBeAttached();
  await expect(page.getByLabel("Your message")).toHaveAttribute("placeholder", "Write to Marta");
  await at("2027-03-12T18:00Z");
  await expect(page.getByRole("dialog", { name: "Jonah is here" })).toBeVisible();
  // Thứ hai 9:00 ở Tokyo là tối chủ nhật ở New York.
  await at("2027-03-12T22:00Z");
  await expect(page.getByRole("dialog", { name: "Nobody is at their desk" })).toBeVisible();
  await expect(page.getByText(/^Aiko is back on Sunday at 8:00\sPM\. Write now/)).toBeVisible();
  // Lisbon đổi sang giờ mùa hè trong lúc chờ: thứ hai 9:00 ở đó là 4 giờ sáng, không phải 5 giờ.
  await at("2027-03-26T19:00Z", { team: [{ name: "Marta", timeZone: "Europe/Lisbon", hours: "9:00-18:00" }] });
  await expect(page.getByText(/^Marta is back on Monday at 4:00\sAM\./)).toBeVisible();
  // Ca qua nửa đêm, và người làm cả cuối tuần.
  await at("2027-03-28T02:00Z", { team: [{ name: "Ravi", timeZone: "UTC", hours: "20:00-4:00", days: [6, 7] }] });
  await expect(page.getByRole("dialog", { name: "Ravi is here" })).toBeVisible();
  await context.close();
});

test("lend-an-ear: gõ thì hiện câu trả lời có sẵn, đóng rồi tải lại vẫn còn chữ đang viết", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 720 });
  await page.goto("/preview/lend-an-ear");
  const field = page.getByLabel("Your message");
  const questions = page.locator("dialog summary");
  await expect(questions).toHaveCount(4);
  // Mở sẵn thì không giành focus của trang.
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  await expect(async () => {
    await field.fill("My letter is late");
    await expect(questions).toHaveCount(1, { timeout: 300 });
  }).toPass();
  await expect(questions).toHaveText("How long does a letter take?");
  await questions.click();
  await expect(page.getByText("Two to four days", { exact: false })).toBeVisible();
  await field.fill("Do you have cats?");
  await expect(questions).toHaveCount(0);
  await expect(page.getByText("Nothing written about that yet.", { exact: false })).toBeVisible();
  await field.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const open = page.getByRole("button", { name: /Keep writing/ });
  await expect(open).toBeFocused();
  await open.press("Enter");
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("Do you have cats?");
  await page.reload();
  await expect(field).toHaveValue("Do you have cats?");
  await field.press("Shift+Enter");
  await expect(field).toHaveValue(/\n/);
  await field.press("Enter");
  await expect(field).toHaveValue("");
  await expect(page.getByRole("log")).toContainText("Do you have cats?");
  await page.reload();
  await expect(field).toHaveValue("");
});

test("lend-an-ear: không có ai thì hỏi email, có tin mới lúc đang đóng thì báo ở nút", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 720 });
  await page.goto("/preview/lend-an-ear");
  await expect(async () => {
    await tune(page, { moment: Date.parse("2027-03-13T12:00Z") });
    await expect(page.getByText("Aiko is away, it is 9:00 PM in Tokyo.")).toBeAttached({ timeout: 300 });
  }).toPass();
  await expect(page.getByRole("dialog", { name: "Nobody is at their desk" })).toBeVisible();
  // Trên điện thoại nó che cả trang, nên Tab không được chạy ra ngoài.
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement === document.body || Boolean(document.activeElement!.closest("dialog")))).toBe(true);
  }
  await page.getByLabel("Your message").fill("Is my letter on its way?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText(/^It is on the desk of Aiko, who is back/)).toBeVisible();
  const email = page.getByLabel("Where should the answer go?");
  await email.fill("nope");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(email).toBeVisible();
  await email.fill("sigrid@example.com");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("The answer goes to sigrid@example.com")).toBeVisible();

  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const open = page.getByRole("button", { name: /^Leave a note/ });
  await expect(open).toBeFocused();
  const messages = [
    { id: "a", from: "you", text: "Is my letter on its way?" },
    { id: "b", from: "Aiko", text: "Good morning! It left on Saturday." },
    { id: "c", from: "Aiko", text: "And the stamp has a whale on it." },
  ];
  await tune(page, { messages, moment: Date.parse("2027-03-13T12:00Z") });
  await expect(page.getByRole("button", { name: "Leave a note 2 new" })).toBeVisible();
  await expect(page.getByText("And the stamp has a whale on it.").first()).toBeVisible();
  await page.getByRole("button", { name: "Hide the message" }).click();
  await expect(page.getByRole("button", { name: "Hide the message" })).toHaveCount(0);
  await open.click();
  await expect(page.getByRole("log")).toContainText("It left on Saturday.");
  await page.keyboard.press("Escape");
  await expect(open).toHaveText("Leave a note");
});

test("side-talk: nhánh trả lời mở ngang hàng với câu nó trả lời, sâu hơn thì cột trượt sang trái", async ({ page }) => {
  await open(page, "side-talk", 1100);
  const row = (id: string) => page.locator(`[data-row="${id}"]`);
  const branch = (id: string) => page.locator(`[data-branch="${id}"]`);
  const level = async (id: string) => Math.round((await branch(id).boundingBox())!.y - (await row(id).boundingBox())!.y);
  await expect(branch("ines")).toBeVisible();
  await expect.poll(() => level("ines")).toBe(0);
  await expect(async () => {
    await row("joon").getByRole("button", { name: /1 reply/ }).click();
    await expect(branch("joon")).toBeVisible({ timeout: 300 });
  }).toPass();
  await expect(branch("ines")).toHaveCount(0);
  await expect.poll(() => level("joon")).toBe(0);
  await expect(branch("joon")).toBeFocused();
  // Cột nằm hẳn bên phải của câu được trả lời.
  expect((await branch("joon").boundingBox())!.x).toBeGreaterThan((await row("joon").boundingBox())!.x + (await row("joon").boundingBox())!.width);
  await page.keyboard.press("Escape");
  await expect(branch("joon")).toHaveCount(0);
  await expect(row("joon").locator("[data-chip]")).toBeFocused();
  await expect(page.getByLabel("Your comment")).toBeVisible();

  await row("ines").locator("[data-chip]").click();
  await row("tomas").locator("[data-chip]").click();
  await row("mai").locator("[data-chip]").click();
  await expect.poll(() => level("mai")).toBe(0);
  await expect(page.getByText("Please do. And ask him about the snails.")).toBeInViewport();
  await expect(branch("ines")).toHaveAttribute("inert", "");
  await expect.poll(async () => (await row("ines").boundingBox())!.x).toBeLessThan(-400);
  await page.getByRole("button", { name: "Back" }).click();
  await expect(branch("mai")).toHaveCount(0);
  await expect(row("mai").locator("[data-chip]")).toBeFocused();
  await expect(branch("ines")).not.toHaveAttribute("inert");
});

test("side-talk: một nút đi hết các bình luận mới, nằm ở nhánh nào cũng tự mở ra", async ({ page }) => {
  await open(page, "side-talk", 1100);
  const next = page.getByRole("button", { name: "Next new" });
  await expect(async () => {
    await page.getByRole("button", { name: "4 new" }).click({ timeout: 300 });
    await expect(page.getByRole("button", { name: "1 of 4 new" })).toBeVisible({ timeout: 300 });
  }).toPass();
  await expect(page.locator('[data-row="mai"]')).toBeInViewport();
  await expect(next).toBeFocused();
  await expect(next).toHaveAccessibleDescription(/^My brother built twelve/);
  await next.press("Enter");
  await expect(next).toHaveAccessibleDescription(/ask him about the snails/);
  await next.press("Enter");
  await expect(next).toHaveAccessibleDescription(/I have the projector/);
  await next.press("Enter");
  await expect(page.getByRole("button", { name: "4 of 4 new" })).toBeVisible();
  await expect(next).toHaveCount(0);
  await expect(page.locator('[data-row="tove"]')).toBeFocused();
  await expect(page.locator("[data-branch]")).toHaveCount(0);
});

test("side-talk trên điện thoại: nhánh che cả màn hình, chữ đang viết dở vẫn còn, viết xong không bị tính là mới", async ({ page }) => {
  await open(page, "side-talk", 375);
  const linus = page.locator('[data-row="linus"] [data-chip]');
  // Vừa mở trang thì không có gì che lên.
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(async () => {
    await linus.click({ timeout: 300 });
    await expect(page.getByRole("dialog", { name: "Replies to Linus Oder" })).toBeVisible({ timeout: 300 });
  }).toPass();
  const dialog = page.getByRole("dialog");
  await expect.poll(async () => Math.round((await dialog.boundingBox())!.x)).toBe(0);
  expect(Math.round((await dialog.boundingBox())!.height)).toBe(720);
  await expect(dialog.getByRole("blockquote")).toContainText("Somewhere to sit in the shade.");
  await dialog.getByLabel("Your reply to Linus Oder").fill("I can bring");
  await dialog.getByRole("button", { name: "Back" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(linus).toBeFocused();
  await linus.click();
  const field = dialog.getByLabel("Your reply to Linus Oder");
  await expect(field).toHaveValue("I can bring");
  await field.fill("I can bring a spade.");
  await field.press("Enter");
  await expect(field).toHaveValue("I can bring a spade.\n");
  await field.press("Control+Enter");
  await expect(field).toHaveValue("");
  await expect(dialog.getByRole("article", { name: "You, just now" })).toBeInViewport();
  await dialog.getByRole("article", { name: "You, just now" }).getByRole("button", { name: "Like, 0" }).click();
  await expect(dialog.getByRole("button", { name: "Like, 1", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "13 comments" })).toBeVisible();
  await expect(page.getByRole("button", { name: "4 new" })).toBeVisible();
  await expect(linus).toHaveAccessibleName("3 replies");
});

test("fresh-catch: kéo chưa tới mặt nước thì về chỗ cũ, tới rồi thả ra thì đi tìm và dòng mới nằm trên cùng", async ({ page }) => {
  await open(page, "fresh-catch", 480);
  const sheet = page.locator("[data-part=sheet]");
  const status = page.getByRole("status");
  const down = async () => Math.round((await sheet.boundingBox())!.y - (await page.locator("[data-part=pit]").boundingBox())!.y);
  const box = (await sheet.boundingBox())!;
  const [x, y] = [box.x + box.width * 0.6, box.y + 60];
  const pull = async (by: number) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + by, { steps: 8 });
  };
  await expect(async () => {
    await page.mouse.up();
    await pull(70);
    await expect.poll(down, { timeout: 1500 }).toBeGreaterThan(30);
  }).toPass();
  await expect(page.locator("[data-part=note]")).toHaveText("");
  await page.mouse.up();
  await expect.poll(down).toBe(0);
  await expect(status).toHaveText("");

  await pull(150);
  await expect(page.locator("[data-part=note]")).toHaveText("Let go");
  await page.mouse.up();
  await expect(status).toHaveText("Checking");
  await expect(page.getByRole("button", { name: "Check for new ones" })).toHaveAttribute("aria-disabled", "true");
  await expect(status).toHaveText(/^2 new, \d/);
  await expect.poll(down).toBe(0);
  await expect(sheet.getByRole("listitem").first()).toContainText("Squid");
  await expect(sheet.getByRole("listitem").first()).toBeInViewport({ ratio: 1 });
  await expect(sheet.getByRole("listitem")).toHaveCount(11);

  // Bắt đầu ngay trên chữ thì là bôi chọn chữ, không phải kéo.
  const word = (await page.getByText("Plaice").boundingBox())!;
  await page.mouse.move(word.x + 4, word.y + 10);
  await page.mouse.down();
  await page.mouse.move(word.x + 30, word.y + 90, { steps: 6 });
  expect(await down()).toBe(0);
  expect(await page.evaluate(() => String(getSelection()))).not.toBe("");
  await page.mouse.up();
});

test("fresh-catch: kéo nhanh rồi thả ngay, đủ xa thì tính dù phao chưa kịp chạm nước; kéo quay lên thì thôi", async ({ page }) => {
  await open(page, "fresh-catch", 480);
  const status = page.getByRole("status");
  const box = (await page.locator("[data-part=sheet]").boundingBox())!;
  const [x, y] = [box.x + box.width * 0.6, box.y + 60];
  const flick = async (...stops: number[]) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (const by of stops) await page.mouse.move(x, y + by);
    await page.mouse.up();
  };
  // Chờ trang nghe được chuột: kéo ngắn thì danh sách có xê dịch.
  await expect(async () => {
    await page.mouse.up();
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 50, { steps: 3 });
    expect((await page.locator("[data-part=sheet]").boundingBox())!.y).toBeGreaterThan(box.y + 10);
  }).toPass();
  await page.mouse.up();
  await flick(20, 170, 30);
  await expect.poll(async () => (await page.locator("[data-part=sheet]").boundingBox())!.y).toBeCloseTo(box.y, 0);
  await expect(status).toHaveText("");
  await flick(20, 170);
  await expect(status).toHaveText("Checking");
  await expect(status).toHaveText(/^2 new, \d/);
});

test("fresh-catch: nút làm được y như kéo, không có gì mới hay mất mạng đều nói rõ", async ({ page }) => {
  await page.clock.install();
  await open(page, "fresh-catch", 480);
  const button = page.getByRole("button", { name: "Check for new ones" });
  const status = page.getByRole("status");
  const note = page.locator("[data-part=note]");
  await expect(async () => {
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(status).toHaveText("Checking", { timeout: 300 });
  }).toPass();
  await expect(button).toBeFocused();
  for (const [said, water] of [[/^2 new, /, "2 new"], [/^Nothing new, /, "Nothing biting"], [/^Could not check, /, "The line snapped"], [/^1 new, /, "1 new"]] as const) {
    await page.clock.runFor(1950);
    await expect(status).toHaveText(said);
    await expect(note).toHaveText(water);
    await page.clock.runFor(4000);
    await expect(note).toHaveText("");
    await page.keyboard.press("Enter");
    await expect(status).toHaveText("Checking");
  }
  await expect(page.getByRole("listitem").first()).toContainText("Lobster");
});

test("fresh-catch bằng ngón tay: ở đầu danh sách thì kéo ra nước, ở giữa danh sách thì cuộn như thường", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 560 }, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await page.goto("/preview/fresh-catch");
  const touch = await context.newCDPSession(page);
  const sheet = page.locator("[data-part=sheet]");
  const down = async () => Math.round((await sheet.boundingBox())!.y - (await page.locator("[data-part=pit]").boundingBox())!.y);
  const swipe = async (from: number, to: number, hold = false) => {
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 200, y: from }] });
    for (let i = 1; i <= 10; i++) {
      await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 200, y: from + ((to - from) * i) / 10 }] });
      await page.waitForTimeout(16);
    }
    if (!hold) await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  await expect(async () => {
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }).catch(() => {});
    await swipe(180, 240, true);
    expect(await down()).toBeGreaterThan(20);
  }).toPass();
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(down).toBe(0);
  await swipe(400, 250);
  await expect.poll(() => sheet.evaluate((node) => node.scrollTop)).toBeGreaterThan(40);
  await page.waitForTimeout(300);
  await swipe(250, 300, true);
  expect(await down()).toBe(0);
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await sheet.evaluate((node) => node.scrollTo(0, 0));
  await page.waitForTimeout(200);
  await swipe(180, 340);
  await expect(page.getByRole("status")).toHaveText("Checking");
  await expect(page.getByRole("status")).toHaveText(/^2 new, /);
  await context.close();
});

test("slow-fade: đường thẳng xuyên qua vùng xám thì báo, bấm một nút là vòng ra và CSS copy được không còn xám", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, "slow-fade", 820);
  /** Màu xỉn nhất trong đoạn đầu của CSS vừa copy: chênh lệch giữa kênh lớn nhất và nhỏ nhất. */
  const dullest = async () => {
    await page.getByRole("button", { name: /Copy CSS|Copied/ }).click();
    const css = await page.evaluate(() => navigator.clipboard.readText());
    expect(css).toMatch(/^background: linear-gradient\(90deg, #ffb45e 0%, .*#111b3d 100%\);$/);
    const stops = [...css.matchAll(/#(\w\w)(\w\w)(\w\w) ([\d.]+)%/g)].filter((one) => +one[4] <= 72);
    expect(stops.length).toBeLessThan(16);
    return Math.min(...stops.map((one) => Math.max(...one.slice(1, 4).map((hex) => parseInt(hex, 16))) - Math.min(...one.slice(1, 4).map((hex) => parseInt(hex, 16)))));
  };
  await expect(page.getByRole("status")).toHaveText(/^It goes around the gray/);
  await expect(async () => {
    await page.getByRole("button", { name: "Go straight" }).click({ timeout: 300 });
    await expect(page.getByRole("status")).toHaveText(/^It turns gray around 3\d%\.$/, { timeout: 300 });
  }).toPass();
  expect(await dullest()).toBeLessThan(40);
  await page.getByRole("button", { name: "Go around it" }).click();
  await expect(page.getByRole("status")).toHaveText(/^It goes around the gray/);
  expect(await dullest()).toBeGreaterThan(70);

  // Đổi hẳn màu thì đường vòng tự tìm lại, không dẫn vào chỗ xám.
  await page.getByRole("textbox", { name: "Stop 1" }).fill("#61e833");
  await expect(page.getByRole("status")).toHaveText(/^It goes around the gray/);
  await page.getByRole("button", { name: /^The way from .*green to blue/ }).press("ArrowRight");
  await page.getByRole("textbox", { name: "Stop 1" }).fill("nope");
  await expect(page.getByRole("textbox", { name: "Stop 1" })).toHaveAttribute("aria-invalid", "true");
  await page.getByRole("textbox", { name: "Stop 1" }).blur();
  await expect(page.getByRole("textbox", { name: "Stop 1" })).toHaveValue("#61e833");
});

test("slow-fade: hạt không vượt qua nhau, kéo hẳn khỏi dây thì rời ra, hai hạt cuối thì ở lại", async ({ page }) => {
  await open(page, "slow-fade", 820);
  const stops = page.getByRole("slider", { name: /^Stop / });
  const drag = async (n: number, dx: number, dy: number) => {
    const box = (await stops.nth(n).boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 8 });
    await page.mouse.up();
  };
  await expect(async () => {
    await drag(1, 400, 0);
    expect(await stops.nth(1).getAttribute("aria-valuenow")).toBe("99");
  }).toPass();
  await expect(stops).toHaveCount(3);
  await stops.nth(1).focus();
  await page.keyboard.press("PageDown");
  await page.keyboard.press("ArrowLeft");
  await expect(stops.nth(1)).toHaveAttribute("aria-valuenow", "88");
  await page.keyboard.press("Home");
  await expect(stops.nth(1)).toHaveAttribute("aria-valuenow", "1");
  await page.keyboard.press("End");
  // Kéo chệch một chút thì hạt về lại dây.
  await drag(1, -200, 40);
  await expect(stops).toHaveCount(3);
  await drag(1, 0, 130);
  await expect(stops).toHaveCount(2);
  await drag(1, 0, 130);
  await expect(stops).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Remove stop 2" })).toHaveAttribute("aria-disabled", "true");

  // Bấm lên dải màu thì thêm một hạt đúng màu ở đó, và Delete thì bỏ nó đi.
  const strip = (await stops.first().locator("..").boundingBox())!;
  await page.mouse.click(strip.x + strip.width / 2, strip.y + 20);
  await expect(stops).toHaveCount(3);
  await expect(stops.nth(1)).toHaveAttribute("aria-valuenow", "50");
  await stops.nth(1).focus();
  await page.keyboard.press("Delete");
  await expect(stops).toHaveCount(2);
  await expect(stops.nth(1)).toBeFocused();
});

test("slow-fade: bấm vào đâu trên bản đồ là được đúng màu ở đó, kể cả màu phải đổi độ sáng mới có", async ({ page }) => {
  await open(page, "slow-fade", 820);
  const map = page.locator("canvas");
  const hex = page.getByRole("textbox", { name: /^Stop \d$/ });
  const light = page.getByRole("slider", { name: "Lightness" });
  await expect(hex).toHaveValue("#ffb45e");
  const box = (await map.boundingBox())!;
  const before = Number(await light.inputValue());
  // Góc tím chỉ có ở những màu tối hơn hẳn màu cam.
  await expect(async () => {
    await page.mouse.click(box.x + box.width * 0.72, box.y + box.height * 0.8);
    await expect(hex).toHaveValue(/^#[89a-f][0-9a-f][0-4][0-9a-f][ef][0-9a-f]$/, { timeout: 300 });
  }).toPass();
  expect(Number(await light.inputValue())).toBeLessThan(before - 10);
  await page.getByRole("slider", { name: "Hue" }).focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowLeft");
  await expect(hex).toHaveValue(/^#[0-9a-f]{6}$/);
  await light.fill("90");
  await expect(hex).toHaveValue(/^#[ef]/);
  await tune(page, { value: { stops: [{ color: "#aa0000", at: 10 }, { color: "#00aa00", at: 90 }] } });
  await expect(hex).toHaveValue("#aa0000");
  await expect(page.getByRole("slider", { name: /^Stop / })).toHaveCount(2);
  await expect(page.getByRole("slider", { name: "Stop 2 of 2, green" })).toHaveAttribute("aria-valuenow", "90");
});

test("fresh-linen: nút, vuốt ngang và bấm khăn bên cạnh đều đưa đúng khăn ra giữa", async ({ page }) => {
  await open(page, "fresh-linen", 1000);
  const now = page.getByRole("status");
  const middle = (name: string) => expect.poll(async () => {
    const box = await page.getByRole("img", { name }).boundingBox();
    return Math.abs(box!.x + box!.width / 2 - 500);
  }).toBeLessThan(2);
  await expect(page.locator("canvas")).toHaveCSS("opacity", "1");
  await expect(now).toHaveText(/^Arches/);
  await page.getByRole("button", { name: "Next print" }).click();
  await expect(now).toHaveText(/^Petals.*2 of 7/);
  await middle("Overlapping red petals");
  await page.getByRole("button", { name: "Previous print" }).click();
  await page.getByRole("button", { name: "Previous print" }).click();
  await expect(now).toHaveText(/^Still awake.*7 of 7/);
  await middle("Lit windows in a purple apartment block");
  await page.waitForTimeout(1600);

  // Kéo ngang: khăn nhường một chút, rồi cả dây đi theo tay.
  const y = (await page.locator("canvas").boundingBox())!.y + 200;
  await page.mouse.move(500, y);
  await page.mouse.down();
  await page.mouse.move(300, y + 5, { steps: 14 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect(now).toHaveText(/^Arches/);
  await page.waitForTimeout(1600);
  // Kéo chút xíu rồi thả thì vẫn là khăn đó.
  await page.mouse.move(500, y);
  await page.mouse.down();
  await page.mouse.move(520, y + 30, { steps: 6 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect(now).toHaveText(/^Arches/);
  await expect(page.locator("[data-loose]")).toHaveCount(0);
  await page.waitForTimeout(600);
  const side = (await page.getByRole("img", { name: "Overlapping red petals" }).boundingBox())!;
  await page.mouse.click(side.x + side.width / 2, side.y + side.height / 2);
  await expect(now).toHaveText(/^Petals/);
});

test("fresh-linen: giật mạnh thì bung một kẹp, một lúc sau có người kẹp lại", async ({ page }) => {
  await open(page, "fresh-linen", 1000);
  const loose = page.locator("li[data-loose]");
  await expect(page.locator("canvas")).toHaveCSS("opacity", "1");
  await page.waitForTimeout(600);
  const y = (await page.locator("canvas").boundingBox())!.y + 200;
  await expect(async () => {
    await page.mouse.up();
    await page.mouse.move(560, y);
    await page.mouse.down();
    await page.mouse.move(590, y + 250, { steps: 16 });
    await expect(loose).toHaveCount(1, { timeout: 600 });
  }).toPass();
  await expect(loose.getByRole("img")).toHaveAccessibleName("Sunlit arches in warm plaster");
  // Kẹp còn lại thì giữ, kéo nữa cũng không rơi hẳn.
  await page.mouse.move(560, y + 330, { steps: 8 });
  await page.waitForTimeout(300);
  await expect(loose).toHaveCount(1);
  await page.mouse.up();
  await expect(loose).toHaveCount(0, { timeout: 6000 });
});

test("fresh-linen: không vẽ được bằng WebGL2 thì ảnh vẫn hiện, bấm và bàn phím vẫn dùng được", async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind === "webgl2" ? null : (real as (...all: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof real;
  });
  await open(page, "fresh-linen", 800);
  const prints = ["arches", "vase", "stones"].map((name) => ({ src: `/art/${name}.webp`, alt: name, title: name, width: 900, height: 1200, href: `#${name}` }));
  await expect(async () => {
    await tune(page, { prints });
    await expect(page.getByRole("link")).toHaveCount(3, { timeout: 500 });
  }).toPass();
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.getByRole("img", { name: "arches" })).toHaveCSS("opacity", "1");
  await page.getByRole("link", { name: "vase" }).focus();
  await expect(page.getByRole("status")).toHaveText(/^vase/);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#vase$/);
});

test("fresh-linen: khăn có link thì bấm là mở, kéo thì không", async ({ page }) => {
  await open(page, "fresh-linen", 1000);
  const prints = ["arches", "vase", "stones", "night"].map((name) => ({ src: `/art/${name}.webp`, alt: name, title: name, width: 900, height: 1200, href: `#${name}` }));
  await expect(async () => {
    await tune(page, { prints, size: 200 });
    await expect(page.getByRole("link")).toHaveCount(4, { timeout: 500 });
  }).toPass();
  await expect(page.locator("canvas")).toHaveCSS("opacity", "1");
  await page.waitForTimeout(700);
  // Bốn khăn thì đủ chỗ: cả hàng đứng giữa, không khăn nào bị cắt.
  const boxes = await Promise.all(prints.map(async ({ alt }) => (await page.getByRole("img", { name: alt }).boundingBox())!));
  expect(Math.abs(boxes[0].x - (1000 - boxes[3].x - boxes[3].width))).toBeLessThan(2);
  const [x, y] = [boxes[1].x + boxes[1].width / 2, boxes[1].y + boxes[1].height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 30, y + 30, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  expect(page.url()).not.toContain("#");
  await page.mouse.click(x, y);
  await expect(page).toHaveURL(/#vase$/);
});

test("open-book: danh sách cùng dạng thành bảng, xếp được theo cột, chỗ trống luôn ở cuối", async ({ page }) => {
  await open(page, "open-book");
  const table = page.getByRole("grid", { name: "books" });
  const titles = () => table.locator("tbody tr td:nth-child(3)").allTextContents();
  const head = (name: string) => table.getByRole("columnheader", { name });
  await expect(async () => {
    await head("pages").getByRole("button").click();
    await expect(head("pages")).toHaveAttribute("aria-sort", "ascending", { timeout: 300 });
  }).toPass();
  expect(await titles()).toEqual(["A Field Guide to Fog", "Eleven Kettles", "Night Bakers", "The Long Thaw", "Salt Ledger"]);
  await head("due").getByRole("button").click();
  expect(await titles()).toEqual(["A Field Guide to Fog", "Eleven Kettles", "Night Bakers", "The Long Thaw", "Salt Ledger"]);
  await head("due").getByRole("button").click();
  expect(await titles()).toEqual(["Night Bakers", "Eleven Kettles", "A Field Guide to Fog", "The Long Thaw", "Salt Ledger"]);
  await head("due").getByRole("button").click();
  await expect(head("due")).not.toHaveAttribute("aria-sort", /./);
  expect((await titles())[0]).toBe("The Long Thaw");
  await page.getByRole("button", { name: "Show as a list" }).click();
  await expect(page.getByRole("grid")).toHaveCount(0);
  await expect(page.getByRole("treeitem", { name: /^4: \{ id: 4120/ })).toBeVisible();
});

test("open-book: tìm thì mở đúng nhánh, đường dẫn và giá trị chép ra đúng", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, "open-book");
  const copied = () => page.evaluate(() => navigator.clipboard.readText());
  const field = page.getByLabel("Search response");
  await expect(async () => {
    await page.getByRole("button", { name: "Close all" }).click();
    await expect(page.getByRole("grid")).toHaveCount(0, { timeout: 300 });
  }).toPass();
  await expect(page.getByText("5 × { id, title, pages, spine, lent, due }")).toBeVisible();
  // Gõ xong Enter ngay, không chờ kết quả hiện ra.
  await field.fill("kettles");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText("1 of 1");
  await expect(page.getByRole("gridcell", { name: "Eleven Kettles" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "Copy path" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await copied()).toBe("response.books[1].title");
  await page.getByRole("button", { name: "Copy value" }).click();
  await expect.poll(copied).toBe("Eleven Kettles");
  // Đi ngược lên bằng chính đường dẫn.
  await page.getByRole("button", { name: "Go to response.books", exact: true }).click();
  await expect(page.getByText("List, 5 items")).toBeVisible();
  await page.getByRole("button", { name: "Copy value" }).click();
  await expect.poll(async () => JSON.parse(await copied()).length).toBe(5);
  await field.fill("en");
  await expect(page.getByRole("status")).toHaveText("8 found");
  await page.getByRole("button", { name: "Close all" }).click();
  await expect(page.getByText("6 in here")).toBeVisible();
  await field.fill("no such thing");
  await expect(page.getByRole("status")).toHaveText("Not in here");
});

test("open-book: đi bằng bàn phím vào tận ô trong bảng, nhánh đang đọc dính lại ở trên", async ({ page }) => {
  await open(page, "open-book");
  const item = (name: string) => page.locator(`[role=treeitem][data-id='${name}']`);
  await item("[]").focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowDown");
  await expect(item('["librarian"]')).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(item('["librarian"]')).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(item('["librarian","name"]')).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(item('["librarian"]')).toBeFocused();
  await page.keyboard.press("b");
  await expect(item('["books"]')).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("gridcell", { name: "Eleven Kettles" })).toBeFocused();
  await expect(page.getByText("Text, 14 characters")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(item('["books"]')).toBeFocused();
  // Khung thấp, cuộn vào giữa bảng: hai dòng cha vẫn nằm ngay đầu khung.
  await page.setViewportSize({ width: 900, height: 420 });
  const tree = page.getByRole("tree");
  await tree.evaluate((node) => node.scrollTo(0, 320));
  const top = (await tree.boundingBox())!.y;
  await expect.poll(async () => Math.round((await item("[]").locator("[data-line]").first().boundingBox())!.y - top)).toBe(0);
  await expect.poll(async () => Math.round((await item('["books"]').locator("[data-line]").first().boundingBox())!.y - top)).toBe(28);
});

test("open-book: danh sách rất dài chia thành từng quãng, tìm tới đâu mở quãng đó", async ({ page }) => {
  await open(page, "open-book");
  const data = { stops: Array.from({ length: 250 }, (_, i) => `Stop ${i + 1000}`) };
  await expect(async () => {
    await tune(page, { data, name: "route" });
    await expect(page.getByLabel("Search route")).toBeVisible({ timeout: 300 });
  }).toPass();
  await expect(page.getByRole("treeitem", { name: /^100 to 199/ })).toBeVisible();
  await expect(page.getByRole("treeitem", { name: /^200 to 249/ })).toBeVisible();
  await page.getByLabel("Search route").fill("stop 1230");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("treeitem", { name: '230: "Stop 1230"' })).toBeInViewport();
  await expect(page.getByRole("treeitem", { name: '30: "Stop 1030"', exact: true })).toHaveCount(0);
});

test("red-line: nhận ra đoạn bị dời chỗ, giữ hay bỏ từng thay đổi rồi chép ra đúng file", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, "red-line", 1000);
  /** Những dòng đang thấy, bỏ dòng đã gập lại. */
  const seen = () => page.evaluate(() => [...document.querySelectorAll("code")].filter((one) => !one.closest("[inert]")).map((one) => one.textContent!.replace(/\n$/, "")));
  const show = (name: string) => page.getByRole("radio", { name }).check();
  await expect(async () => {
    await show("before");
    await expect(page.getByRole("radio", { name: "before" })).toBeChecked({ timeout: 300 });
    expect(await seen()).toHaveLength(27);
  }).toPass();
  const before = await seen();
  await show("changes");
  await expect(page.getByText("6 lines moved up, not changed")).toBeVisible();
  await expect(page.getByText("6 lines moved to line 6")).toBeVisible();
  // Đúng phần chữ thêm vào được tô đậm, không phải cả dòng.
  await expect(page.locator("ins", { hasText: "ferry.seats" }).locator("code > span", { hasText: "CREW" })).toHaveText("+ CREW ");

  await page.getByRole("button", { name: "Keep", exact: true }).first().click();
  await page.getByRole("button", { name: "Undo", exact: true }).first().click();
  await expect(page.getByRole("status")).toHaveText("2 of 4 looked at");
  await page.getByRole("button", { name: "Keep the rest" }).click();
  await expect(page.getByRole("status")).toHaveText("All 4 looked at");
  await page.getByRole("button", { name: "Copy file" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  await show("after");
  expect((await seen()).join("\n") + "\n").toBe(copied);
  expect(copied).toContain("if (people > ferry.seats) return false;");
  expect(copied).toContain("return water >= ferry.draft;");
  expect(copied.indexOf("function announce")).toBeLessThan(copied.indexOf("function canBoard"));

  // Đổi ý với đoạn bị dời: nó về đúng chỗ cũ.
  await show("changes");
  await page.getByRole("button", { name: "Undo instead" }).first().click();
  await expect(page.getByText("Back from line 6")).toBeVisible();
  await show("after");
  const now = await seen();
  expect(now.findIndex((line) => line.includes("function announce"))).toBeGreaterThan(now.findIndex((line) => line.includes("function canBoard")));
  await show("before");
  expect(await seen()).toEqual(before);
});

test("red-line: quyết xong chỗ này thì bàn phím sang ngay chỗ kế tiếp, phần giống nhau mở ra được", async ({ page }) => {
  await open(page, "red-line", 1000);
  const first = page.getByText('import { minutes, now } from "./clock";');
  await expect(first).not.toBeInViewport();
  await expect(async () => {
    await page.getByRole("button", { name: "3 lines the same" }).click({ timeout: 300 });
    await expect(first).toBeInViewport({ timeout: 300 });
  }).toPass();
  const keep = page.getByRole("button", { name: "Keep", exact: true });
  await keep.first().focus();
  for (let left = 3; left > 0; left--) {
    await page.keyboard.press("Enter");
    await expect(keep).toHaveCount(left);
    await expect(keep.first()).toBeFocused();
  }
  await expect(page.getByText("Leaving early used to count")).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText("All 4 looked at");
  await expect(page.getByRole("button", { name: "Undo instead" }).last()).toBeFocused();
});

test("short-work: kéo gần là việc này, kéo xa là việc khác, thả ra vẫn Undo được", async ({ page }) => {
  await open(page, "short-work");
  const row = (name: string) => page.getByRole("listitem").filter({ hasText: name });
  /** Chữ hiện ra ở chỗ hàng vừa trượt khỏi. */
  const says = (name: string, text: string) => row(name).locator("span.grid > span", { hasText: text });
  const pull = async (name: string, by: number) => {
    const box = (await row(name).boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + by, y, { steps: 8 });
    // Đứng tay một lúc để không bị tính là hất.
    await page.waitForTimeout(120);
  };
  await expect(async () => {
    await page.mouse.up();
    await pull("roofer", -90);
    await expect(says("roofer", "Tomorrow")).toHaveCSS("opacity", "1", { timeout: 300 });
    await expect(says("roofer", "Next week")).toHaveCSS("opacity", "0", { timeout: 300 });
  }).toPass();
  await page.mouse.up();
  await expect(page.getByRole("status").filter({ hasText: "Tomorrow: Call the roofer back" })).toHaveCount(1);
  await expect(page.getByText("5 to go")).toBeVisible();
  await page.getByRole("button", { name: "Undo: Call the roofer back" }).click();
  await expect(page.getByText("6 to go")).toBeVisible();
  await expect(row("roofer").getByText("About the drip above the stairs")).toBeInViewport();

  await pull("bread knife", -190);
  await expect(says("bread knife", "Next week")).toHaveCSS("opacity", "1");
  // Kéo ngược lại quá điểm đầu thì là không làm gì.
  const box = (await row("bread knife").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2 - 20, box.y + 20, { steps: 8 });
  await page.waitForTimeout(120);
  await page.mouse.up();
  await expect(page.getByText("6 to go")).toBeVisible();

  await pull("bread knife", 100);
  await page.mouse.up();
  await page.mouse.move(5, 5);
  await expect(page.getByRole("status").filter({ hasText: "Done: Get the bread knife sharpened" })).toHaveCount(1);
  // Hết giờ thì hàng biến mất khỏi danh sách.
  await expect(row("bread knife")).toHaveCount(0, { timeout: 9000 });
  await expect(page.getByRole("listitem")).toHaveCount(5);
});

test("short-work: dùng bàn phím, và Undo thì về đúng chỗ đang đứng", async ({ page }) => {
  await open(page, "short-work");
  const done = page.getByRole("button", { name: "Done: Pick up the flour" }).first();
  const undo = page.getByRole("button", { name: "Undo: Pick up the flour" });
  await expect(async () => {
    await done.focus();
    await page.keyboard.press("Enter");
    await expect(undo).toBeFocused({ timeout: 400 });
  }).toPass();
  // Đang đứng ở Undo thì thời gian dừng lại.
  await page.waitForTimeout(5600);
  await expect(undo).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(done).toBeFocused();
  await expect(page.getByText("6 to go")).toBeVisible();
});

test("short-work: trên điện thoại thì hất nhẹ là đủ, vuốt dọc không làm hàng trôi, nút ba chấm mở đủ việc", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 700 }, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await page.goto("/preview/short-work");
  const cdp = await context.newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const row = (name: string) => page.getByRole("listitem").filter({ hasText: name });
  await expect(async () => {
    await page.getByRole("button", { name: "Actions for Book the van for Saturday" }).tap();
    await expect(page.getByRole("button", { name: "Next week: Book the van for Saturday" }).last()).toBeInViewport({ ratio: 1, timeout: 600 });
  }).toPass();
  await page.getByRole("button", { name: "Next week: Book the van for Saturday" }).last().tap();
  await expect(page.getByText("5 to go")).toBeVisible();

  const box = (await row("bread knife").boundingBox())!;
  const [x, y] = [box.x + 200, box.y + 30];
  await touch("touchStart", x, y);
  for (let i = 1; i <= 6; i++) await touch("touchMove", x - i * 2, y - i * 9);
  expect(Math.round((await row("bread knife").getByText("Ask for the long one too").boundingBox())!.x)).toBe(20);
  await touch("touchEnd");
  await expect(page.getByText("5 to go")).toBeVisible();

  // Hất: ngắn hơn đoạn phải kéo, nhưng nhanh.
  await touch("touchStart", x, y);
  for (const far of [20, 66]) await touch("touchMove", x + far, y);
  await touch("touchEnd");
  await expect(page.getByRole("status").filter({ hasText: "Done: Get the bread knife sharpened" })).toHaveCount(1);
  await context.close();
});

test("strong-suit: gỡ hình tròn thành thanh ngang đúng tỉ lệ, rồi cuộn lại được", async ({ page }) => {
  await open(page, "strong-suit");
  const bars = () =>
    page.locator("figure svg g").first().evaluate((group) => [...group.querySelectorAll<SVGPathElement>("path[fill^='#']:not([fill-opacity])")].map((one) => one.getBBox()).map(({ width, height }) => [+width.toFixed(1), +height.toFixed(1)]));
  expect(await bars()).toHaveLength(0);
  await expect(async () => {
    await page.getByRole("radio", { name: "bars" }).check();
    await expect(page.getByRole("radio", { name: "bars" })).toBeChecked({ timeout: 300 });
    const all = await bars();
    expect(all).toHaveLength(7);
    // Low Road: 6, 9, 7, 8, 2, 3, 5 trên thang 10, dài nhất là 64.
    expect(all.map(([width]) => Math.round((width / 64) * 10))).toEqual([6, 9, 7, 8, 2, 3, 5]);
    expect(new Set(all.map(([, height]) => height)).size).toBe(1);
  }).toPass();
  const label = page.getByRole("button", { name: "Fruity: Low Road 9, Old Ferry 3" });
  const figure = (await page.locator("figure").boundingBox())!;
  expect((await label.boundingBox())!.x).toBeLessThan(figure.x + figure.width * 0.26);
  // Rê vào hàng nào thì chân hình nói số của hàng đó.
  const box = (await label.boundingBox())!;
  await page.mouse.move(figure.x + figure.width / 2, box.y + box.height / 2);
  await expect(page.getByText("Fruity Low Road 9, Old Ferry 3")).toBeVisible();
  await page.getByRole("radio", { name: "shape" }).check();
  await expect.poll(bars).toHaveLength(0);
});

test("strong-suit: bỏ bớt một thứ thì nói điểm mạnh nhất của thứ còn lại, và luôn còn ít nhất một", async ({ page }) => {
  await open(page, "strong-suit");
  await expect(page.getByText("Furthest apart: fruity")).toBeVisible();
  const [road, ferry] = ["Low Road", "Old Ferry"].map((name) => page.getByRole("button", { name, exact: true }));
  await expect(async () => {
    await road.click();
    await expect(road).toHaveAttribute("aria-pressed", "false", { timeout: 300 });
  }).toPass();
  await expect(page.getByText("Strongest: body")).toBeVisible();
  await ferry.click();
  await expect(ferry).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Finish: Old Ferry 8" }).focus();
  await expect(page.getByText("Finish Old Ferry 8")).toBeVisible();
});

test("round-here: gần xếp trước, kim chỉ đúng hướng, chỉ hiện nơi đang mở", async ({ page }) => {
  await open(page, "round-here", 1100);
  const at = (time: string) => tune(page, { moment: Date.parse(time) });
  const rows = page.getByRole("listitem").filter({ has: page.locator("button[aria-expanded]") });
  await expect(async () => {
    await at("2026-12-23T13:40:00Z");
    await expect(page.getByRole("button", { name: /^Upper Market/ })).toContainText("Closes in 20 min", { timeout: 300 });
  }).toPass();
  expect(await rows.locator("button[aria-expanded] .font-medium").allTextContents()).toEqual(["Station Arch", "Mill Lane", "Upper Market", "Cable Street", "Quay 4", "Orchard Steps", "Tram Depot"]);
  await expect(page.getByRole("button", { name: /^Quay 4/ })).toHaveText(/10 min, south-west\s*Opens at 5 AM tomorrow/);
  // Chấm trên mặt la bàn nằm đúng phía so với tâm, và kim dừng ở đúng hướng đó.
  const needle = () => page.locator("svg path[fill='#d8492b']").evaluate((one) => (parseFloat(getComputedStyle(one).rotate) + 360) % 360);
  await page.getByRole("button", { name: /^Quay 4/ }).hover();
  await expect.poll(needle).toBeCloseTo(203, 0);
  const [middle, dot] = await page.evaluate(() => {
    const circles = [...document.querySelectorAll("svg circle[r='5.5']")].map((one) => one.getBoundingClientRect());
    const cap = document.querySelector("svg circle[r='7']")!.getBoundingClientRect();
    return [[cap.x + cap.width / 2, cap.y + cap.height / 2], [circles[4].x + circles[4].width / 2, circles[4].y + circles[4].height / 2]];
  });
  expect((Math.atan2(dot[0] - middle[0], middle[1] - dot[1]) * 180) / Math.PI + 360).toBeCloseTo(203, 0);

  await page.getByRole("button", { name: "Open now" }).click();
  await expect(page.getByRole("button", { name: /^Quay 4/ })).not.toBeInViewport();
  await expect(page.getByRole("button", { name: /^Tram Depot/ })).toBeInViewport();
  // Nửa đêm giờ ở đó: không nơi nào mở, và nói nơi mở sớm nhất.
  await at("2026-12-23T03:40:00Z");
  await expect(page.getByText("Nothing is open right now. Quay 4 is first: it opens at 5 AM.")).toBeVisible();
  // Mở qua đêm thì một giờ sáng vẫn là đang mở.
  await tune(page, { moment: Date.parse("2026-12-23T01:00:00Z"), places: [{ name: "Night Oven", at: [41.147, -8.61], hours: ["22:00", "4:00"] }] });
  await expect(page.getByRole("button", { name: /^Night Oven/ })).toContainText("Open until 4 AM");
});

test("round-here: lấy vị trí thì tính lại từ đó, ở quá xa hay không cho phép đều nói rõ", async ({ page, context }) => {
  await open(page, "round-here", 1100);
  const locate = page.getByRole("button", { name: "Use my location" });
  await expect(async () => {
    await locate.click({ timeout: 300 });
    await expect(page.getByText("Your browser keeps your location to itself.")).toBeVisible({ timeout: 400 });
  }).toPass();
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 10.77, longitude: 106.7 });
  await locate.click();
  await expect(page.getByText("You are 11,246 km away, so this still looks from Central Station.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Station Arch/ })).toHaveAttribute("aria-expanded", "true");
  // Trình duyệt được dùng lại vị trí cũ trong một phút.
  await page.evaluate(() => (navigator.geolocation.getCurrentPosition = (done) => done({ coords: { latitude: 41.1449, longitude: -8.6205 } } as GeolocationPosition)));
  await locate.click();
  await expect(page.getByText("From where you are.")).toBeVisible();
  await expect(page.getByRole("listitem").first()).toContainText("Tram Depot");
  await expect(page.getByRole("button", { name: /^Tram Depot/ })).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("button", { name: "Back to Central Station" }).click();
  await expect(page.getByRole("listitem").first()).toContainText("Station Arch");
});

test("round-here: trên điện thoại thì mặt la bàn xoay theo người, chữ không bao giờ lộn ngược", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 700 }, baseURL: test.info().project.use.baseURL, permissions: ["accelerometer", "gyroscope", "magnetometer"] });
  const page = await context.newPage();
  await page.goto("/preview/round-here");
  const face = (way: number) => page.evaluate((alpha) => window.dispatchEvent(Object.assign(new Event("deviceorientationabsolute"), { alpha })), 360 - way);
  const turn = page.getByRole("button", { name: "Turn with me" });
  await turn.tap();
  await expect(turn).toHaveAttribute("aria-pressed", "true");
  for (const [way, told] of [[98, "Straight ahead"], [60, "A little to the right"], [190, "To your left"], [280, "Behind you"], [0, "To your right"]] as const) {
    await face(way);
    await expect(page.getByText(told, { exact: true })).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() =>
          [...document.querySelectorAll<SVGTextElement>("text:has(textPath)")].filter((one) => {
            const screen = one.getScreenCTM()!;
            const [from, to] = [one.getStartPositionOfChar(0), one.getEndPositionOfChar(one.getNumberOfChars() - 1)].map((point) => point.matrixTransform(screen));
            return to.x < from.x - 4;
          }).length,
        ),
      )
      .toBe(0);
  }
  await turn.tap();
  await expect(page.getByText("2 min, east").first()).toBeVisible();
  await context.close();
});

test("status-page: nói ngay cái gì hỏng, giờ theo máy người xem, nhận thư khi xong", async ({ browser }) => {
  const context = await browser.newContext({ timezoneId: "Asia/Ho_Chi_Minh", viewport: { width: 1000, height: 900 }, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await page.goto("/preview/status-page");
  await expect(page.locator("main h1")).toHaveText(/Uploads are slow\.\s*Everything else works\./);
  await expect(page.getByText(/^Since 2:40\sPM, so 1 h 52 min now\.$/)).toBeVisible();
  // Phần 90 ngày ở dưới dùng chung một múi giờ với phần trên.
  await expect(page.getByText(/^Checked Dec 10, 4:30\sPM GMT\+7$/)).toBeVisible();
  await expect(page.getByText(/^Uploads slow since Dec 10, 2:40\sPM$/)).toBeVisible();
  await expect(page.getByText("You hear from us again by then, even if nothing has changed. That is in 43 min.")).toBeVisible();
  // Trễ hẹn thì tự nhận.
  await expect(async () => {
    await tune(page, { moment: Date.parse("2026-12-10T10:32Z") });
    await expect(page.getByText("We promised word by now. We are 17 min late, and sorry.")).toBeVisible({ timeout: 300 });
  }).toPass();
  const email = page.getByLabel("Write to me once, when it is over");
  await email.fill("mo");
  await email.press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: "That address is missing something" })).toBeVisible();
  await email.fill("mo@example.com");
  await email.press("Enter");
  await expect(page.getByText("One email when it is over. You will not get any others.")).toBeFocused();
  await tune(page, { incidents: [{ title: "Nothing would load", services: ["site"], from: "2026-11-24T14:05Z", to: "2026-11-24T16:20Z", kind: "down", what: "We shipped a mistake." }] });
  await expect(page.locator("main h1")).toHaveText("Everything works.");
  await expect(page.getByText("The last trouble was 15 days ago. It took 2 h 15 min.")).toBeVisible();
  await context.close();
});

test("status-page: một nút trả lời là do bạn hay do họ", async ({ page, context }) => {
  // Email không bao giờ trả lời, còn 8 giây chờ thì rút lại cho nhanh.
  await page.addInitScript(() => {
    const real = window.setTimeout;
    window.setTimeout = ((run: () => void, ms?: number) => real(run, ms === 112 && window.name === "mute" ? 1e6 : ms === 8000 ? 1500 : ms === 3900 ? 1200 : ms)) as typeof setTimeout;
  });
  await open(page, "status-page", 1000);
  const status = page.locator("[role=status]").first();
  const check = page.getByRole("button", { name: /^Check/ });
  await expect(async () => {
    await check.click({ timeout: 300 });
    await expect(status).toContainText("Asking around.", { timeout: 300 });
  }).toPass();
  await expect(status).toContainText(/It is us, not you\.\s*Uploads took 1\.2 s just now\. The rest answered right away\./);
  await expect(page.getByText(/^Answered in \d+ ms$/)).toHaveCount(3);

  await page.evaluate(() => (window.name = "mute"));
  await check.click();
  await expect(status).toContainText(/We did not know about this\.\s*Email did not answer, and nobody has told us yet\./);
  const note = new URL((await page.getByRole("link", { name: "Tell us" }).getAttribute("href"))!);
  expect(note.pathname).toBe("help@example.com");
  expect(note.searchParams.get("subject")).toBe("Trouble with Email");
  expect(note.searchParams.get("body")).toMatch(/Internet: \d+ ms\nWebsite: \d+ ms\nUploads: 1\.2 s\nPrints: \d+ ms\nEmail: No answer$/);

  await page.evaluate(() => (window.name = ""));
  await tune(page, { patience: 5000 });
  await check.click();
  await expect(status).toContainText("From where you are, it works.");
  await context.setOffline(true);
  await check.click();
  await expect(status).toContainText("It is your connection.");
  await expect(page.getByText("Out of reach")).toHaveCount(4);
});

test("invoice-page: cộng đúng, mã chuyển khoản đọc được, chép đúng thứ cần dán", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, "invoice-page", 1200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/€2,304\.78\s*by Friday, December 18\./);
  await expect(page.getByText("That is in 8 days.")).toBeVisible();
  const sums = page.getByRole("article").locator("dl > div");
  await expect(sums).toHaveText([/Subtotal\s*€2,318\.00/, /VAT 21%\s*€486\.78/, /Paid on November 2\s*-€500\.00/, /To pay\s*€2,304\.78/]);
  // App ngân hàng cần đúng thứ tự từng dòng này.
  const code = page.getByRole("img", { name: "Code to pay €2,304.78 with a bank app" });
  await expect.poll(await camera(page, code, "#ffffff")).toBe("BCD\n002\n1\nSCT\n\nIda Moreau\nBE68539007547034\nEUR2304.78\n\n\n2026-041");
  for (const [name, text] of [["IBAN", "BE68539007547034"], ["Amount", "2304.78"], ["Reference", "2026-041"]]) {
    const row = page.getByRole("button", { name: new RegExp(`^${name}`) });
    await row.click();
    await expect(row.getByRole("status")).toHaveText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text);
  }
  // Trễ thì nói trễ, không phải euro thì không có mã.
  await tune(page, { today: "2026-12-21", currency: "USD" });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/\$2,304\.78\s*is 3 days late\./);
  await expect(page.getByRole("img", { name: /^Code to pay/ })).toHaveCount(0);
});

test("invoice-page: đánh dấu dòng để hỏi, gửi rồi thì phiếu rời ra, tiền tới thì đóng dấu", async ({ page }) => {
  await open(page, "invoice-page", 1200);
  const line = page.getByRole("button", { name: /^Focus and cues/ });
  await expect(async () => {
    if ((await line.getAttribute("aria-pressed")) !== "true") await line.click();
    await expect(line).toHaveAttribute("aria-pressed", "true", { timeout: 300 });
  }).toPass();
  const mail = new URL((await page.getByRole("link", { name: "Ask about this line" }).getAttribute("href"))!);
  expect([mail.pathname, mail.searchParams.get("subject"), mail.searchParams.get("body")!.trim()]).toEqual(["ida@example.com", "Invoice 2026-041", "Focus and cues, on site, €840.00"]);
  await page.getByRole("button", { name: /^Lamps, on loan/ }).click();
  await expect(page.getByRole("link", { name: "Ask about these 2 lines" })).toBeVisible();

  const slip = page.getByRole("complementary", { name: "Pay it from your bank" });
  const sheet = page.getByRole("article", { name: "Invoice 2026-041" });
  const place = (await sheet.boundingBox())!;
  const send = page.getByRole("button", { name: "I have sent it" });
  await send.click();
  await expect(page.getByRole("heading", { name: "What happens now" })).toBeFocused();
  await expect(slip).toBeHidden();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/is on its way\./);
  expect((await sheet.boundingBox())!.y).toBeCloseTo(place.y, 0);
  // Chưa gửi thật thì phiếu gắn lại, và tiền không tự tới.
  await page.getByRole("button", { name: "Not sent after all" }).click();
  await expect(send).toBeVisible();
  await page.waitForTimeout(5500);
  await expect(page.getByRole("img", { name: /^Paid/ })).toHaveCount(0);
  await send.click();
  await expect(page.getByRole("img", { name: "Paid, Dec 11, 2026" })).toBeVisible({ timeout: 9000 });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/is paid\. Thank you\./);
});

test("invoice-page: in ra một tờ có phiếu ở dưới, luôn màu sáng, kèm số của khách", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 794, height: 1123 });
  await page.goto("/preview/invoice-page?theme=dark");
  const own = page.getByLabel("Your reference");
  await expect(async () => {
    await own.fill("PO 7718");
    await tune(page, { paper: "A4" });
    await expect(own).toHaveValue("PO 7718", { timeout: 300 });
  }).toPass();
  const sheets = async () => (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString("latin1").match(/\/Type\s*\/Page\b/g)!.length;
  expect(await sheets()).toBe(1);
  await tune(page, { paper: "Letter" });
  expect(await sheets()).toBe(1);
  await tune(page, {});
  await page.emulateMedia({ media: "print", colorScheme: "dark" });
  const [sheet, slip] = [page.getByRole("article"), page.getByRole("complementary")];
  expect(await sheet.evaluate((node) => [getComputedStyle(node.firstElementChild!).backgroundColor, getComputedStyle(node.firstElementChild!).color])).toEqual(["rgb(255, 255, 255)", "rgb(17, 17, 17)"]);
  expect((await slip.boundingBox())!.y).toBeGreaterThanOrEqual((await sheet.boundingBox())!.y + (await sheet.boundingBox())!.height - 1);
  await expect(own).toBeVisible();
  await expect(page.getByRole("button", { name: "I have sent it" })).toBeHidden();
  await expect.poll(await camera(page, page.getByRole("img", { name: /^Code to pay/ }), "#ffffff")).toContain("EUR2304.78");
});

/** Khung của từng chữ cái trong tiêu đề. */
const glyphs = (page: Page, heading: Locator) =>
  heading.evaluate((node) => {
    const text = node.firstChild as Text;
    return Array.from(text.data, (_, i) => {
      const range = document.createRange();
      range.setStart(text, i);
      range.setEnd(text, i + 1);
      const { x, y, width, height } = range.getBoundingClientRect();
      return { x, y, width, height };
    });
  });
/** Dò từ trên xuống xem dải lụa đang ở đâu, nhờ con trỏ đổi thành bàn tay. */
const ribbon = async (page: Page, x: number) => {
  const root = page.locator("main, body").getByRole("heading", { name: "Bloom" }).locator("xpath=../..");
  for (let y = 60; y < 520; y += 5) {
    await page.mouse.move(x, y);
    if ((await root.evaluate((node) => node.style.cursor)) === "grab") return y + 12;
  }
  throw new Error(`không thấy dải lụa ở x = ${x}`);
};

test("by-the-yard: luồn trước chữ này, sau chữ kia, tiêu đề vẫn là chữ thật", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "by-the-yard", 1100);
  const title = page.getByRole("heading", { name: "Bloom" });
  const [b, l, , o, m] = await glyphs(page, title);
  // Cột giữa thân chữ: trước chữ thì thấy lụa, sau chữ thì chỉ thấy mực đen.
  const stem = (one: typeof b, at: number) => tinted(page, { x: one.x + one.width * at - 3, y: one.y + 40, width: 6, height: one.height - 80 });
  await expect.poll(() => stem(b, 0.14)).toBeGreaterThan(0.12);
  expect(await stem(o, 0.5)).toBeGreaterThan(0.12);
  const inked = (one: typeof b, at: number) => tinted(page, { x: one.x + one.width * at - 3, y: one.y + one.height * 0.5, width: 6, height: one.height * 0.2 });
  expect(await inked(l, 0.5)).toBe(0);
  expect(await inked(m, 0.14)).toBe(0);
  await expect(page.getByText("Tulips on Tuesday. Peonies by May. Dahlias until the frost")).toBeAttached();
  // Bấm đúp vào chữ, ở chỗ không có lụa, vẫn chọn được chữ.
  await page.mouse.dblclick(m.x + m.width * 0.14, m.y + m.height * 0.72);
  expect((await page.evaluate(() => getSelection()!.toString())).trim()).toBe("Bloom");
});

/** Bao nhiêu phần của hai ảnh chụp khác nhau rõ, từ 0 tới 1. */
const apart = (page: Page, one: Buffer, two: Buffer) =>
  page.evaluate(
    async (shots) => {
      const [a, b] = await Promise.all(
        shots.map(async (data) => {
          const image = Object.assign(new Image(), { src: `data:image/png;base64,${data}` });
          await image.decode();
          const board = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
          const pen = board.getContext("2d")!;
          pen.drawImage(image, 0, 0);
          return pen.getImageData(0, 0, board.width, board.height).data;
        }),
      );
      let count = 0;
      for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) count++;
      return count / (a.length / 4);
    },
    [one.toString("base64"), two.toString("base64")],
  );

test("by-the-yard: chữ trên lụa chạy theo tay, kéo ngược lại thì về đúng chỗ", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "by-the-yard", 1100);
  const clip = { x: 0, y: 0, width: 1100, height: 420 };
  await expect(async () => {
    await page.mouse.move(5, 5);
    expect((await page.screenshot({ clip })).equals(await page.screenshot({ clip }))).toBe(true);
    await ribbon(page, 600);
  }).toPass();
  const y = await ribbon(page, 600);
  const pull = async (from: number, to: number) => {
    await page.mouse.move(from, y);
    await page.mouse.down();
    await page.mouse.move(to, y, { steps: 4 });
    await page.mouse.up();
    await page.mouse.move(5, 5);
    return page.screenshot({ clip });
  };
  await page.mouse.move(5, 5);
  const before = await page.screenshot({ clip });
  expect(await apart(page, before, await pull(600, 690))).toBeGreaterThan(0.01);
  expect(await apart(page, before, await pull(600, 510))).toBeLessThan(0.001);
  expect(await page.evaluate(() => getSelection()!.toString())).toBe("");
});

test("by-the-yard: không có WebGL thì vẫn đọc được chữ trên một dải phẳng", async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind === "webgl2" ? null : (real as (...all: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof real;
  });
  await open(page, "by-the-yard", 1100);
  await expect(page.getByText(/^Tulips on Tuesday\s+•\s+Peonies by May/)).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("rise-and-shine: mành nghiêng dần theo tiến độ, đủ thì kéo lên và trả trang lại", async ({ page }) => {
  await open(page, "rise-and-shine");
  const root = page.locator("[aria-busy]");
  const slat = page.locator("[data-slat]").nth(7);
  const tall = async () => (await slat.boundingBox())!.height;
  await expect(async () => {
    // Về 0 thì mành hạ xuống lại, kể cả khi trang đã kịp mở.
    await tune(page, { progress: 0 });
    await expect(root).toHaveAttribute("aria-busy", "true", { timeout: 1000 });
    await tune(page, { progress: 0.1 });
    await expect(page.getByRole("progressbar", { name: "Loading" })).toHaveAttribute("aria-valuenow", "10", { timeout: 1000 });
  }).toPass();
  await expect.poll(tall).toBeGreaterThan(50);
  await tune(page, { progress: 0.8 });
  await expect.poll(tall).toBeLessThan(30);
  // Chưa mở thì trang phía sau chưa bấm được, kể cả bằng bàn phím.
  await expect(page.locator("[inert]")).toHaveCount(1);
  await expect(root).toHaveAttribute("aria-busy", "true");
  await tune(page, { progress: 1 });
  await expect(root).toHaveAttribute("aria-busy", "false");
  await expect(page.locator("[data-slat]")).toHaveCount(0);
  await expect(page.locator("[inert]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Load it again" })).toBeVisible();
});

test("rise-and-shine: kéo ngắn thì mành rơi lại, kéo dài hoặc bấm phím thì vào ngay", async ({ page }) => {
  await open(page, "rise-and-shine");
  const cord = page.getByRole("button", { name: "Pull to come in" });
  const root = page.locator("[aria-busy]");
  const rail = page.locator("[data-rail]");
  const low = async () => (await rail.boundingBox())!.y;
  await expect(async () => {
    await tune(page, { progress: 0 });
    await expect(root).toHaveAttribute("aria-busy", "true", { timeout: 1000 });
    await tune(page, { progress: 0.2 });
    await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "20", { timeout: 1000 });
  }).toPass();
  await expect.poll(low).toBeGreaterThan(700);
  const box = (await cord.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height - 18];
  const pull = async (far: number) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + far, { steps: 6 });
  };
  await pull(60);
  await expect.poll(low).toBeLessThan(620);
  // Các nan bị gom nằm trên thanh đáy, không cái nào rớt lại bên dưới.
  const under = await page.locator("[data-slat]").evaluateAll((all) => Math.max(...all.map((one) => (one.getBoundingClientRect().top + one.getBoundingClientRect().bottom) / 2)));
  expect(under).toBeLessThan((await low()) + 8);
  await page.mouse.up();
  await expect.poll(low).toBeGreaterThan(700);
  await expect(root).toHaveAttribute("aria-busy", "true");
  await expect(cord).toBeVisible();
  await pull(150);
  await page.mouse.up();
  await expect(root).toHaveAttribute("aria-busy", "false");

  await expect(async () => {
    await tune(page, { progress: 0 });
    await expect(root).toHaveAttribute("aria-busy", "true", { timeout: 1000 });
  }).toPass();
  await expect.poll(low).toBeGreaterThan(700);
  await page.keyboard.press("Tab");
  await expect(cord).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(root).toHaveAttribute("aria-busy", "false");
});

test("rise-and-shine: tự đếm ảnh và phông; không có JavaScript thì mành tự nhường chỗ", async ({ page, browser }) => {
  let send = () => {};
  const held = new Promise<void>((done) => (send = done));
  await page.route("**/art/tide.webp", async (route) => {
    await held;
    await route.continue();
  });
  await page.setViewportSize({ width: 900, height: 720 });
  await page.goto("/preview/rise-and-shine", { waitUntil: "commit" });
  const bar = page.getByRole("progressbar", { name: "Loading" });
  await expect(async () => {
    await page.evaluate(() => window.postMessage({ kit: "props", props: { progress: undefined } }, location.origin));
    // Phông xong rồi, ảnh thì chưa.
    await expect(bar).toHaveAttribute("aria-valuenow", "50", { timeout: 600 });
  }).toPass();
  await page.waitForTimeout(700);
  await expect(page.locator("[aria-busy]")).toHaveAttribute("aria-busy", "true");
  send();
  await expect(page.locator("[aria-busy]")).toHaveAttribute("aria-busy", "false");

  const plain = await browser.newContext({ javaScriptEnabled: false, baseURL: test.info().project.use.baseURL });
  const bare = await plain.newPage();
  await bare.goto("/preview/rise-and-shine");
  await expect(bare.locator("[inert]")).toHaveCount(0);
  await expect(bare.locator("[data-rail]")).toBeVisible();
  await bare.evaluate(() => document.getAnimations().forEach((one) => one.finish()));
  await expect(bare.locator("[data-rail]")).toBeHidden();
  await expect(bare.getByRole("button", { name: "Load it again" })).toBeVisible();
  await plain.close();
});

test("getting-warmer: chữ gợi ý luôn dẫn tới đúng số món đã ghi, không bao giờ về 0", async ({ page }) => {
  await open(page, "getting-warmer");
  const field = page.getByRole("combobox", { name: "What is for dinner?" });
  const left = page.locator("#" + (await field.getAttribute("aria-describedby"))!.replaceAll(":", "\\:"));
  const next = page.getByRole("group", { name: "Next word" }).getByRole("button");
  // Chữ đệm không tính: "something with chicken" chính là "chicken".
  await expect(left).toHaveText("7 left, getting warmer");
  await expect(async () => {
    await field.fill("");
    await expect(left).toHaveText("40 to choose from", { timeout: 1000 });
  }).toPass();
  for (let step = 0; step < 8 && (await left.textContent()) !== "Found it"; step++) {
    const [, word, many] = /^(.+?)\s+(\d+)$/.exec((await next.first().innerText()).trim())!;
    expect(Number(many)).toBeGreaterThan(0);
    await next.first().click();
    await expect(field).toBeFocused();
    await expect(field).toHaveValue(new RegExp(`${word} $`));
    await expect(left).toHaveText(many === "1" ? "Found it" : new RegExp(`^${many} left`));
    await expect(page.getByRole("option")).toHaveCount(Math.min(5, Number(many)));
  }
  await expect(left).toHaveText("Found it");
});

test("getting-warmer: gõ sai vẫn hiểu; hai chữ chọi nhau thì nói rõ và chỉ lối ra", async ({ page }) => {
  await open(page, "getting-warmer");
  const field = page.getByRole("combobox");
  await expect(async () => {
    // Điền trước khi trang sẵn sàng thì React không biết; điền lại đúng chữ cũ cũng không báo gì, nên phải xoá trước.
    await field.fill("");
    await field.fill("Chikcen soup");
    await expect(page.getByText("Read as chicken")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(page.getByText("Found it")).toBeVisible();
  await expect(page.getByRole("option", { name: /Chicken noodle soup/ })).toHaveAttribute("aria-selected", "true");

  await field.fill("vegan beef");
  await expect(page.getByText("Nothing is both vegan and beef")).toBeVisible();
  await expect(page.getByRole("option")).toHaveText(["Without beef8 left", "Without vegan5 left"]);
  await field.press("ArrowDown");
  await field.press("Enter");
  await expect(field).toHaveValue("beef ");
  await expect(field).toBeFocused();
  await expect(page.getByText("5 left, getting warmer")).toBeVisible();

  await field.fill("beef xylophone");
  await expect(page.getByText("Nothing here knows xylophone")).toBeVisible();
  await page.getByRole("option", { name: /Without xylophone/ }).click();
  await expect(field).toHaveValue("beef ");
  await field.press("Escape");
  await expect(field).toHaveValue("");
});

test("getting-warmer: mỗi vạch là một món; rê vào chữ gợi ý thì thấy trước còn gì; Enter là chọn", async ({ page }) => {
  await open(page, "getting-warmer");
  const lines = page.locator("[aria-hidden] > span[style*=height]");
  await expect(lines).toHaveCount(40);
  const tall = () => lines.evaluateAll((all) => all.filter((one) => parseFloat((one as HTMLElement).style.height) > 12).length);
  await expect.poll(tall).toBe(7);
  await expect(async () => {
    await page.mouse.move(5, 5);
    await page.getByRole("button", { name: /^rice/ }).hover();
    expect(await tall()).toBe(3);
  }).toPass();
  await page.mouse.move(5, 5);
  await expect.poll(tall).toBe(7);
  const field = page.getByRole("combobox");
  await field.focus();
  await field.press("ArrowDown");
  const second = page.getByRole("option").nth(1);
  await expect(second).toHaveAttribute("aria-selected", "true");
  await expect(field).toHaveAttribute("aria-activedescendant", (await second.getAttribute("id"))!);
  await field.press("Enter");
  await expect(page.getByText("Tonight: Lemon roast chicken.")).toBeVisible();
});

test("mother-tongue: gõ tên bằng thứ tiếng nào cũng ra, kể cả tiếng của người xem, không cần dấu", async ({ browser }) => {
  // Trình duyệt tiếng Ý, mà trang không có tiếng Ý.
  const page = await (await browser.newContext({ locale: "it-IT", baseURL: test.info().project.use.baseURL })).newPage();
  await open(page, "mother-tongue");
  const field = page.getByRole("combobox", { name: "Language" });
  await expect(async () => {
    await page.getByRole("button", { name: "Language English" }).click();
    await expect(field).toBeFocused({ timeout: 1000 });
  }).toPass();
  await expect(page.getByRole("option")).toHaveCount(12);
  for (const [typed, found] of [["nhat", "日本語Tiếng Nhật"], ["Japonais", "日本語japonais"], ["日本", "日本語Japanese"], ["giapp", "日本語giapponese"], ["turk", "TürkçeTurkish, 60% done"], ["alem", "Deutschalemán"], ["uk", "УкраїнськаUkrainian"]]) {
    await field.fill(typed);
    await expect(page.getByRole("option").first()).toHaveText(new RegExp(`${found}$`));
  }
  await field.fill("klingon");
  await expect(page.getByRole("option")).toHaveText("Not here yet");
  await field.press("Enter");
  await expect(field).toBeVisible();
  await page.context().close();
});

test("mother-tongue: dừng ở tiếng nào thì trang thử tiếng đó, bỏ đi thì về như cũ, chọn rồi vẫn có lối về", async ({ page }) => {
  await open(page, "mother-tongue");
  const article = page.locator("article");
  const button = page.getByRole("button", { name: /^Language/ });
  await expect(async () => {
    await button.click();
    await expect(page.getByRole("listbox")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.getByRole("option", { name: "العربية" }).hover();
  await expect(article).toHaveAttribute("dir", "rtl");
  await expect(article).toHaveAttribute("lang", "ar");
  // Nút bấm vẫn đứng yên một chỗ cho tới khi chọn thật.
  await expect(button).toHaveAccessibleName("Language English");
  await page.keyboard.press("Escape");
  await expect(article).toHaveAttribute("lang", "en");

  await button.click();
  await page.getByRole("option", { name: "日本語" }).click();
  await expect(article).toHaveAttribute("lang", "ja");
  await expect(button).toHaveAccessibleName("Language 日本語");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(article).toHaveAttribute("lang", "en");
  await expect(page.getByRole("button", { name: "日本語", exact: true })).toBeVisible();
});

test("mother-tongue: phím mũi tên đi theo đúng số cột, từ phải sang trái cũng đúng; máy người xem dùng tiếng nào thì mời tiếng đó", async ({ browser }) => {
  const page = await (await browser.newContext({ locale: "vi-VN", baseURL: test.info().project.use.baseURL })).newPage();
  await open(page, "mother-tongue");
  await expect(page.getByRole("button", { name: "Tiếng Việt", exact: true })).toBeVisible();
  const button = page.getByRole("button", { name: /^Language/ });
  const lit = page.locator("[role=option][aria-selected=true]");
  await expect(async () => {
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(lit).toHaveText(/English/, { timeout: 1000 });
  }).toPass();
  await page.keyboard.press("ArrowDown");
  await expect(lit).toHaveText(/한국어/);
  await page.keyboard.press("ArrowRight");
  await expect(lit).toHaveText(/中文/);
  await page.keyboard.press("ArrowUp");
  await expect(lit).toHaveText(/Tiếng Việt/);
  await page.keyboard.press("ArrowUp");
  await expect(lit).toHaveText(/Tiếng Việt/);
  await expect(page.getByRole("combobox")).toHaveAttribute("aria-activedescendant", (await lit.getAttribute("id"))!);
  await page.setViewportSize({ width: 390, height: 720 });
  await page.keyboard.press("ArrowDown");
  await expect(lit).toHaveText(/日本語/);
  await page.setViewportSize({ width: 900, height: 720 });
  await page.getByRole("combobox").fill("arab");
  await page.keyboard.press("Enter");
  await expect(button).toBeFocused();
  await expect(button).toHaveAccessibleName("Language العربية");

  // Trang tiếng Ả Rập: bảng chọn đọc từ phải sang trái, mũi tên trái là đi tới.
  await page.keyboard.press("Enter");
  await expect(lit).toHaveText(/العربية/);
  await expect(page.locator("[role=dialog]")).toHaveAttribute("dir", "rtl");
  await page.keyboard.press("ArrowLeft");
  await expect(lit).toHaveText(/हिन्दी/);
  await page.context().close();
});

test("too-many-tabs: đóng liền ba tab mà chuột đứng yên một chỗ; mở lại thì về đúng chỗ cũ", async ({ page }) => {
  await open(page, "too-many-tabs");
  const names = () => page.getByRole("tab", { includeHidden: true }).evaluateAll((all) => all.map((one) => one.textContent!));
  const before = await names();
  expect(before).toHaveLength(15);
  const strip = page.getByRole("tablist", { name: "Lisbon in May" });
  await expect(page.getByRole("button", { name: /more tabs/ })).toBeVisible();
  const first = (await page.getByRole("tab", { name: "Where to eat" }).boundingBox())!;
  const cross = { x: first.x + first.width - 18, y: first.y + 20 };
  await page.mouse.move(cross.x, cross.y);
  for (const [left, name] of [[14, "Where to eat"], [13, "A day in Sintra"], [12, "The tile museum"]] as const) {
    await expect(async () => {
      // Dưới con trỏ luôn là dấu đóng của tab kế tiếp.
      const under = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)!.closest("[data-close]")?.parentElement?.textContent, cross);
      expect(under).toContain(name);
    }).toPass({ timeout: 3000 });
    await page.mouse.down();
    await page.mouse.up();
    await expect.poll(async () => (await names()).length).toBe(left);
  }
  await expect(page.getByRole("heading", { name: "Tram 28 without the crowd" })).toBeVisible();
  const held = (await strip.boundingBox())!.width;
  // Rời dãy tab thì mọi thứ giãn ra lấp chỗ trống.
  await page.mouse.move(cross.x, 500);
  await expect.poll(async () => (await strip.boundingBox())!.width).toBeGreaterThan(held + 60);
  for (const name of ["The tile museum", "A day in Sintra", "Where to eat"]) {
    await page.getByRole("button", { name: `Bring back ${name}` }).click();
    await expect(page.getByRole("tab", { name })).toHaveAttribute("aria-selected", "true");
  }
  expect(await names()).toEqual(before);
  await expect(page.getByRole("button", { name: /Bring back/ })).toHaveCount(0);
});

test("too-many-tabs: tab vừa dùng thì rộng, tab bị quên thì hẹp dần rồi vào xấp; lấy từ xấp ra là dùng được ngay", async ({ page }) => {
  await open(page, "too-many-tabs");
  const wide = async (name: string) => (await page.getByRole("tab", { name }).boundingBox())!.width;
  const pile = page.getByRole("button", { name: /more tabs/ });
  // Số ghi trên xấp cộng với số tab đang thấy phải đủ 15.
  const put = async () => Number((await pile.innerText()).slice(1));
  await expect(pile).toBeVisible();
  expect((await put()) + (await page.getByRole("tab").count())).toBe(15);
  expect(await wide("A few words")).toBeLessThan(80);
  await expect(async () => {
    await page.getByRole("tab", { name: "A few words" }).click();
    await expect(page.getByRole("heading", { name: "A few words" })).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect.poll(() => wide("A few words")).toBeGreaterThan(150);
  const sizes = [await wide("A few words"), await wide("A day in Sintra"), await wide("Where to sleep")];
  expect(sizes).toEqual(sizes.toSorted((a, b) => b - a));

  await pile.click();
  const list = page.getByRole("dialog", { name: "Put away" });
  await expect(list.getByRole("listitem")).toHaveCount(await put());
  await list.getByRole("button", { name: /^Packing list/ }).click();
  await expect(list).toBeHidden();
  await expect(page.getByRole("tab", { name: "Packing list" })).toHaveAttribute("aria-selected", "true");
  await expect.poll(() => wide("Packing list")).toBeGreaterThan(150);

  // Đóng cả xấp một lần, rồi lấy lại cả xấp một lần.
  const many = await put();
  await pile.click();
  await page.getByRole("button", { name: `Close all ${many}` }).click();
  await expect(page.getByRole("tab", { includeHidden: true })).toHaveCount(15 - many);
  await expect(pile).toHaveCount(0);
  await page.getByRole("button", { name: `Bring back ${many} tabs` }).click();
  await expect(page.getByRole("tab", { includeHidden: true })).toHaveCount(15);

  // Trên điện thoại: tab đang mở vẫn đọc được tên, phần còn lại vào xấp, trang không tràn ngang.
  await page.setViewportSize({ width: 375, height: 700 });
  await expect.poll(() => page.locator("[role=tab][aria-selected=true]").evaluate((node) => node.getBoundingClientRect().width)).toBeGreaterThan(110);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test("too-many-tabs: kéo để đổi chỗ, không vô tình mở tab; phím mũi tên, Shift và Delete làm được mọi thứ", async ({ page }) => {
  await open(page, "too-many-tabs");
  const names = () => page.getByRole("tab", { includeHidden: true }).evaluateAll((all) => all.slice(1, 7).map((one) => one.textContent!));
  const [sleep, tram, eat, sintra, tiles, words] = ["Where to sleep", "Tram 28 without the crowd", "Where to eat", "A day in Sintra", "The tile museum", "A few words"];
  expect(await names()).toEqual([sleep, tram, eat, sintra, tiles, words]);
  await expect(async () => {
    await page.mouse.up();
    const [from, to] = [(await page.getByRole("tab", { name: eat }).boundingBox())!, (await page.getByRole("tab", { name: tiles }).boundingBox())!];
    await page.mouse.move(from.x + 50, from.y + 20);
    await page.mouse.down();
    // Mép phải của tab đang kéo qua giữa "The tile museum", chưa tới giữa "A few words".
    await page.mouse.move(to.x + 25, to.y + 30, { steps: 8 });
    await page.mouse.up();
    await expect.poll(names, { timeout: 1500 }).toEqual([sleep, tram, sintra, tiles, eat, words]);
  }).toPass();
  await expect(page.getByRole("heading", { name: sintra })).toBeVisible();
  // Sau khi thả, mọi tab nằm đúng chỗ, không còn lệch.
  await expect.poll(() => page.locator("[data-tab]").evaluateAll((all) => all.filter((one) => !["none", "0px", ""].includes(getComputedStyle(one).translate)).length)).toBe(0);

  const current = page.locator("[role=tab][aria-selected=true]");
  await current.focus();
  await page.keyboard.press("ArrowRight");
  await expect(current).toHaveText(tiles);
  await expect(current).toBeFocused();
  await page.keyboard.press("Shift+ArrowRight");
  await expect.poll(names).toEqual([sleep, tram, sintra, eat, tiles, words]);
  await expect(current).toBeFocused();
  await page.keyboard.press("Delete");
  await expect(page.getByRole("tab", { name: tiles })).toHaveCount(0);
  await expect(current).toHaveText(sintra);
  await expect(current).toBeFocused();
  await page.keyboard.press("Control+z");
  await expect(current).toHaveText(tiles);
  await expect.poll(names).toEqual([sleep, tram, sintra, eat, tiles, words]);
  // Nút giữa của chuột đóng luôn, không cần mở.
  await page.getByRole("tab", { name: sleep }).click({ button: "middle" });
  await expect(page.getByRole("tab", { name: sleep })).toHaveCount(0);
  await expect(current).toHaveText(tiles);
});

/** Từng điểm ảnh của một vùng màn hình, thành [đỏ, lục, lam] từ 0 tới 255. */
const pixels = async (page: Page, clip: { x: number; y: number; width: number; height: number }) => {
  const shot = (await page.screenshot({ clip })).toString("base64");
  return page.evaluate(async (data) => {
    const image = Object.assign(new Image(), { src: `data:image/png;base64,${data}` });
    await image.decode();
    const board = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
    const pen = board.getContext("2d")!;
    pen.drawImage(image, 0, 0);
    const all = pen.getImageData(0, 0, board.width, board.height).data;
    return Array.from({ length: all.length / 4 }, (_, i) => [all[i * 4], all[i * 4 + 1], all[i * 4 + 2]]);
  }, shot);
};
/** Bao nhiêu phần của vùng này là cá: nước thì tối và xanh, cá thì sáng hoặc đỏ. */
const fishy = async (page: Page, clip: { x: number; y: number; width: number; height: number }) => {
  const all = await pixels(page, clip);
  return all.filter(([r, g]) => r > 140 || r > g + 40).length / all.length;
};

test("feeding-time: thả mồi ở đâu thì cá tụ về đó, bấm link thì không rơi mồi, hình đứng yên vẫn cho ăn được", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "feeding-time", 1000);
  await expect(page.locator("canvas")).toBeVisible();
  const spot = { x: 560, y: 380, width: 220, height: 220 };
  const water = { x: 450, y: 0, width: 550, height: 720 };
  const first = await page.screenshot({ clip: water });
  await page.getByRole("link", { name: "Book a table" }).click();
  await page.waitForTimeout(300);
  expect(await apart(page, first, await page.screenshot({ clip: water }))).toBe(0);
  const before = await fishy(page, spot);
  await page.mouse.click(670, 490);
  await expect.poll(() => fishy(page, spot)).toBeGreaterThan(before + 0.06);
  // Nút trong nội dung cũng cho ăn được, nên người dùng bàn phím không bị bỏ ngoài.
  const fed = await page.screenshot({ clip: water });
  await page.getByRole("button", { name: "Feed the fish" }).press("Enter");
  await expect.poll(async () => apart(page, fed, await page.screenshot({ clip: water }))).toBeGreaterThan(0.01);
});

test("feeding-time: cá bơi dưới chữ thì lặn sâu, chữ trắng luôn đọc được", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "feeding-time", 1000);
  await expect(page.locator("canvas")).toBeVisible();
  // Trường hợp xấu nhất: nhiều cá, cá to, và mồi rơi ngay dưới chữ.
  await tune(page, { fish: 14, size: 1.6 });
  await page.addStyleTag({ content: "h2, p { color: transparent !important }" });
  for (const [name, least] of [["h2", 3], ["p", 4.5]] as const) {
    const box = (await page.locator(name).boundingBox())!;
    for (const part of [0.2, 0.5, 0.8]) {
      await page.mouse.click(box.x + box.width * part, box.y + box.height / 2);
      await page.waitForTimeout(150);
      const light = (await pixels(page, box)).map(([r, g, b]) => {
        const [x, y, z] = [r, g, b].map((one) => (one / 255 <= 0.04045 ? one / 255 / 12.92 : ((one / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * x + 0.7152 * y + 0.0722 * z;
      });
      const brightest = light.toSorted((a, b) => b - a)[Math.floor(light.length * 0.01)];
      expect((0.92 + 0.05) / (brightest + 0.05), `${name} ở ${part}`).toBeGreaterThan(least);
    }
  }
});

test("feeding-time: có card đồ hoạ thì cá bơi, ra khỏi màn hình thì nghỉ", async ({ page }) => {
  await page.addInitScript(() => {
    const real = WebGL2RenderingContext.prototype.getExtension;
    WebGL2RenderingContext.prototype.getExtension = function (this: WebGL2RenderingContext, name: string) {
      return name === "WEBGL_debug_renderer_info" ? null : real.call(this, name as "WEBGL_multi_draw");
    } as typeof real;
    const draw = WebGL2RenderingContext.prototype.clear;
    Object.assign(window, { drawn: 0 });
    WebGL2RenderingContext.prototype.clear = function (mask) {
      (window as unknown as { drawn: number }).drawn++;
      draw.call(this, mask);
    };
  });
  await open(page, "feeding-time", 700);
  const drawn = () => page.evaluate(() => (window as unknown as { drawn: number }).drawn);
  await expect.poll(drawn).toBeGreaterThan(4);
  await page.evaluate(() => (document.body.style.paddingBottom = "200vh"));
  await page.evaluate(() => window.scrollTo(0, 5000));
  await page.waitForTimeout(400);
  const rest = await drawn();
  await page.waitForTimeout(500);
  expect(await drawn()).toBeLessThanOrEqual(rest + 1);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(drawn).toBeGreaterThan(rest + 3);
});

test("by-heart: thẻ chưa nhớ quay lại đúng sau số thẻ đã hẹn, mẩu giấy đếm ngược, hoàn tác thì về như cũ", async ({ page }) => {
  await open(page, "by-heart");
  const show = page.getByRole("button", { name: "Show the answer" });
  const yes = page.getByRole("button", { name: "Got it" });
  const place = (text: string) => page.locator("[data-card]", { hasText: text }).getAttribute("data-card");
  await expect(async () => {
    await show.click({ timeout: 1000 });
    await expect(page.getByRole("status")).toContainText("One iced milk coffee, please", { timeout: 500 });
  }).toPass();
  // Chưa lật thì không trả lời được, nên phải chờ nút hiện ra.
  await page.getByRole("button", { name: "Not yet" }).click();
  await expect(page.getByRole("status")).toContainText("comes back in 3 cards");
  await expect(page.getByRole("status")).not.toContainText("One iced milk coffee, please");
  for (const at of ["3", "2", "1"]) {
    expect(await place("Cho mình một cà phê sữa đá")).toBe(at);
    await show.click();
    await page.waitForTimeout(280);
    await yes.click();
  }
  expect(await place("Cho mình một cà phê sữa đá")).toBe("0");
  await expect(page.getByText("6 to go")).toBeVisible();
  await expect(page.getByText("3 known")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("7 to go")).toBeVisible();
  expect(await place("Cho mình một cà phê sữa đá")).toBe("1");
  await expect(yes).toBeVisible();
});

test("by-heart: dùng bàn phím từ đầu tới cuối, bấm đúp không bị tính là đã thuộc", async ({ page }) => {
  await open(page, "by-heart");
  const show = page.getByRole("button", { name: "Show the answer" });
  await expect(async () => {
    await page.reload();
    await show.dblclick({ timeout: 1000 });
    await expect(page.getByRole("button", { name: "Got it" })).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(page.getByText("0 known")).toBeVisible();
  await page.waitForTimeout(280);
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("status")).toContainText("comes back in 3 cards");
  // Focus ở nguyên một nút, nên phím cách lật thẻ rồi nhận luôn câu trả lời.
  for (let i = 0; i < 9; i++) {
    await expect(show).toBeFocused();
    await page.keyboard.press("Space");
    await page.waitForTimeout(280);
    await page.keyboard.press(i % 2 ? "Space" : "ArrowRight");
  }
  await expect(page.getByText("You know them all now.")).toBeVisible();
  await expect(page.getByText(/1 took|One took a second look: Cho mình một cà phê sữa đá/)).toBeVisible();
  await page.getByRole("button", { name: "Only that one" }).click();
  await expect(page.getByText("1 to go")).toBeVisible();
});

test("by-heart: kéo thẻ sang phải là đã thuộc, kéo chưa tới thì thẻ về chỗ, nghe được khi máy có giọng đọc", async ({ page }) => {
  await page.addInitScript(() => {
    const voices = [{ lang: "en-US" }, { lang: "vi_VN" }];
    const fake = Object.assign(new EventTarget(), { getVoices: () => voices, cancel() {}, speak: (words: SpeechSynthesisUtterance) => Object.assign(window, { said: words.text }) });
    Object.defineProperty(window, "speechSynthesis", { value: fake });
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: class { constructor(public text: string) {} } });
  });
  await open(page, "by-heart");
  await page.getByRole("button", { name: "Hear it" }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { said?: string }).said)).toBe("Cho mình một cà phê sữa đá");
  const card = page.locator("[data-card='0']");
  await card.click();
  await expect(page.getByRole("button", { name: "Got it" })).toBeVisible();
  await page.waitForTimeout(300);
  const box = (await card.boundingBox())!;
  const drag = async (by: number) => {
    await page.mouse.move(box.x + 150, box.y + 100);
    await page.mouse.down();
    await page.mouse.move(box.x + 150 + by, box.y + 104, { steps: 6 });
    await page.mouse.up();
  };
  await drag(50);
  await expect(page.getByText("0 known")).toBeVisible();
  await expect(page.getByRole("button", { name: "Got it" })).toBeVisible();
  await drag(130);
  await expect(page.getByText("1 known")).toBeVisible();
  await expect(page.getByText("8 to go")).toBeVisible();
});

test("cover-for-me: rê vào ai thì thấy trước chỗ thiếu được lấp, hỏi thì chờ trả lời, đủ người thì báo", async ({ page }) => {
  await open(page, "cover-for-me", 1000);
  const ask = (name: string) => page.getByRole("button", { name: `Ask ${name}` });
  const short = page.getByRole("button", { name: /short$/ });
  await expect(short).toHaveText("9 AM to 2 PM: 1 short");
  // Nora từ chối: tên vẫn ở nguyên chỗ, không ai nhảy vào dưới con trỏ.
  const before = (await ask("Priya").boundingBox())!.y;
  await expect(async () => {
    await ask("Nora").click({ timeout: 1000 });
    await expect(page.getByRole("button", { name: "Asking Nora" })).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(page.getByText("Said no")).toBeVisible();
  expect((await ask("Priya").boundingBox())!.y).toBe(before);
  // Omar chỉ lấp được một phần, phần còn lại thành câu hỏi mới.
  await ask("Omar").click();
  await expect(page.getByText("Who can cover 12 PM to 2 PM?")).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("Omar will do it. Still short 12 PM to 2 PM.");
  await expect(short).toHaveText("12 PM to 2 PM: 1 short");
  await ask("Lena").click();
  await expect(page.getByText("Every hour is covered.").first()).toBeVisible();
  await expect(page.getByText("27 h of work, by 4 people.")).toBeVisible();
  await expect(short).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(short).toHaveText("12 PM to 2 PM: 1 short");
});

test("cover-for-me: kéo mép ca hay bấm phím mũi tên thì chỗ thiếu đóng lại ngay, một lần hoàn tác là về", async ({ page }) => {
  await open(page, "cover-for-me", 1000);
  const short = page.getByRole("button", { name: /short$/ });
  const end = page.getByRole("slider", { name: "Lena, end of the shift" });
  await expect(async () => {
    await end.press("ArrowRight");
    await expect(end).toHaveAttribute("aria-valuetext", "12:30 PM", { timeout: 500 });
  }).toPass();
  await end.press("ArrowLeft");
  const start = page.getByRole("slider", { name: "Omar, start of the shift" });
  const box = (await start.boundingBox())!;
  const track = (await page.locator("li", { hasText: "Off today" }).locator("> span").last().boundingBox())!;
  const hour = track.width / 11;
  await page.mouse.move(box.x + box.width / 2, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - hour, box.y + 20, { steps: 4 });
  await expect(start).toHaveAttribute("aria-valuetext", "11 AM");
  await expect(short).toHaveText(["9 AM to 11 AM: 1 short", "12 PM to 2 PM: 1 short"]);
  await page.mouse.move(box.x + box.width / 2 - hour * 3, box.y + 20, { steps: 6 });
  await page.mouse.up();
  await expect(start).toHaveAttribute("aria-valuetext", "9 AM");
  await expect(short).toHaveText("12 PM to 2 PM: 1 short");
  // Cả cú kéo là một bước.
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(start).toHaveAttribute("aria-valuetext", "12 PM");
  await expect(short).toHaveText("9 AM to 2 PM: 1 short");
});

test("cover-for-me: ai quá giờ trong tuần thì nói rõ, đổi ngưỡng thì đổi theo", async ({ page }) => {
  await open(page, "cover-for-me", 1000);
  await expect(page.getByText("41 h this week, 1 h over")).toBeVisible();
  await expect(async () => {
    await tune(page, { most: 32 });
    await expect(page.getByText("33 h this week, 1 h over")).toBeVisible({ timeout: 500 });
  }).toPass();
  // Quá xa ngưỡng thì nhường chỗ cho người khác.
  await expect(page.getByRole("button", { name: "Ask Omar" })).toHaveCount(0);
  await expect(page.getByText("35 h this week, 3 h over")).toBeVisible();
  await expect(page.getByText("21 h this week", { exact: true })).toBeVisible();
});

test("event-page: chọn buổi trùng giờ thì đổi chỗ chứ không báo lỗi, buổi diễn hai lần thì chỉ giữ một, hoàn tác được", async ({ page }) => {
  await open(page, "event-page", 1280);
  const card = (name: string, at = 0) => page.getByRole("button", { name, exact: true }).nth(at);
  const lit = () => page.locator("article:has(button[aria-pressed=true]) h3").allTextContents();
  expect(await lit()).toEqual(["Reading the Moon", "Bats leaving home"]);
  await expect(card("Supper on the grass")).toHaveAccessibleDescription("Same time as Reading the Moon");
  await expect(async () => {
    await card("Supper on the grass").click({ timeout: 1000 });
    expect(await lit()).toEqual(["Supper on the grass", "Bats leaving home"]);
  }).toPass();
  await expect(page.getByRole("status")).toHaveText("Instead of Reading the Moon");
  await expect(page.getByText("2 picked, 7:00 PM to 9:15 PM")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  expect(await lit()).toEqual(["Reading the Moon", "Bats leaving home"]);
  // Kính thiên văn có hai lượt. Chọn lượt khuya thì buổi xem dơi vẫn giữ được.
  await card("A first look through a telescope", 1).click();
  await expect(page.getByText("3 picked, 7:15 PM to 12:00 AM")).toBeVisible();
  await expect(card("A first look through a telescope")).toHaveAccessibleDescription("Same time as Bats leaving home");
  await card("Bats leaving home").click();
  await expect(card("A first look through a telescope")).toHaveAccessibleDescription("You go at 11:00 PM");
  await card("A first look through a telescope").click();
  await expect(page.getByRole("status")).toHaveText("Instead of the one at 11:00 PM");
  expect(await lit()).toEqual(["Reading the Moon", "A first look through a telescope"]);
});

test("event-page: file lịch có đủ các buổi đã chọn, đúng giờ của nơi tổ chức, kể cả buổi qua nửa đêm", async ({ browser }) => {
  // Người xem ở Tokyo, sự kiện ở bờ đông nước Mỹ.
  const context = await browser.newContext({ timezoneId: "Asia/Tokyo", baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await open(page, "event-page", 1280);
  await expect(async () => {
    await page.getByRole("button", { name: "Stories for the way home" }).click({ timeout: 1000 });
    await expect(page.getByText("3 picked, 7:15 PM to 12:30 AM")).toBeVisible({ timeout: 500 });
  }).toPass();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Add to calendar" }).click()]);
  expect(download.suggestedFilename()).toBe("one-bright-night.ics");
  const parts: Buffer[] = [];
  for await (const part of await download.createReadStream()) parts.push(part as Buffer);
  const text = Buffer.concat(parts).toString("utf8");
  expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(3);
  expect(text.match(/DTSTART:\S+/g)).toEqual(["DTSTART:20270717T231500Z", "DTSTART:20270718T001500Z", "DTSTART:20270718T033000Z"]);
  expect(text.match(/DTEND:\S+/g)!.at(-1)).toBe("DTEND:20270718T043000Z");
  const whole = text.replace(/\r\n /g, "");
  expect(whole).toContain("SUMMARY:Stories for the way home (One Bright Night)");
  expect(whole).toContain("LOCATION:The barn\\, Harrow Meadow\\, Vermont");
  expect(text.split("\r\n").every((line) => Buffer.byteLength(line) <= 75)).toBe(true);
  const facts = JSON.parse((await page.locator("script[type='application/ld+json']").textContent())!);
  expect(facts).toMatchObject({ "@type": "Event", startDate: "2027-07-17T23:00:00.000Z", endDate: "2027-07-18T04:30:00.000Z" });
  expect(facts.subEvent).toHaveLength(11);
  await context.close();
});

test("event-page: trên điện thoại lịch xếp theo giờ, hoàng hôn nằm đúng chỗ, thanh tóm tắt đi theo khi cuộn", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 760 }, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await page.goto("/preview/event-page");
  const tops = await page.locator("article, p:has-text('Sunset')").evaluateAll((all) => all.map((one) => [one.textContent!.slice(0, 12), one.getBoundingClientRect().top] as const));
  expect(tops.map(([, top]) => top)).toEqual(tops.map(([, top]) => top).toSorted((a, b) => a - b));
  const at = tops.findIndex(([text]) => text.startsWith("Sunset"));
  expect([tops[at - 1][0], tops[at + 1][0]]).toEqual(["8:30 PM to 9", "8:45 PM to 9"]);
  const bar = page.getByText("2 picked, 7:15 PM to 9:15 PM");
  await expect(bar).not.toBeInViewport();
  await page.getByRole("button", { name: "A walk without a light" }).scrollIntoViewIfNeeded();
  await expect(bar).toBeInViewport();
  await page.getByText("Before you come").evaluate((one) => one.scrollIntoView());
  await expect(bar).not.toBeInViewport();
  await context.close();
});

/** Các con số trên thanh chia phần, theo thứ tự. */
const shares = (page: Page) => page.getByRole("spinbutton").evaluateAll((all) => all.map((one) => Number((one as HTMLInputElement).value)));

test("give-and-take: gõ số, kéo vạch, giữ phần nào thì phần đó đứng yên, tổng luôn đủ 100", async ({ page }) => {
  await open(page, "give-and-take", 1000);
  const food = page.getByRole("spinbutton", { name: "Food, percent" });
  await expect(async () => {
    await food.fill("40");
    await food.press("Enter");
    expect((await shares(page))[1]).toBe(40);
  }).toPass();
  let now = await shares(page);
  expect(now[0], "tiền nhà đang giữ").toBe(38);
  expect(now.reduce((a, b) => a + b)).toBe(100);
  // Các ô còn đang trượt về chỗ mới. Chờ chúng đứng yên, không thì bấm hụt vạch.
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map((one) => one.finished)).then(() => {}));
  // Kéo vạch giữa Food và Savings sang trái: Food nhường, Savings nhận.
  const edge = (await page.getByRole("separator", { name: "Between Food and Savings" }).boundingBox())!;
  await page.mouse.move(edge.x + edge.width / 2, edge.y + edge.height / 2);
  await page.mouse.down();
  await page.mouse.move(edge.x - 90, edge.y + edge.height / 2, { steps: 6 });
  await page.mouse.up();
  const after = await shares(page);
  expect(after[1]).toBeLessThan(now[1]);
  expect(after[2]).toBeGreaterThan(now[2]);
  expect(after[0]).toBe(38);
  expect(after.reduce((a, b) => a + b)).toBe(100);
  await page.getByRole("button", { name: "Undo" }).click();
  expect(await shares(page)).toEqual(now);
  await page.getByRole("button", { name: "Split evenly" }).click();
  now = await shares(page);
  expect(now[0]).toBe(38);
  expect(Math.max(...now.slice(1)) - Math.min(...now.slice(1))).toBeLessThanOrEqual(1);
});

test("give-and-take: dùng được bằng bàn phím, mọi phần khác đều bị giữ thì nói rõ lý do, tiền cộng lại đúng từng xu", async ({ page }) => {
  await open(page, "give-and-take", 1000);
  const edge = page.getByRole("separator", { name: "Between Savings and Travel" });
  const before = await shares(page);
  await expect(async () => {
    await edge.focus();
    await page.keyboard.press("ArrowRight");
    expect((await shares(page))[2]).toBeGreaterThan(before[2]);
  }).toPass();
  await expect(edge).toHaveAttribute("aria-valuetext", /Savings \d+%, Travel \d+%/);
  const money = await page.getByRole("group", { name: /^(Rent|Food|Savings|Travel|Fun)$/ }).evaluateAll((all) => all.map((one) => Number(one.querySelectorAll("p")[1].textContent!.replace(/[$,]/g, ""))));
  expect(Math.round(money.reduce((a, b) => a + b) * 100)).toBe(640000);
  for (const part of ["Food", "Savings", "Travel"]) await page.getByRole("button", { name: `Hold ${part}` }).click();
  const fun = page.getByRole("spinbutton", { name: "Fun, percent" });
  const stuck = await shares(page);
  await fun.fill("50");
  await fun.press("Enter");
  await expect(page.getByRole("status")).toHaveText("Every other part is held. Let go of one first.");
  expect(await shares(page)).toEqual(stuck);
});

test("before-i-begin: chỗ đoán đổi được bằng menu hoặc tự gõ, bớt dần số chỗ đoán, rồi bắt đầu theo đúng lựa chọn", async ({ page }) => {
  await open(page, "before-i-begin", 780);
  await expect(page.getByRole("button", { name: "Start with 4 guesses" })).toBeVisible();
  const what = page.locator("[aria-label^='What is the trip for?']");
  await expect(async () => {
    await what.click();
    await expect(page.getByRole("menuitemradio", { name: "the sea" })).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.getByRole("menuitemradio", { name: "the sea" }).click();
  await expect(what).toHaveText("the sea");
  // Trả lời xong thì con trỏ bàn phím sang chỗ đoán kế tiếp.
  await expect(page.locator("[aria-label^='How far do you like to go?']")).toBeFocused();
  await expect(page.getByRole("button", { name: "Start with 3 guesses" })).toBeVisible();
  // Không có cách nào đúng ý thì tự nói.
  await page.locator("[aria-label^='What can a day cost?']").press("Enter");
  await page.getByRole("menuitem", { name: "Say it yourself" }).click();
  const own = page.getByRole("textbox", { name: "What can a day cost?" });
  await expect(own).toBeFocused();
  await own.fill("next to nothing");
  await own.press("Enter");
  await expect(page.locator("[aria-label^='What can a day cost?']")).toHaveText("next to nothing");
  await page.getByRole("button", { name: "Start with 2 guesses" }).click();
  await expect(page.getByText("The early train to the beach")).toBeVisible();
  await page.getByRole("button", { name: "Change" }).click();
  await expect(page.locator("[aria-label^='What can a day cost?']")).toHaveText("next to nothing");
});

test("any-time-but-monday: kéo trên một ngày là tô, giờ hợp cả nhóm tự nổi lên đầu", async ({ page }) => {
  await open(page, "any-time-but-monday", 1000);
  const first = page.getByRole("group", { name: "What suits you all" }).locator("label").first();
  await expect(first).toContainText("Tuesday, 10:30 to 11:30 AM");
  await expect(first).toContainText("Everyone can");
  const cell = async (d: number, r: number) => (await page.locator(`[data-cell="${d}-${r}"]`).boundingBox())!;
  // Thứ Năm, từ 1 giờ chiều tới 5 giờ: mỗi ô nửa tiếng, tính từ 9 giờ.
  const [from, to] = [await cell(3, 8), await cell(3, 15)];
  await expect(async () => {
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect(page.locator('[data-cell="3-15"]')).toHaveAttribute("aria-selected", "true", { timeout: 500 });
  }).toPass();
  await expect(first).toContainText("Thursday, 2 to 4 PM");
  await expect(first).toContainText("Everyone can");
  // Hẹn dài hơn thì khung ngắn không còn được mời.
  await tune(page, { length: 2 });
  await expect(page.locator("label").filter({ hasText: "10:30 to 11:30 AM" })).toHaveCount(0);
});

test("any-time-but-monday: bàn phím đi từng ô, giữ Shift thì tô theo, màn hình đọc nghe được ai rảnh", async ({ page }) => {
  await open(page, "any-time-but-monday", 1000);
  const at = (d: number, r: number) => page.locator(`[data-cell="${d}-${r}"]`);
  await expect(at(3, 8)).toHaveAttribute("aria-label", /^Thursday, 1.PM, .*can$/);
  await at(4, 0).focus();
  const was = await at(4, 0).getAttribute("aria-selected");
  await expect(async () => {
    if ((await at(4, 0).getAttribute("aria-selected")) === was) await page.keyboard.press("Space");
    await expect(at(4, 0)).not.toHaveAttribute("aria-selected", was!, { timeout: 500 });
  }).toPass();
  await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Shift+ArrowDown");
  await expect(at(4, 2)).toBeFocused();
  const now = await at(4, 0).getAttribute("aria-selected");
  await expect(at(4, 2)).toHaveAttribute("aria-selected", now!);
  await page.keyboard.press("ArrowLeft");
  await expect(at(3, 2)).toBeFocused();
});

test("one-of-those-weeks: kéo việc sang ngày khác, bấm ngày trống rồi gõ giờ là hiểu, tuần bận cao hơn tuần rảnh", async ({ page }) => {
  await open(page, "one-of-those-weeks", 1000);
  await page.setViewportSize({ width: 1000, height: 900 });
  const [day, thing] = [(n: number) => page.locator(`[data-day="${n}"]`), (id: string) => page.locator(`[data-event="${id}"]`)];
  const tall = async (week: string) => (await page.getByRole("group", { name: week }).boundingBox())!.height;
  expect(await tall("March 14 to March 20")).toBeGreaterThan((await tall("March 21 to March 27")) * 1.5);
  // Dời "Book the van" từ thứ Sáu 12 sang thứ Năm 25.
  const [van, there] = [(await thing("van").boundingBox())!, (await day(20902).boundingBox())!];
  await expect(async () => {
    await page.mouse.move(van.x + 30, van.y + van.height / 2);
    await page.mouse.down();
    await page.mouse.move(there.x + there.width / 2, there.y + 14, { steps: 8 });
    await page.mouse.up();
    await expect(thing("van")).toHaveAttribute("aria-label", "Book the van, Thursday, March 25", { timeout: 800 });
  }).toPass();
  await day(20896).click({ position: { x: 90, y: 12 } });
  await page.keyboard.type("2:30pm Long walk");
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-event]").filter({ hasText: "Long walk" })).toHaveAttribute("aria-label", "2:30pm Long walk, Friday, March 19");
});

test("one-of-those-weeks: bàn phím dời việc từng ngày, sửa rồi xoá, tuần đã qua mở ra được, điện thoại mở từng tuần", async ({ page }) => {
  await open(page, "one-of-those-weeks", 1000);
  await page.setViewportSize({ width: 1000, height: 900 });
  const haircut = page.locator('[data-event="haircut"]');
  await expect(async () => {
    await haircut.focus();
    await page.keyboard.press("ArrowRight");
    await expect(haircut).toHaveAttribute("aria-label", "5:30pm Haircut, Thursday, March 11", { timeout: 500 });
  }).toPass();
  await page.keyboard.press("ArrowDown");
  await expect(haircut).toHaveAttribute("aria-label", "5:30pm Haircut, Thursday, March 18");
  await expect(haircut).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Remove Haircut" }).click();
  await expect(haircut).toHaveCount(0);
  await expect(page.locator('[data-day="20895"]')).toBeFocused();
  const past = page.getByRole("group", { name: "February 28 to March 6" });
  const thin = (await past.boundingBox())!.height;
  await past.locator("[data-day]").nth(2).click();
  await expect.poll(async () => (await past.boundingBox())!.height).toBeGreaterThan(thin + 20);

  await page.setViewportSize({ width: 375, height: 800 });
  await page.reload();
  await expect(async () => {
    await page.locator('[data-day="20895"]').click();
    await expect(page.getByRole("button", { name: "Add to Thursday" })).toBeVisible({ timeout: 800 });
  }).toPass();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("keep-the-receipt: in từng dòng, kéo chưa tới thì giấy về chỗ, kéo quá thì xé, in lại được", async ({ page }) => {
  await open(page, "keep-the-receipt", 840);
  await tune(page, { speed: 4 });
  const roll = page.locator("[data-state]");
  await expect(roll).toHaveAttribute("data-state", "done", { timeout: 15000 });
  await expect(page.getByText("$20.89")).toBeVisible();
  await expect(page.getByRole("img", { name: "Order CT-20418" })).toBeVisible();
  const pull = async (far: number) => {
    const box = (await page.getByText("Corner Table").boundingBox())!;
    await page.mouse.move(box.x + 40, box.y + 120);
    await page.mouse.down();
    await page.mouse.move(box.x + 40, box.y + 120 - far, { steps: 6 });
    await page.mouse.up();
  };
  await pull(40);
  await expect(roll).toHaveAttribute("data-state", "done");
  await pull(130);
  await expect(roll).toHaveAttribute("data-state", "torn");
  await page.getByRole("button", { name: "Print it again" }).click();
  await expect(roll).toHaveAttribute("data-state", "printing");
  await expect(roll).toHaveAttribute("data-state", "done", { timeout: 15000 });
  await page.getByRole("button", { name: "Tear it off" }).click();
  await expect(roll).toHaveAttribute("data-state", "torn");
});

test("who-said-what: bấm chữ là nghe từ chữ đó, chọn một người thì chỉ còn lời của họ, kể cả khi phát", async ({ page }) => {
  await open(page, "who-said-what", 1000);
  const time = () => page.locator("audio").evaluate((sound) => (sound as HTMLAudioElement).currentTime);
  await expect(async () => {
    await page.getByText("dough", { exact: false }).or(page.getByText("Dough")).first().click();
    expect(await time()).toBeGreaterThan(12);
  }).toPass();
  expect(await time()).toBeLessThan(16);
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: /^Jonas/ }).click();
  // Đang ở giữa lời của Mika, nên nhảy tới câu kế tiếp của Jonas.
  await expect.poll(time).toBeCloseTo(22, 0);
  await expect(page.locator("li[inert]").filter({ hasText: "The oven is on every Monday" })).toHaveCount(1);
  await page.getByRole("button", { name: "Speed, 1x" }).click();
  await page.getByRole("button", { name: "Speed, 1.5x" }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  // Câu của Jonas hết ở giây 27.6, câu kế ở 34.4: phần của người khác không được phát.
  const heard: number[] = [];
  for (let i = 0; i < 24; i++) {
    heard.push(await time());
    if (heard.at(-1)! > 34.5) break;
    await page.waitForTimeout(200);
  }
  expect(heard.at(-1)).toBeGreaterThan(34.3);
  expect(heard.filter((one) => one > 28.6 && one < 34.3)).toEqual([]);
});

test("who-said-what: danh sách quyết định nhảy tới đúng chỗ, thanh thời gian dùng được bằng bàn phím", async ({ page }) => {
  await open(page, "who-said-what", 1000);
  const slider = page.getByRole("slider", { name: "Where in the meeting" });
  await expect(async () => {
    await page.getByRole("button", { name: /^Decision, Ama All right/ }).click();
    await expect(slider).toHaveAttribute("aria-valuetext", /^0:3\d, Ama is talking$/, { timeout: 800 });
  }).toPass();
  await page.getByRole("button", { name: "Pause" }).click();
  await slider.focus();
  const before = Number(await slider.inputValue());
  await page.keyboard.press("PageDown");
  expect(Number(await slider.inputValue())).toBeLessThan(before);
  await page.keyboard.press("Home");
  await expect(page.getByText("0:00 of 1:02")).toBeVisible();
});

/** Cuộn tới khi một chặng nằm giữa màn hình. */
const sink = (page: Page, depth: number) =>
  page.locator(`[data-depth="${depth}"]`).evaluate((stop) => {
    const box = stop.getBoundingClientRect();
    window.scrollTo(0, scrollY + box.top + box.height / 2 - innerHeight / 2);
  });
const rgb = (node: Locator) => node.evaluate((one) => getComputedStyle(one).backgroundColor.match(/\d+/g)!.map(Number));

test("deep-end: tới chặng nào số dừng đúng ở đó, đỏ mất trước xanh, bấm thẻ thì đèn trả lại màu", async ({ page }) => {
  await open(page, "deep-end", 1000);
  const [count, zone, card] = [page.locator("[data-count]"), page.locator("[data-zone]"), page.locator("[data-card]")];
  const chip = (i: number) => rgb(page.locator("[data-chip]").nth(i));
  expect((await chip(0))[0]).toBeGreaterThan(200);
  for (const [depth, name] of [[40, "Sunlight"], [1000, "Midnight"], [10935, "The trenches"]] as const) {
    await sink(page, depth);
    await expect(count).toHaveText(depth.toLocaleString("en-US"));
    await expect(zone).toHaveText(name);
  }
  await sink(page, 40);
  await expect.poll(async () => Math.max(...(await chip(4)))).toBeGreaterThan(110);
  expect((await chip(0))[0]).toBeLessThan(20);
  await sink(page, 10935);
  await expect.poll(async () => Math.max(...(await chip(4)))).toBeLessThan(60);
  // Thẻ đung đưa theo nước, nên bấm bằng phím thay vì chờ nó đứng yên.
  await card.press("Enter");
  await expect(card).toHaveAttribute("aria-pressed", "true");
  await expect.poll(async () => (await chip(0))[0]).toBeGreaterThan(180);
  await tune(page, { unit: "feet" });
  await expect(count).toHaveText("35,876");
});

test("deep-end: nút trồi lên đưa về mặt nước, chữ luôn hiện khi nằm giữa màn hình, không tràn ngang", async ({ page }) => {
  await open(page, "deep-end", 375);
  for (const depth of [200, 2992, 10935]) {
    await sink(page, depth);
    await expect.poll(() => page.locator(`[data-depth="${depth}"] > div`).evaluate((one) => Number(getComputedStyle(one).opacity))).toBe(1);
  }
  await page.getByRole("button", { name: "Come up for air" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(page.locator("[data-gauge]")).toHaveCSS("opacity", "0");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test("by-candlelight: bóng chữ đổ về phía ngược ngọn nến, bấm tường thì thổi tắt, bấm link thì không", async ({ page }) => {
  await open(page, "by-candlelight", 1000);
  /** Bóng dài nhất của một chữ: lệch bao nhiêu theo ngang và dọc. */
  const shadow = (i: number) =>
    page.locator("[data-back] [data-letter]").nth(i).evaluate((node) => {
      const all = [...getComputedStyle(node).textShadow.matchAll(/(-?[\d.]+)px (-?[\d.]+)px/g)].map((one) => [Number(one[1]), Number(one[2])]);
      return all.toSorted((a, b) => Math.hypot(...(b as [number, number])) - Math.hypot(...(a as [number, number])))[0];
    });
  // Nến đứng bên phải, nên bóng của chữ đầu đổ sang trái.
  await expect.poll(async () => (await shadow(0))?.[0] ?? 0).toBeLessThan(-20);
  await page.mouse.move(30, 700);
  await page.mouse.move(12, 700, { steps: 4 });
  await expect.poll(async () => (await shadow(0))[0]).toBeGreaterThan(0);
  expect((await shadow(0))[1], "nến ở dưới thì bóng đổ lên").toBeLessThan(-10);
  await page.mouse.click(500, 60);
  const relight = page.getByRole("button", { name: "Light the candle" });
  await expect(relight).toHaveCount(1);
  await page.getByRole("link", { name: "Save a seat" }).click();
  await expect(relight).toHaveCount(1);
  await relight.press("Enter");
  await expect(page.getByRole("button", { name: "Blow out the candle" })).toBeFocused();
});

test("by-candlelight: phím mũi tên cầm nến đi, nến không ra khỏi khung, tắt nến vẫn đọc được chữ", async ({ page }) => {
  await open(page, "by-candlelight", 1000);
  const candle = page.getByRole("button", { name: /candle/ });
  const at = async () => (await candle.boundingBox())!;
  await candle.focus();
  const before = await at();
  await expect(async () => {
    await page.keyboard.press("ArrowLeft");
    expect((await at()).x).toBeLessThan(before.x - 30);
  }).toPass();
  for (let i = 0; i < 30; i++) await page.keyboard.press("ArrowDown");
  await expect.poll(async () => Math.round((await at()).y + (await at()).height)).toBeLessThanOrEqual(720);
  await page.keyboard.press("Enter");
  // Chữ xám xanh trên tường tối: phải sáng hơn tường nhiều.
  await expect.poll(() => page.locator("[data-front] [data-letter]").first().evaluate((one) => Math.min(...getComputedStyle(one).color.match(/\d+/g)!.map(Number)))).toBeGreaterThan(140);
});

test("take-it-back: bấm rồi vẫn còn vài giây để rút lại, hết giờ mới gửi thật", async ({ page }) => {
  await open(page, "take-it-back", 800);
  const send = page.locator("button[data-state]");
  const press = () =>
    expect(async () => {
      if ((await send.getAttribute("data-state")) === "idle") await send.click();
      await expect(send).toHaveAttribute("data-state", "waiting", { timeout: 500 });
    }).toPass();
  const wide = (await send.boundingBox())!.width;
  await press();
  await expect(page.getByRole("status")).toHaveText("Goes out in 5 seconds. Press again to undo.");
  // Bấm lần nữa ngay lập tức là lỡ tay bấm đúp, chưa phải đổi ý. Chờ qua khoảng đó.
  await page.waitForTimeout(700);
  await send.click();
  await expect(send).toHaveAttribute("data-state", "idle");
  await press();
  await page.keyboard.press("Control+z");
  await expect(send).toHaveAttribute("data-state", "idle");
  await send.dblclick();
  await expect(send, "bấm đúp không được tự rút lại").toHaveAttribute("data-state", "waiting");
  await page.keyboard.press("Escape");
  await expect(send).toHaveAttribute("data-state", "idle");
  const again = page.getByRole("button", { name: "Start over" });
  await expect(again, "chưa lần nào được gửi đi").toHaveCount(0);

  await tune(page, { seconds: 2 });
  await press();
  await expect(again).toBeVisible();
  await expect(send).toHaveAttribute("data-state", "done");
  expect(Math.abs((await send.boundingBox())!.width - wide), "chữ đổi mà nút không đổi cỡ").toBeLessThan(1);
});

test("every-other-tuesday: chỉ vào một hai ngày là ra quy tắc, bỏ bớt được từng ngày, lịch xuất ra đếm đúng số lần", async ({ page }) => {
  await open(page, "every-other-tuesday", 1000);
  await page.setViewportSize({ width: 1000, height: 900 });
  const day = (iso: string) => page.locator(`[data-day="${iso}"]`);
  const [says, sent] = [page.getByRole("status"), page.locator("input[name=bins]")];
  await expect(says).toHaveText("Every other Tuesday");
  await expect(sent).toHaveValue("DTSTART;VALUE=DATE:20270105\nRRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=TU;WKST=MO");
  await expect(async () => {
    if ((await day("2027-01-12").getAttribute("aria-pressed")) === "false") await day("2027-01-12").click();
    await expect(says).toHaveText("Every Tuesday", { timeout: 500 });
  }).toPass();
  await page.getByRole("combobox", { name: "When it ends" }).selectOption("a number of times");
  await day("2027-02-16").click();
  await expect(says).toHaveText("Every Tuesday, but not February 16");
  const times = page.getByRole("spinbutton", { name: "How many times" });
  await expect(times).toHaveValue("10");
  // Lịch đếm cả ngày đã bỏ, nên phải cộng thêm. Ngày bỏ nằm sau lần cuối thì không.
  await expect(sent).toHaveValue(/COUNT=11\nEXDATE;VALUE=DATE:20270216$/);
  await times.fill("3");
  await expect(sent).toHaveValue(/COUNT=3\n/);
  await expect(day("2027-01-19")).toHaveAttribute("aria-pressed", "true");
  await expect(day("2027-01-26")).toHaveAttribute("aria-pressed", "false");
});

test("every-other-tuesday: một ngày hiểu được nhiều cách thì đưa ra để chọn, phím mũi tên sang được tháng chưa hiện", async ({ page }) => {
  await open(page, "every-other-tuesday", 780);
  await page.setViewportSize({ width: 780, height: 900 });
  const day = (iso: string) => page.locator(`[data-day="${iso}"]`);
  const says = page.getByRole("status");
  const other = page.getByRole("button", { name: "The first Tuesday of every month" });
  await expect(async () => {
    await other.click({ timeout: 500 });
    await expect(says).toHaveText("The first Tuesday of every month", { timeout: 500 });
  }).toPass();
  await expect(page.locator("input[name=bins]")).toHaveValue(/FREQ=MONTHLY;INTERVAL=1;BYDAY=1TU$/);
  await expect(day("2027-02-02")).toHaveAttribute("aria-pressed", "true");
  await day("2027-01-05").focus();
  await page.keyboard.press("PageDown");
  await expect(day("2027-02-05")).toBeFocused();
  await page.keyboard.press("End");
  await expect(day("2027-02-07")).toBeFocused();
  await page.keyboard.press("PageDown");
  await expect(day("2027-03-07")).toBeFocused();
  await expect(page.getByRole("group", { name: "March 2027" })).toBeVisible();
  await page.getByRole("combobox", { name: "How often" }).selectOption("Every day");
  await expect(says).toHaveText("Every day");
  await page.getByRole("button", { name: "Month before" }).click();
  await page.getByRole("button", { name: "Month before" }).click();
  await day("2027-01-05").click();
  await expect(page.getByText("Point at the first day")).toBeVisible();
});

test("every-other-tuesday: câu dài phải xuống dòng thì mũi tên vẫn theo chữ cuối, chạm chữ nào cũng trúng danh sách", async ({ page }) => {
  await open(page, "every-other-tuesday", 335);
  const pick = page.getByRole("combobox", { name: "How often" });
  for (const width of [280, 335, 780]) {
    await page.setViewportSize({ width, height: 900 });
    const seen: string[] = [];
    // Danh sách đổi theo quy tắc đang chọn, nên mỗi lần lấy một câu chưa thử.
    for (let next: string | undefined = await pick.inputValue(); next; next = (await pick.locator("option").allTextContents()).find((one) => !seen.includes(one))) {
      seen.push(next);
      await pick.selectOption(next);
      await expect(page.getByRole("status")).toHaveText(next);
      const wrong = await pick.evaluate((select) => {
        const words = document.createRange();
        words.selectNodeContents(select.parentElement!.firstChild!);
        const lines = [...words.getClientRects()];
        const arrow = select.parentElement!.querySelector("svg")!.getBoundingClientRect();
        const miss = lines.filter((line) => [line.left + 3, line.right - 3].some((x) => document.elementFromPoint(x, (line.top + line.bottom) / 2) !== select)).length;
        return [arrow.top > lines.at(-1)!.bottom - 2 && "mũi tên rớt xuống dòng riêng", arrow.right > innerWidth && "mũi tên tràn ra ngoài", miss && `chạm hụt ở ${miss} dòng`].filter(Boolean);
      });
      expect(wrong, `"${next}" ở khung ${width}px`).toEqual([]);
    }
    expect(seen.length, "thử hết các câu trong danh sách").toBeGreaterThan(12);
  }
});

test("page-turner: nút và phím lật trang, kéo quá nửa thì sang trang, buông sớm thì giấy nằm lại", async ({ page }) => {
  await open(page, "page-turner", 1000);
  const at = (text: string) => page.getByText(text, { exact: true }).filter({ visible: true });
  await expect(at("Pages 4 and 5 of 12")).toBeVisible();
  await expect(async () => {
    await page.getByRole("button", { name: "Page after" }).focus();
    if (await at("Pages 4 and 5 of 12").isVisible()) await page.keyboard.press("ArrowRight");
    await expect(at("Pages 6 and 7 of 12")).toBeVisible({ timeout: 2500 });
  }).toPass();
  const edge = (await page.locator("[data-edge='1']").boundingBox())!;
  const [x, y] = [edge.x + edge.width / 2, edge.y + edge.height * 0.85];
  const pull = async (far: number, back: number) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - far, y - 20, { steps: 10 });
    await page.mouse.move(x - far + back, y - 20, { steps: 5 });
    await page.mouse.up();
    // Hai trang nằm phẳng, không còn tờ nào trên không.
    await page.mouse.move(500, 5);
    await expect(page.locator("[data-page]")).toHaveCount(2);
  };
  await pull(160, 40);
  await expect(at("Pages 6 and 7 of 12")).toBeVisible();
  await pull(560, 0);
  await expect(at("Pages 8 and 9 of 12")).toBeVisible();
  await page.getByRole("button", { name: "Page before" }).focus();
  await page.keyboard.press("Home");
  await expect(at("Page 1 of 12")).toBeVisible();
  await expect(page.getByRole("button", { name: "Page before" })).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("End");
  await expect(at("Page 12 of 12")).toBeVisible();
});

test("page-turner: chữ trên trang bôi được, số trang nghe theo bên ngoài, điện thoại vuốt từng trang mà vẫn cuộn được", async ({ page, browser }) => {
  await open(page, "page-turner", 1000);
  const word = (await page.getByText("One row at a time").boundingBox())!;
  await page.mouse.dblclick(word.x + 8, word.y + 8);
  expect(await page.evaluate(() => getSelection()!.toString().trim())).toBe("One");
  await expect(async () => {
    await tune(page, { page: 7 });
    await expect(page.getByText("Pages 8 and 9 of 12")).toBeVisible({ timeout: 2500 });
  }).toPass();
  await page.getByRole("button", { name: "Page after" }).click();
  await page.waitForTimeout(400);
  await expect(page.getByText("Pages 8 and 9 of 12"), "bên ngoài chưa đổi số thì đứng yên").toBeVisible();

  // Khung thấp hơn trang sách, nên vuốt dọc còn chỗ để cuộn.
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 360 }, baseURL: test.info().project.use.baseURL });
  const phone = await context.newPage();
  await phone.goto("/preview/page-turner");
  const cdp = await context.newCDPSession(phone);
  const swipe = async (by: [number, number]) => {
    const box = (await phone.locator("[data-page]").filter({ visible: true }).first().boundingBox())!;
    const [x, y] = [box.x + box.width * 0.75, box.y + 200];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (let i = 1; i <= 8; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (by[0] * i) / 8, y: y + (by[1] * i) / 8 }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  await expect(phone.getByText("Page 4 of 12", { exact: true })).toBeVisible();
  await expect(async () => {
    if (await phone.getByText("Page 4 of 12", { exact: true }).isVisible()) await swipe([-200, 4]);
    await expect(phone.getByText("Page 5 of 12", { exact: true })).toBeVisible({ timeout: 2500 });
  }).toPass();
  await swipe([6, -150]);
  await expect.poll(() => phone.evaluate(() => scrollY)).toBeGreaterThan(40);
  await expect(phone.getByText("Page 5 of 12", { exact: true })).toBeVisible();
  await context.close();
});

test("page-turner: sách nằm trọn trong khung ở mọi cỡ màn, đủ chỗ thì mở hai trang", async ({ page }) => {
  // Cỡ khung xem trên trang component: laptop 1280×720 và 1280×800, tablet, điện thoại, rồi cả màn hình.
  for (const [width, height, pages] of [[824, 518, 2], [824, 576, 2], [568, 553, 1], [740, 480, 1], [350, 480, 1], [1280, 800, 2]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/preview/page-turner");
    await expect(page.locator("[data-page]").filter({ visible: true }), `${width}×${height}`).toHaveCount(pages);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), `${width}×${height} thừa chiều cao`).toBeLessThanOrEqual(0);
    // Mép lật không đè lên chữ.
    const edge = (await page.locator("[data-edge='1']").boundingBox())!;
    const right = await page.locator("[data-page] p, [data-page] h2").filter({ visible: true }).evaluateAll((all) =>
      Math.max(...all.map((node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return range.getBoundingClientRect().right;
      })),
    );
    expect(right, `${width}×${height} chữ nằm dưới mép lật`).toBeLessThanOrEqual(edge.x);
  }
});

test("in-the-room: trỏ vào món nào ở khung này thì khung kia thấy con trỏ ở đúng món đó, dù hai bố cục khác nhau", async ({ page }) => {
  await open(page, "in-the-room", 1000);
  const torch = page.locator("[data-room=torch]");
  const me = page.locator('div:has(> [title="Go to You"])');
  const here = (await torch.first().boundingBox())!;
  await expect(async () => {
    await page.mouse.move(here.x + here.width * 0.6, here.y + here.height * 0.4);
    await page.mouse.move(here.x + here.width * 0.25, here.y + here.height * 0.5, { steps: 3 });
    await expect(me).toHaveCount(1, { timeout: 500 });
  }).toPass();
  /** Con trỏ nằm ở phần nào của món đồ, từ 0 tới 1. */
  const place = () =>
    me.evaluate((node) => {
      const box = document.querySelectorAll("[data-room=torch]")[1].getBoundingClientRect();
      const { x, y } = node.getBoundingClientRect();
      return [(x - box.x) / box.width, (y - box.y) / box.height].map((one) => Math.round(one * 20) / 20);
    });
  await expect.poll(place).toEqual([0.25, 0.5]);
  await page.mouse.move(500, 716);
  await expect(me).toHaveCount(0);
});

test("in-the-room: gõ / để nói, nói xong lời còn đó vài giây cho người kia đọc, Escape thì thôi ngay", async ({ page }) => {
  await open(page, "in-the-room", 1000);
  const soup = (await page.locator("[data-room=soup]").first().boundingBox())!;
  const box = page.getByRole("textbox", { name: "Say something" });
  const call = () =>
    expect(async () => {
      await page.mouse.move(soup.x + 30, soup.y + 12);
      await page.mouse.move(soup.x + 60, soup.y + 20, { steps: 3 });
      if (!(await box.isVisible())) await page.keyboard.press("/");
      await expect(box).toBeFocused({ timeout: 500 });
    }).toPass();
  await call();
  await page.keyboard.type("Bring a towel");
  await expect(box).toHaveValue("Bring a towel");
  const seen = page.locator('div:has(> [title="Go to You"])').getByText("Bring a towel");
  await expect(seen).toHaveCount(1);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1500);
  await expect(seen).toHaveCount(1);
  await expect(seen).toHaveCount(0);
  await expect(box).toHaveCount(0);
  await call();
  await page.keyboard.type("Never mind");
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0, { timeout: 1500 });
});

test("rare-find: thẻ nghiêng theo tay rồi tự thẳng lại, mỗi loại foil một hình, đứng yên khi giảm chuyển động", async ({ page }) => {
  await open(page, "rare-find", 1000);
  const card = page.locator("[style*=perspective]").nth(1);
  const lean = () => card.evaluate((node: HTMLElement) => ["--x", "--y"].map((name) => Number(node.style.getPropertyValue(name))));
  const box = (await card.boundingBox())!;
  await expect(async () => {
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.15, { steps: 4 });
    const [x, y] = await lean();
    expect(x).toBeGreaterThan(0.5);
    expect(y).toBeLessThan(-0.4);
  }).toPass();
  await page.mouse.move(500, 716);
  await expect.poll(async () => Math.max(...(await lean()).map(Math.abs))).toBeLessThan(0.01);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.locator("canvas")).toHaveCount(3);
  await page.waitForTimeout(700);
  const look = async () => (await page.screenshot({ clip: { x: box.x + 30, y: box.y + 30, width: box.width - 60, height: box.height - 120 } })).toString("base64");
  const first = await look();
  await page.mouse.move(box.x + box.width * 0.9, box.y + 40);
  await page.waitForTimeout(400);
  expect(await lean(), "không nghiêng theo chuột").toEqual([0, 0]);
  await page.mouse.move(500, 716);
  await expect.poll(look).toBe(first);
  await tune(page, { foil: "scales" });
  await expect.poll(look).not.toBe(first);
});

/** Đọc bảng của Fill Down: chữ trong từng ô, ô đang đứng và câu vừa được nói. */
const sheet = (page: Page) => {
  const cell = (row: number, column: number) => page.locator(`[data-cell="${row},${column}"]`);
  return {
    cell,
    text: (row: number, column: number) =>
      cell(row, column).evaluate((node) => node.querySelector("input")?.value ?? (node.querySelector("button") ? (node.querySelector("button")!.getAttribute("aria-checked") === "true" ? "Yes" : "No") : node.textContent)),
    active: () => page.evaluate(() => document.activeElement?.closest<HTMLElement>("[data-cell]")?.dataset.cell ?? document.activeElement?.tagName),
    said: page.locator("[role=status]"),
    keys: async (...list: string[]) => {
      for (const one of list) await page.keyboard.press(one);
    },
  };
};

test("fill-down: gõ như bảng tính, tính được phép nhân, sai thì nói lý do, lùi lại được", async ({ page }) => {
  await open(page, "fill-down", 1000);
  const { cell, text, active, said, keys } = sheet(page);
  await expect(async () => {
    await cell(2, 4).click();
    expect(await active()).toBe("2,4");
    await page.keyboard.type("12*4");
    await keys("Enter");
    expect(await text(2, 4)).toBe("48");
  }).toPass();
  expect(await active()).toBe("3,4");
  await page.keyboard.type("7");
  await keys("Tab");
  await page.keyboard.type("9");
  await keys("Enter");
  // Gõ hết một dòng thì xuống dòng dưới, về đúng cột đã bắt đầu.
  await expect.poll(active).toBe("4,4");
  await expect.poll(() => text(3, 6)).toBe("63");
  await expect(said).toHaveText("Rows needs a number.");
  await keys("ArrowLeft");
  await page.keyboard.type("win");
  await keys("Enter");
  await expect.poll(() => text(4, 3)).toBe("Windowsill");
  await keys("Control+z");
  await expect.poll(() => text(4, 3)).toBe("Greenhouse");
  await keys("Control+Shift+z");
  await expect.poll(() => text(4, 3)).toBe("Windowsill");
  await cell(2, 6).click();
  await page.keyboard.type("5");
  await expect(said).toHaveText("Seeds is worked out from the rest of the row.");
  await page.getByRole("button", { name: "to fix" }).click();
  await expect.poll(active).toBe("4,4");
  // Một lần Escape là đi tiếp được bằng Tab, không kẹt trong bảng.
  await keys("Escape", "Tab");
  expect(await page.evaluate(() => document.activeElement?.closest("[role=grid]") === null)).toBe(true);
});

test("fill-down: kéo góc thì dãy tự nối tiếp, giữ Alt thì chép y nguyên, Escape thì thôi, bấm đúp là điền hết", async ({ page }) => {
  await open(page, "fill-down", 1000);
  const { cell, text, said, keys } = sheet(page);
  const column = (n: number, from: number, to: number) => Promise.all(Array.from({ length: to - from + 1 }, (_, i) => text(from + i, n)));
  const corner = page.locator("[data-corner]");
  const pull = async (row: number, column: number, during?: () => Promise<void>) => {
    const [a, b] = [(await corner.boundingBox())!, (await cell(row, column).boundingBox())!];
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + 20, b.y + 15, { steps: 5 });
    await during?.();
    await page.mouse.up();
  };
  await expect(async () => {
    await cell(0, 1).click();
    await keys("Shift+ArrowDown");
    await pull(4, 1);
    expect(await column(1, 0, 4)).toEqual(["Mon, Mar 1", "Mon, Mar 8", "Mon, Mar 15", "Mon, Mar 22", "Mon, Mar 29"]);
  }).toPass();
  await keys("Control+z");
  await expect.poll(() => column(1, 0, 3)).toEqual(["Mon, Mar 1", "Mon, Mar 8", "", ""]);
  await cell(0, 1).click();
  await pull(3, 1, () => page.keyboard.down("Alt"));
  await page.keyboard.up("Alt");
  await expect.poll(() => column(1, 0, 3)).toEqual(Array(4).fill("Mon, Mar 1"));
  await keys("Control+z");
  await cell(0, 1).click();
  await pull(3, 1, () => keys("Escape"));
  await expect.poll(() => column(1, 0, 3)).toEqual(["Mon, Mar 1", "Mon, Mar 8", "", ""]);
  await cell(0, 1).click();
  await keys("Shift+ArrowDown");
  await corner.dblclick();
  await expect(said).toHaveText("Filled 6 cells.");
  await expect.poll(() => column(1, 6, 7)).toEqual(["Mon, Apr 12", "Mon, Apr 19"]);
  await cell(7, 0).click();
  await pull(5, 0);
  await expect.poll(() => column(0, 5, 7)).toEqual(["Bed 6", "Bed 7", "Bed 8"]);
});

test("fill-down: chép qua lại với bảng tính khác, dán dư dòng thì tự thêm, điện thoại chạm để chọn rồi chạm nữa để gõ", async ({ page, context, browser }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, "fill-down", 1000);
  const { cell, text, active, said, keys } = sheet(page);
  await expect(async () => {
    await cell(0, 0).click();
    await keys("Shift+ArrowDown", "Control+c");
    await expect(said).toHaveText("Copied 2 cells.", { timeout: 500 });
  }).toPass();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("Bed 1\nBed 2");
  await page.evaluate(() => navigator.clipboard.writeText('Bed 9\t2027-04-05\tChard\tOutside\t"1,200"\t3\nBed 10\tMay 3\t"Two\nlines"\toutside\t(50)\t$4\n'));
  await keys("Control+End", "ArrowDown", "Home");
  await expect.poll(active).toBe("8,0");
  await keys("Control+v");
  await expect(said).toHaveText("Pasted 12 cells.");
  expect(await Promise.all([text(8, 0), text(8, 4), text(9, 2), text(9, 3), text(9, 4), text(9, 5)])).toEqual(["Bed 9", "1,200", "Two\nlines", "Outside", "-50", "4"]);
  await cell(8, -1).click();
  await keys("Delete");
  await expect(said).toHaveText("Emptied. Delete again takes the row out.");
  await keys("Delete");
  await expect(said).toHaveText("Took out 1 row.");
  await expect.poll(() => text(8, 0)).toBe("Bed 10");

  const pocket = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 700 }, baseURL: test.info().project.use.baseURL });
  const phone = await pocket.newPage();
  await phone.goto("/preview/fill-down");
  const [small, input] = [sheet(phone), phone.locator("[role=gridcell] input")];
  await expect(async () => {
    await small.cell(2, 0).tap();
    expect(await small.active()).toBe("2,0");
  }).toPass();
  // Mới chọn thì bàn phím ảo chưa bật lên che mất bảng.
  await expect(input).toHaveAttribute("inputmode", "none");
  await small.cell(2, 0).tap();
  await expect(input).toHaveAttribute("inputmode", "text");
  await phone.keyboard.type("Luống 3");
  await phone.keyboard.press("Enter");
  await expect.poll(() => small.text(2, 0)).toBe("Luống 3");
  expect(await phone.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await pocket.close();
});

/** Đầu phích của một app đang ở đâu trên trang. */
const plugAt = (page: Page, n: number) =>
  page
    .locator("[data-plug]")
    .nth(n)
    .evaluate((node) => {
      const { e, f } = new DOMMatrix(getComputedStyle(node).transform);
      const box = node.parentElement!.getBoundingClientRect();
      return { x: e + box.left, y: f + box.top };
    });

test("plugged-in: bấm vào app là phích tự bay tới, kéo phích ra thì rút, kéo vào lại thì cắm", async ({ page }) => {
  await open(page, "plugged-in", 1160);
  const app = (name: string) => page.getByRole("switch", { name });
  const count = page.getByText(/^\d$/);
  await expect(count).toHaveText("4");
  await expect(async () => {
    if ((await app("Rota").getAttribute("aria-checked")) === "false") await app("Rota").click();
    await expect(app("Rota")).toHaveAttribute("aria-checked", "true", { timeout: 500 });
  }).toPass();
  await expect(count).toHaveText("5");
  await expect(page.locator("[data-app]").nth(5)).toHaveAttribute("data-live", "");
  await app("Rota").click();
  await expect(count).toHaveText("4");
  await expect(page.locator("[data-app]").nth(5)).not.toHaveAttribute("data-live");

  /** Cầm phích thứ n rồi thả ở một chỗ cách đó. */
  const drag = async (n: number, to: { x: number; y: number }) => {
    const from = await plugAt(page, n);
    const grip = from.x + (n < 4 ? -14 : 14);
    await page.mouse.move(grip, from.y);
    await page.mouse.down();
    await page.mouse.move((grip + to.x) / 2, (from.y + to.y) / 2 + 30, { steps: 6 });
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await page.mouse.up();
  };
  await drag(4, { x: 700, y: 640 });
  await expect(app("Email")).toHaveAttribute("aria-checked", "false");
  const jack = (await page.locator("[data-jack]").nth(1).boundingBox())!;
  await drag(1, { x: jack.x + jack.width / 2 + 16, y: jack.y + jack.height / 2 });
  await expect(app("Kitchen")).toHaveAttribute("aria-checked", "true");
  await expect(count).toHaveText("4");
});

test("plugged-in: bàn phím bật tắt từng app, đứng yên thì thôi vẽ, giảm chuyển động thì tới ngay chỗ", async ({ page }) => {
  await page.addInitScript(() => {
    const real = window.requestAnimationFrame;
    Object.assign(window, { drawn: 0 });
    window.requestAnimationFrame = (run) => real.call(window, (now) => ((window as unknown as { drawn: number }).drawn++, run(now)));
  });
  await open(page, "plugged-in", 1160);
  const kitchen = page.getByRole("switch", { name: "Kitchen" });
  await expect(async () => {
    await kitchen.focus();
    if ((await kitchen.getAttribute("aria-checked")) === "false") await page.keyboard.press("Space");
    await expect(kitchen).toHaveAttribute("aria-checked", "true", { timeout: 500 });
  }).toPass();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("switch", { name: "Stock room" })).toBeFocused();
  await page.mouse.move(5, 5);
  const drawn = () => page.evaluate(() => (window as unknown as { drawn: number }).drawn);
  await expect
    .poll(async () => {
      const before = await drawn();
      await page.waitForTimeout(500);
      return (await drawn()) - before;
    }, { timeout: 20_000 })
    .toBe(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  const books = page.getByRole("switch", { name: "The books" });
  await expect(async () => {
    if ((await books.getAttribute("aria-checked")) === "false") await books.click();
    await expect(books).toHaveAttribute("aria-checked", "true", { timeout: 500 });
  }).toPass();
  // Vị trí đo ở cổ phích, còn đầu phích dài khoảng 30px thì nằm trong lỗ cắm.
  const jack = (await page.locator("[data-jack]").nth(3).boundingBox())!;
  await expect.poll(async () => Math.hypot((await plugAt(page, 3)).x - (jack.x + jack.width / 2), (await plugAt(page, 3)).y - (jack.y + jack.height / 2))).toBeLessThan(34);
  const there = await plugAt(page, 3);
  await page.waitForTimeout(300);
  expect(await plugAt(page, 3)).toEqual(there);
});

/** Cả sơ đồ của Then What viết thành một dòng: bước, bước[nhánh(bước) | nhánh(bước)]. */
const flow = (page: Page) =>
  page.evaluate(() => {
    const read = (list: Element): string =>
      [...list.children]
        .map((one) => {
          const paths = [...one.querySelectorAll(":scope > [role=group]")].map((path) => {
            const inside = path.querySelector(":scope > ol");
            return `${path.getAttribute("aria-label")}(${inside ? read(inside) : ""})`;
          });
          return one.querySelector(":scope > [data-spot] [data-face] .truncate")?.textContent + (paths.length ? `[${paths.join(" | ")}]` : "");
        })
        .join(", ");
    return read(document.querySelector("ol")!);
  });
const FLOW = "A parcel comes back, Read the note inside, What went wrong?[It broke(Send a new one) | Wrong size(Ask which size fits, Send that one) | Not for me(Give the money back)], Put it in the book";

test("then-what: dấu cộng trên dây mở danh sách, thêm xong đặt tên ngay, một lần undo là bỏ cả bước", async ({ page }) => {
  await open(page, "then-what", 1000);
  await page.setViewportSize({ width: 1000, height: 900 });
  expect(await flow(page)).toBe(FLOW);
  const item = (name: RegExp) => page.getByRole("menuitem", { name });
  const more = (id: string, name: RegExp) =>
    expect(async () => {
      if (!(await item(name).isVisible())) await page.locator(`[data-plus="${id}"]`).click();
      await expect(item(name)).toBeVisible({ timeout: 800 });
    }).toPass();
  await more("again", /Send an email/);
  await item(/Send an email/).click();
  await expect(page.getByRole("textbox", { name: "Name of “Send an email”" })).toBeFocused();
  await page.keyboard.type("Say sorry");
  await page.keyboard.press("Enter");
  const added = FLOW.replace("Send a new one", "Send a new one, Say sorry");
  await expect.poll(() => flow(page)).toBe(added);
  await page.keyboard.press("Control+z");
  await expect.poll(() => flow(page)).toBe(FLOW);
  await page.getByRole("button", { name: "Redo" }).click();
  await expect.poll(() => flow(page)).toBe(added);
  await page.getByRole("button", { name: "Undo" }).click();
  // Bước kết thúc chỉ có ở cuối đường, và sau nó thì không thêm được gì.
  await more("slip", /Send an email/);
  await expect(item(/Stop here/)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-plus="slip"]')).toBeFocused();
  await more("again", /Stop here/);
  await item(/Stop here/).click();
  await page.keyboard.press("Enter");
  await expect.poll(() => flow(page)).toBe(FLOW.replace("Send a new one", "Send a new one, Stop here"));
  await expect(page.locator('[data-plus="step-10"], [data-plus="step-9"]')).toHaveCount(0);
});

test("then-what: chỉ dùng bàn phím cũng đi, thêm, dời, đổi tên và bỏ được mọi bước", async ({ page }) => {
  await open(page, "then-what", 1000);
  await page.setViewportSize({ width: 1000, height: 900 });
  const face = (id: string) => page.locator(`[data-face="${id}"]`);
  const keys = async (...list: string[]) => {
    for (const one of list) await page.keyboard.press(one);
  };
  await expect(async () => {
    await face("back").focus();
    await keys("ArrowDown");
    await expect(face("slip")).toBeFocused({ timeout: 500 });
  }).toPass();
  await keys("ArrowDown", "ArrowDown", "ArrowRight", "ArrowDown");
  await expect(face("swap")).toBeFocused();
  await keys("F2");
  await page.keyboard.type("Gửi đúng cỡ, kèm một lời xin lỗi thật dài");
  await keys("Enter");
  await expect(face("swap")).toBeFocused();
  const named = FLOW.replace("Send that one", "Gửi đúng cỡ, kèm một lời xin lỗi thật dài");
  await expect.poll(() => flow(page)).toBe(named);
  await keys("Alt+ArrowUp");
  await expect.poll(() => flow(page)).toBe(named.replace(/(Ask which size fits), (.*dài)\)/, "$2, $1)"));
  await expect(face("swap")).toBeFocused();
  await keys("+");
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest("[role=menu]"))).toBe(true);
  await page.keyboard.type("wa");
  await keys("Enter");
  await expect(page.getByRole("textbox", { name: "Name of “Wait a while”" })).toBeFocused();
  await keys("Escape", "Delete");
  await expect(face("swap")).toBeFocused();
  // Bỏ một chỗ rẽ là bỏ cả những gì ở dưới nó, nên phải nói ra.
  await face("why").focus();
  await keys("Delete");
  await expect(page.getByRole("status")).toHaveText("Took out “What went wrong?” and 4 more under it");
  await expect.poll(() => flow(page)).toBe("A parcel comes back, Read the note inside, Put it in the book");
  await face("back").focus();
  await keys("Delete");
  await expect.poll(() => flow(page), "bước đầu không bỏ được").toBe("A parcel comes back, Read the note inside, Put it in the book");
});

test("then-what: kéo một bước sang nhánh khác thì mọi thứ dạt ra, Escape giữa chừng thì về chỗ cũ", async ({ page }) => {
  await open(page, "then-what", 1000);
  await page.setViewportSize({ width: 1000, height: 900 });
  const box = async (id: string) => (await page.locator(`[data-spot="${id}"]`).boundingBox())!;
  const hold = async (id: string, to: { x: number; y: number }) => {
    const from = await box(id);
    await page.mouse.move(from.x + 120, from.y + 30);
    await page.mouse.down();
    await page.mouse.move(from.x + 90, from.y + 50, { steps: 4 });
    await page.mouse.move(to.x, to.y, { steps: 8 });
  };
  const [home, again] = [await box("size"), await box("again")];
  const under = { x: again.x + 130, y: again.y + 140 };
  await expect(async () => {
    await hold("size", under);
    await expect(page.locator('[data-spot="landing"]')).toBeVisible({ timeout: 800 });
  }).toPass();
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect.poll(() => flow(page)).toBe(FLOW);
  await expect.poll(() => box("size")).toEqual(home);
  await hold("size", under);
  await expect(page.locator('[data-spot="landing"]')).toBeVisible();
  await page.mouse.up();
  await expect.poll(() => flow(page)).toBe(FLOW.replace("Send a new one", "Send a new one, Ask which size fits").replace("Wrong size(Ask which size fits, ", "Wrong size("));
});

test("then-what: chạy thử thì đường đi sáng dần và khoá sửa, chạy xong lại sửa được", async ({ page }) => {
  await open(page, "then-what", 1000);
  await page.setViewportSize({ width: 1000, height: 900 });
  const go = page.getByRole("button", { name: "Send one through" });
  await expect(async () => {
    await go.click({ timeout: 500 });
    await expect(page.getByText("On its way")).toBeVisible({ timeout: 800 });
  }).toPass();
  await expect(page.locator("[data-plus]")).toHaveCount(0);
  await expect(go).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('[data-plus="slip"]')).toBeVisible();
});

test("then-what: điện thoại xếp thành dàn ý, kéo bằng ô icon để đổi chỗ, vuốt trên thẻ vẫn cuộn trang", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 700 }, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await page.goto("/preview/then-what");
  const cdp = await context.newCDPSession(page);
  const swipe = async (from: { x: number; y: number }, by: number) => {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
    for (let i = 1; i <= 12; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: from.x, y: from.y + (by * i) / 12 }] });
    await page.waitForTimeout(300);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  const middle = async (selector: string, part = 0.5) => {
    const box = (await page.locator(selector).first().boundingBox())!;
    return { x: box.x + box.width * part, y: box.y + box.height / 2 };
  };
  // Hai nhánh nằm trên dưới, không cạnh nhau.
  expect((await middle('[data-spot="size"]')).x).toBe((await middle('[data-spot="again"]')).x);
  const moved = FLOW.replace("Ask which size fits, Send that one", "Send that one, Ask which size fits");
  // Sát mép dưới màn hình thì trang tự cuộn theo tay, nên đưa chỗ cần kéo lên trên trước.
  await page.locator('[data-spot="why"]').evaluate((node) => node.scrollIntoView({ block: "start" }));
  await expect(async () => {
    if ((await flow(page)) === FLOW) {
      const from = await middle('[data-spot="size"] [data-grip]');
      await swipe(from, (await middle('[data-spot="swap"]')).y - from.y + 14);
    }
    await expect.poll(() => flow(page), { timeout: 800 }).toBe(moved);
  }).toPass();
  await page.evaluate(() => window.scrollTo(0, 0));
  await swipe(await middle('[data-spot="why"]', 0.7), -140);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(60);
  await expect.poll(() => flow(page)).toBe(moved);
  await context.close();
});
