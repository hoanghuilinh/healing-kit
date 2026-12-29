import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

import catalog from "../lib/generated/catalog.json" with { type: "json" };
import shaders from "../lib/generated/shader-names.json" with { type: "json" };
import sets from "../data/sets.json" with { type: "json" };
import { addLayer, layers } from "./mixer";

const PAGES = ["/", "/components", "/components/hold-to-confirm", "/shaders", "/shaders/twirl", "/shaders/glass", "/shaders/mesh-gradient", "/shaders/ink-fall", "/shaders/curtain?edit=1", "/shaders/bend?strength=swing+0.31+0.93", "/shaders/circle?center=follow+0.3+0.4+1+0.2", "/shaders/mix", "/sets", "/sets/shop", "/docs", "/changelog"];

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
        .map((el) => ({ el, h: Math.round((el.closest("label") ?? el).getBoundingClientRect().height) }))
        .filter(({ h }) => h > 0 && h < 44)
        // Nút nhìn nhỏ mà vùng chạm nới ra ngoài thì chạm thử sát hai mép của ô 44px: phải trúng chính nó.
        .filter(({ el }) => {
          el.scrollIntoView({ block: "center", behavior: "instant" });
          const { left, top, width, height } = el.getBoundingClientRect();
          return [-21, 21].some((by) => document.elementFromPoint(left + width / 2, top + height / 2 + by) !== el);
        })
        .map(({ el, h }) => ({ el: el.outerHTML.slice(0, 160), h })),
    );
    expect(small).toEqual([]);
    await context.close();
  });
  // Khung trang cắt phần tràn ngang đi, nên scrollWidth vẫn đúng mà một nút có thể đã nằm ngoài màn hình.
  test(`${path}: từ 320 tới 1024px không có chữ hay nút nào bị mép màn hình cắt`, async ({ page }) => {
    await page.goto(path);
    for (const width of [320, 360, 768, 820, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      const cut = () =>
        page.evaluate(() => {
          const wall = document.querySelector(".wall")!;
          // Hàng tự cuộn ngang, hay chữ dài tự rút gọn, thì không tính.
          const contained = (el: Element) => {
            for (let up: Element | null = el; up && up !== wall; up = up.parentElement) if (getComputedStyle(up).overflowX !== "visible") return true;
            return false;
          };
          return [...wall.querySelectorAll("a, button, input, select, img, svg, h1, h2, h3, p, li, label, summary, code, span")]
            .filter((el) => el.matches("a, button, input, select, img, svg") || [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent!.trim()))
            .filter((el) => el.checkVisibility({ opacityProperty: true }))
            .filter((el) => {
              const text = document.createRange();
              text.selectNodeContents(el);
              const { left, right, width: wide } = (el.matches("a, button, input, select, img, svg") ? el : text).getBoundingClientRect();
              return wide > 1 && (left < -0.5 || right > innerWidth + 0.5) && !contained(el);
            })
            .map((el) => `${el.tagName} ${(el.getAttribute("aria-label") ?? el.textContent!).trim().slice(0, 40)}`);
        });
      await expect.poll(cut, { message: `${width}px` }).toEqual([]);
    }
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

test("chỉnh thông số: vặn một núm là một bước undo; lỡ bấm Reset thì lấy lại được, ở component và ở shader", async ({ page }) => {
  await page.goto("/components/hold-to-confirm");
  const label = page.getByRole("textbox", { name: "Label", exact: true });
  const duration = page.getByRole("slider", { name: "Duration", exact: true });
  await duration.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  await label.fill("Hold to archive");
  await expect(page).toHaveURL(/label=/);
  const both = new URL(page.url()).search;
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page).toHaveURL(/hold-to-confirm$/);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => new URL(page.url()).search).toBe(both);
  await expect(page.getByRole("button", { name: "Reset" })).toBeVisible();

  await duration.focus();
  await page.keyboard.press("Control+z");
  await expect(label).toHaveValue("Hold to delete");
  await expect(page).toHaveURL(/duration=/);
  await page.keyboard.press("Control+z");
  await expect(page).toHaveURL(/hold-to-confirm$/);
  await page.keyboard.press("Control+Shift+z");
  await page.keyboard.press("Control+Shift+z");
  await expect.poll(() => new URL(page.url()).search).toBe(both);

  // Đổi màu ngẫu nhiên thì mỗi lần bấm là một bước, dù bấm nhanh.
  await page.goto("/shaders/aurora");
  const paint = page.getByRole("button", { name: "New colors" });
  await paint.click();
  await expect(page).toHaveURL(/color/);
  const first = new URL(page.url()).search;
  await paint.click();
  await expect.poll(() => new URL(page.url()).search).not.toBe(first);
  await page.keyboard.press("Control+z");
  await expect.poll(() => new URL(page.url()).search).toBe(first);
  await page.keyboard.press("Control+z");
  await expect(page).toHaveURL(/\/shaders\/aurora$/);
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

test("điện thoại: mở link đã lọc sẵn thì nhóm đang chọn trượt vào tầm nhìn, trang vẫn ở đầu", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  for (const [path, name] of [["/shaders?group=starters", /^Starters/], ["/components?category=pages", /^Pages/]] as const) {
    await page.goto(path);
    await expect(page.getByRole("button", { name, pressed: true })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => scrollY)).toBe(0);
  }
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
  // Nó tự chạy qua lại sẵn, nên có hai tay nắm. Bấm nút bên cạnh thì đứng yên, còn một.
  await expect(page.getByRole("slider", { name: "Intensity, to" })).toHaveValue("2.4");
  await page.getByRole("button", { name: "Set Intensity in motion" }).click();
  await page.getByRole("slider", { name: "Intensity", exact: true }).focus();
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
  await expect(page).toHaveURL(/edges=mirror/);
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Edges" })).toHaveValue("mirror");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page).toHaveURL(/\/shaders\/twirl$/);
});

test("trang shader: quả cầu chỉ có núm xoay khi mặt khối có vân", async ({ page }) => {
  const [radius, lean] = ["Radius", "Lean"].map((name) => page.getByRole("slider", { name, exact: true }));
  await page.goto("/shaders/chrome?shape=sphere3D");
  await expect(lean).toBeVisible();
  // Kính trơn thì xoay kiểu gì cũng như nhau.
  await page.goto("/shaders/glass?shape=sphere3D");
  await expect(radius).toBeVisible();
  await expect(lean).toHaveCount(0);
  // Nhựa thì tuỳ có nếp nhăn hay không.
  await page.goto("/shaders/plastic?shape=sphere3D");
  await expect(radius).toBeVisible();
  await expect(lean).toHaveCount(0);
  await page.getByRole("slider", { name: "Crumple", exact: true }).press("End");
  await expect(lean).toBeVisible();
});

test("shader nhóm Starters: mã của hiệu ứng nằm ngay trong file, chỉnh thông số vẫn đúng chỗ", async ({ page }) => {
  await page.goto("/shaders/soft-gel?tint=2f6fed");
  await page.getByRole("button", { name: "Copy tuned code" }).first().click();
  const code = await page.evaluate(() => navigator.clipboard.readText());
  expect(code).toMatch(/defineShader\(\{[\s\S]*wgsl`/);
  expect(code).toMatch(/<SoftGel[^>]*tint="#2f6fed"/);
  const shown = await page.locator("pre").first().innerText();
  expect(shown.replace(/\s+/g, "")).toBe(code.replace(/\s+/g, ""));
});

/** Ô nhập của một đoạn mã shader, khi trang đang ở chế độ sửa. */
const codeBox = (page: Page, part: string) => page.getByRole("textbox", { name: new RegExp(`^Shader code, ${part},`) });
const pasted = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

test("sửa code: gõ thì code copy và địa chỉ đổi theo, về bản gốc rồi lấy lại được, Done thì bản đã sửa vẫn còn", async ({ page }) => {
  await page.goto("/shaders/pill");
  await page.getByRole("button", { name: "Copy code" }).first().click();
  const original = await pasted(page);
  await page.getByRole("button", { name: "Edit the code" }).click();
  const box = codeBox(page, "shape");
  await expect(box).toBeFocused();
  await expect(page.getByRole("button", { name: "Yours", exact: true })).toBeDisabled();

  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await page.keyboard.type("let e = 0.5 * d;");
  const line = "    let e = 0.5 * d;\n";
  await expect(box).toHaveValue(new RegExp(`height\\);\\n${line.trimEnd().replace("*", "\\*")}\\n    return d;$`));
  await page.getByRole("button", { name: "Copy your version" }).click();
  const mine = await pasted(page);
  expect(mine).toContain(line);
  expect(mine.replace(line, "")).toBe(original);

  await page.getByRole("button", { name: "Original", exact: true }).click();
  await expect(box).not.toHaveValue(/let e/);
  await expect(page).not.toHaveURL(/code=/);
  await page.getByRole("button", { name: "Yours", exact: true }).click();
  await expect(box).toHaveValue(/let e/);
  await expect(page).toHaveURL(/[?&]code=/);
  await page.getByRole("button", { name: "Copy link to this version" }).click();
  const link = await pasted(page);
  expect(link).not.toContain("edit=");

  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("button", { name: "Edit the code" })).toBeFocused();
  await expect(page).not.toHaveURL(/edit=/);
  await expect(page.getByText("The command brings the original. To take your version, copy the code.")).toBeVisible();
  // Mở link ở một trang khác: đủ bản đã sửa, dòng mới có đánh dấu.
  await page.goto("about:blank");
  await page.goto(link);
  await page.getByRole("button", { name: "Copy your version" }).first().click();
  expect(await pasted(page)).toBe(mine);
  await expect(page.locator(".live .line[data-new]")).toHaveText(["    let e = 0.5 * d;"]);
});

test("sửa code: undo đi qua mọi đoạn, bằng phím và bằng nút; Tab đi tiếp chứ không bị giữ lại", async ({ page }) => {
  await page.goto("/shaders/fireflies?edit=1");
  const [move, paint] = [codeBox(page, "move"), codeBox(page, "paint")];
  const [first, second] = [await move.inputValue(), await paint.inputValue()];
  await move.focus();
  await page.keyboard.press("Control+Home");
  await page.keyboard.type("// one");
  await paint.focus();
  await page.keyboard.press("Control+Home");
  await page.keyboard.type("// two");
  await page.keyboard.press("Control+z");
  await expect(paint).toHaveValue(second);
  await page.keyboard.press("Control+z");
  await expect(move).toHaveValue(first);
  await expect(move).toBeFocused();
  await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();
  await page.getByRole("button", { name: "Redo" }).click();
  await expect(move).toHaveValue(/^\/\/ one/);
  await page.getByRole("button", { name: "Redo" }).click();
  await expect(paint).toHaveValue(/^\/\/ two/);

  await codeBox(page, "seed").focus();
  await page.keyboard.press("Tab");
  await expect(move).toBeFocused();
});

test("sửa code: thay đổi mẫu bật tắt được, dòng đã sửa tay thì khoá lại; số nào cũng có thanh kéo và phím", async ({ page }) => {
  await page.goto("/shaders/curtain?edit=1");
  const box = codeBox(page, "cloth init");
  const original = await box.inputValue();
  const folds = page.getByRole("button", { name: "Narrow folds" });
  await folds.click();
  await expect(folds).toHaveAttribute("aria-pressed", "true");
  await expect(box).toHaveValue(/cellUV\.x \* 75\.0/);
  await folds.click();
  await expect(box).toHaveValue(original);

  // Bấm vào con số ở dòng thứ hai của đoạn.
  const number = page.locator(".live .line span").filter({ hasText: /^0\.92$/ }).first();
  const at = (await number.boundingBox())!;
  await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
  const slider = page.getByRole("slider", { name: "Line 23" });
  await expect(slider).toBeVisible();
  await page.keyboard.press("Alt+ArrowUp");
  await expect(box).toHaveValue(/\* 0\.93 \*/);
  await slider.focus();
  await page.keyboard.press("End");
  await expect(box).toHaveValue(/\* 1\.84 \*/);
  await page.keyboard.press("Escape");
  await expect(slider).toBeHidden();
  await expect(box).toBeFocused();

  await box.fill(original.replace("30.0", "31.0"));
  await expect(folds).toBeDisabled();
});

test("sửa code trên điện thoại: thay đổi mẫu không kéo trang đi, chạm số ra thanh kéo trước, chạm nữa mới gõ", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto("/shaders/cursor-heat");
  await page.getByRole("button", { name: "Edit", exact: true }).last().tap();
  const torch = page.getByRole("button", { name: "Torch in the dark" });
  await torch.tap();
  await expect(torch).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => scrollY)).toBe(0);

  const box = codeBox(page, "effect");
  const number = page.locator(".live .line span").filter({ hasText: /^0\.08$/ });
  await number.evaluate((node) => node.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }));
  const tap = async () => {
    const at = (await number.boundingBox())!;
    await page.touchscreen.tap(at.x + at.width / 2, at.y + at.height / 2);
  };
  await tap();
  await expect(page.getByRole("slider", { name: "Line 23" })).toBeVisible();
  await expect(box).not.toBeFocused();
  await tap();
  await expect(box).toBeFocused();
  await context.close();
});

test("núm chuyển động: một số tự chạy, đi theo con trỏ, rồi đứng yên ở chỗ cũ; link và code giữ đúng", async ({ page }) => {
  await page.goto("/shaders/bend?strength=0.4");
  const code = page.locator("pre").first();
  const mark = page.getByRole("button", { name: "Set Strength in motion" });
  await mark.click();
  await expect(mark).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/strength=swing\+/);
  await expect(code).toContainText(/strength=\{\{ type: "auto-animate", mode: "ping-pong", outputMin: [\d.]+, outputMax: [\d.]+ \}\}/);
  // Hai đầu của quãng đường, bằng bàn phím.
  await page.getByRole("slider", { name: "Strength, from" }).press("Home");
  await page.getByRole("slider", { name: "Strength, to" }).press("End");
  await expect(page).toHaveURL(/strength=swing\+-1\+1$/);
  // Vòng tròn: hết là chạy lại từ đầu, và nhịp đều.
  await page.getByRole("radio", { name: "Start over" }).check();
  await page.getByRole("slider", { name: "Duration" }).press("ArrowRight");
  await expect(code).toContainText('mode: "loop"');
  await expect(code).toContainText('easing: "linear"');
  await page.getByRole("combobox", { name: "Easing" }).selectOption("expo");
  await expect(page).toHaveURL(/strength=loop\+-1\+1\+[\d.]+\+expo$/);
  // Đi theo con trỏ thì giữ nguyên hai đầu.
  await page.getByRole("radio", { name: "With the pointer" }).check();
  await page.getByRole("radio", { name: "Top to bottom" }).check();
  await expect(code).toContainText('strength={{ type: "mouse", axis: "y", outputMin: -1, outputMax: 1, smoothing: 0.3 }}');
  // Thanh địa chỉ viết theo sau một chút.
  await expect(page).toHaveURL(/strength=y\+-1\+1\+0\.3$/);
  await page.reload();
  await expect(page.getByRole("radio", { name: "Top to bottom" })).toBeChecked();
  await expect(mark).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Copy tuned code" }).first().click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect((await code.innerText()).replace(/\s+/g, "")).toBe(copied.replace(/\s+/g, ""));
  // Bấm lần nữa là đứng yên. Trong cùng một lần mở trang thì về đúng số trước khi bấm, và nhớ chuyển động vừa rồi.
  await mark.click();
  await expect(mark).toHaveAttribute("aria-pressed", "false");
  await expect(code).not.toContainText("type:");
  await page.goto("/shaders/bend?strength=0.4");
  await mark.click();
  await mark.click();
  await expect(page).toHaveURL(/strength=0\.4$/);
  // Thông số mà bản này của gói không cho chạy thì không có nút.
  await page.goto("/shaders/hue-shift");
  await expect(page.getByRole("slider", { name: "Shift" })).toBeVisible();
  await expect(page.getByRole("button", { name: /in motion$/ })).toHaveCount(0);
});

test("núm chuyển động: từng số của khối 3D tự chạy hay đứng yên được, hình phẳng thì không có nút", async ({ page }) => {
  await page.goto("/shaders/chrome?shape=cube3D");
  const code = page.locator("pre").first();
  const [lean, turn] = ["Lean", "Turn"].map((name) => page.getByRole("button", { name: `Set ${name} in motion` }));
  // Khối vừa chọn thì tự quay sẵn: bấm là đứng yên.
  await expect(turn).toHaveAttribute("aria-pressed", "true");
  await turn.click();
  await expect(turn).toHaveAttribute("aria-pressed", "false");
  await expect(code).toContainText(/rotY: 35\b/);
  await lean.click();
  await expect(code).toContainText(/rotX: \{ type: "auto-animate", mode: "loop"/);
  await page.getByRole("radio", { name: "With the pointer" }).check();
  await expect(code).toContainText(/rotX: \{ type: "mouse", axis: "x"/);
  await expect(page).toHaveURL(/shape=cube3D\+rotX_x%7E0%7E360%7E0\.3\+rotY_35$/);
  await page.reload();
  await expect(lean).toHaveAttribute("aria-pressed", "true");
  await expect(turn).toHaveAttribute("aria-pressed", "false");
  // Gói shaders chỉ cho số của khối 3D chạy.
  await page.getByRole("combobox", { name: "Kind" }).selectOption({ label: "Star" });
  await expect(page.getByRole("slider", { name: "Points" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Set Points in motion" })).toHaveCount(0);
});

test("núm chuyển động: một vị trí đi theo con trỏ, mọi hướng hoặc chỉ một chiều", async ({ page }) => {
  await page.goto("/shaders/circle");
  const code = page.locator("pre").first();
  const mark = page.getByRole("button", { name: "Let Center position follow the pointer" });
  await page.locator("summary").filter({ hasText: "Position" }).click();
  await mark.click();
  await expect(page).toHaveURL(/center=follow\+/);
  await expect(code).toContainText('center={{ type: "mouse-position"');
  await page.getByRole("radio", { name: "Sideways" }).check();
  await expect(page).toHaveURL(/center=followx\+/);
  await expect(code).toContainText(/type: "mouse-position", [^}]*y: 0\.5/);
  await page.getByRole("slider", { name: "Reach" }).press("Home");
  await expect(code).toContainText("reach: 0,");
  await page.getByLabel("Goes", { exact: true }).selectOption("The other way");
  await expect(code).toContainText("invertX: true, invertY: true");
  await mark.click();
  await expect(page).toHaveURL(/\/shaders\/circle$/);
  // Link cũ viết chiều ngược bằng một số âm: vẫn đúng chiều đó.
  await page.goto("/shaders/circle?center=follow+0.5+0.5+-1+0.2");
  await expect(code).toContainText('type: "mouse-position", smoothing: 0.2, invertX: true, invertY: true');
});

test("trang danh sách shader: lọc theo nhóm, tìm theo việc cần làm, không có thì gợi ý", async ({ page }) => {
  await page.goto("/shaders");
  await expect(page.locator("[data-work]")).toHaveCount(shaders.length);
  await page.getByRole("button", { name: /^Transitions/ }).click();
  await expect(page).toHaveURL(/group=transitions/);
  await expect(page.locator("[data-work]")).toHaveCount(13);
  await page.getByRole("button", { name: /^Starters/ }).click();
  await expect(page).toHaveURL(/group=starters/);
  await expect(page.locator("[data-work]")).toHaveCount(15);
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

test("mixer: đặt tên thì component, tên file và đoạn dùng đều theo tên đó; đổi chồng khác thì tên cũ không theo", async ({ page }) => {
  await page.goto("/shaders/mix?mix=aurora.film-grain");
  const name = page.getByRole("textbox", { name: "Name of your mix" });
  const code = page.locator("pre").first();
  await expect(code).toContainText("export function ShaderMix(");
  await name.fill("Đêm hero glow");
  await expect(code).toContainText("export function DemHeroGlow(");
  await expect(code).toContainText("export default DemHeroGlow;");
  await expect(page.getByText("components/ui/dem-hero-glow.tsx")).toBeVisible();
  await expect(page).toHaveURL(/name=/);
  await page.getByRole("tab", { name: "Usage" }).click();
  await expect(page.locator("pre:visible").first()).toContainText('const DemHeroGlow = lazy(() => import("@/components/ui/dem-hero-glow"));');
  await page.reload();
  await expect(name).toHaveValue("Đêm hero glow");
  // Trùng tên với một lớp trong chồng thì code có hai Aurora, nên phải khác đi. Tên không thể bắt đầu bằng số.
  await name.fill("Aurora");
  await expect(page.getByText("<AuroraMix>", { exact: true })).toBeVisible();
  await name.fill("3D wave");
  await expect(page.getByText("<Mix3DWave>", { exact: true })).toBeVisible();
  await page.getByRole("region", { name: "Start from" }).getByRole("button").nth(1).click();
  await expect(name).toHaveValue("");
  await expect(page.getByText("<ShaderMix>", { exact: true })).toBeVisible();
});

test("mixer: mask đi theo lớp của nó khi đổi chỗ, nhân đôi, bỏ lớp; làm lại được", async ({ page, context }) => {
  await page.goto("/shaders/mix?mix=image-texture.circle.pixelate");
  const row = (name: string) => page.locator("[data-row]").filter({ hasText: new RegExp(`^${name}`) });
  const code = page.locator("pre").first();
  await row("Pixelate").click();
  await page.getByRole("combobox", { name: "Mask" }).selectOption({ label: "Circle" });
  // Lớp thành mask thì tự ẩn, nhưng vẫn nằm trong code.
  await expect(row("Pixelate")).toContainText("Masked by Circle");
  await expect(row("Circle")).toContainText("Mask for Pixelate");
  await expect(page.getByRole("button", { name: "Show Circle" })).toHaveAttribute("aria-pressed", "false");
  await expect(code).toContainText('<Circle id="circle" visible={false}');
  await expect(code).toContainText('<Pixelate maskSource="circle"');
  await page.getByRole("combobox", { name: "Visible" }).selectOption({ label: "Outside the mask" });
  await expect(code).toContainText('maskType="alphaInverted"');
  const { violations } = await new AxeBuilder({ page }).include("aside").analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 200)}`)).toEqual([]);
  // Đưa lớp bị che xuống dưới lớp mask: số thứ tự đổi, mask thì không.
  await page.getByRole("button", { name: "Move Pixelate, 1 of 3" }).press("ArrowDown");
  await expect(page).toHaveURL(/mix=image-texture\.pixelate\.circle&2\.mask=3&2\.maskType=alphaInverted&3\.off=1/);
  await expect(row("Pixelate")).toContainText("Masked by Circle");
  const friend = await context.newPage();
  await friend.goto(page.url());
  await expect(friend.locator("[data-row]").filter({ hasText: /^Pixelate/ })).toContainText("Masked by Circle");
  await friend.close();
  await row("Pixelate").click();
  await page.getByRole("button", { name: "Duplicate Pixelate" }).click();
  await expect(row("Circle")).toContainText("Mask for 2 layers");
  // Bỏ lớp mask thì hai lớp kia hết bị che.
  await row("Circle").press("Delete");
  await expect(page.locator("[data-row]").filter({ hasText: "Masked" })).toHaveCount(0);
  await expect(page).not.toHaveURL(/mask/);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(row("Circle")).toContainText("Mask for 2 layers");
  await page.getByRole("button", { name: "Undo" }).click();
  // Thôi mask thì lớp kia hiện lại.
  await row("Pixelate").click();
  await page.getByRole("combobox", { name: "Mask" }).selectOption({ label: "None" });
  await expect(page.getByRole("button", { name: "Show Circle" })).toHaveAttribute("aria-pressed", "true");
  await expect(code).not.toContainText("maskSource");
  // Hình vẽ kín khung thì không có phần ngoài, nên che theo độ sáng.
  await page.getByRole("combobox", { name: "Mask" }).selectOption({ label: "Image Texture" });
  await expect(page.getByRole("combobox", { name: "Visible" })).toHaveValue("luminance");
});

test("mixer: dời, phóng, xoay được mọi lớp; mask trong địa chỉ gõ sai thì bỏ", async ({ page }) => {
  await page.goto("/shaders/mix?mix=solid-color.halftone&2.mask=2&1.mask=2&2.beyond=wrap");
  const code = page.locator("pre").first();
  // Lớp tự che chính nó, hay che bằng hiệu ứng: không có nghĩa gì. Mép ngoài cũng vậy khi lớp chưa dời đi đâu.
  await expect(page.locator("[data-row]").filter({ hasText: "Mask" })).toHaveCount(0);
  await expect(code).not.toContainText(/mask|edges/);
  await page.locator("[data-row]").last().click();
  await page.locator("summary").filter({ hasText: "Layer position" }).click();
  const group = page.locator("details").filter({ hasText: "Layer position" });
  await expect(group.getByRole("combobox", { name: "Edges" })).toHaveCount(0);
  await group.getByRole("slider", { name: "Size" }).press("Home");
  await group.getByRole("slider", { name: "Rotation" }).press("End");
  await expect(page).toHaveURL(/1\.grow=0\.05&1\.turn=180/);
  await expect(code).toContainText(/<SolidColor[^>]*transform=\{\{ [^}]*scale: 0\.05[^}]*rotation: 180/);
  await group.getByRole("combobox", { name: "Edges" }).selectOption("wrap");
  await expect(code).toContainText('edges: "wrap"');
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(code).not.toContainText("transform");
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
  await expect(page.getByRole("slider", { name: "Frequency" })).toHaveValue("60");
  await page.locator("[data-row]").last().click();
  await expect(page.getByRole("button", { name: "Coffee cup" })).toHaveAttribute("aria-pressed", "true");
  // Bố cục nhiều lớp thì sang đó đủ từng lớp.
  await page.goto("/shaders/crescent");
  await over.click();
  await layers(page, ["Film Grain", "Crescent", "Solid Color"]);
  // Cái cần HTML thật ở bên trong thì không làm lớp được, nên không mời.
  await page.goto("/shaders/html-in-canvas");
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

// Trang mở được một lúc mới biết máy không có WebGPU. Nút dưới khung xem mất đi lúc đó, mà ngón tay có khi đang chạm vào danh sách ở dưới.
for (const [path, below] of [["/shaders/twirl", "Twirl"], ["/shaders/mix", "Layers"]]) {
  test(`${path}: biết máy không có WebGPU thì lời nhắn thế chỗ hàng nút, phần bên dưới không nhảy`, async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, "gpu", { value: { requestAdapter: () => new Promise((tell) => Object.assign(window, { refuse: () => tell(null) })) } }));
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto(path);
    const asked = () => page.frame({ url: /\/preview\// })?.evaluate(() => "refuse" in window).catch(() => false);
    await expect.poll(asked).toBe(true);
    const heading = page.getByRole("heading", { name: below, exact: true });
    const before = (await heading.boundingBox())!.y;
    await expect(page.getByRole("button", { name: "Full screen" })).toBeVisible();
    await page.frame({ url: /\/preview\// })!.evaluate(() => (window as unknown as { refuse: () => void }).refuse());
    await expect(page.getByRole("status").filter({ hasText: "no WebGPU" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Full screen" })).toBeHidden();
    expect((await heading.boundingBox())!.y).toBe(before);
  });
}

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
