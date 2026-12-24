import { readFileSync } from "node:fs";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { addLayer, layers, row, unfold } from "./mixer";

// Các núm của khu Shaders chỉ cần địa chỉ và code đúng thì soát ở đây. Hình vẽ ra có đúng không thì soát ở shaders.spec.ts.
const codeOf = (page: Page) => page.locator("pre").first();
const axe = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).exclude("iframe").analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html.slice(0, 200)}`)).toEqual([]);
};
/** Kéo một file từ ngoài vào trang rồi thả. */
const drop = (page: Page, name: string, type: string, file: Buffer) =>
  page.evaluate(
    ({ name, type, file }) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File([Uint8Array.from(atob(file), (letter) => letter.charCodeAt(0))], name, { type }));
      for (const kind of ["dragenter", "dragover", "drop"]) window.dispatchEvent(new DragEvent(kind, { dataTransfer, cancelable: true, bubbles: true }));
    },
    { name, type, file: file.toString("base64") },
  );

test("đo bằng pixel: bấm thước, gõ số, cho chạy, rồi về lại theo khung", async ({ page }) => {
  await page.goto("/shaders/circle");
  const code = codeOf(page);
  const ruler = page.getByRole("button", { name: "Measure Radius in pixels" });
  const typed = page.getByRole("textbox", { name: "Radius, pixels" });
  await expect(code).toContainText("radius={0.8}");
  await expect(typed).toHaveCount(0);
  await ruler.click();
  await expect(ruler).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/radius=\d+px/);
  await typed.fill("300");
  await expect(code).toContainText('radius="300px"');
  await typed.press("ArrowUp");
  await expect(code).toContainText('radius="301px"');
  await page.getByRole("button", { name: "Set Radius in motion" }).click();
  await expect(code).toContainText(/outputMin: \{ value: \d+, unit: "px" \}/);
  await axe(page);
  await page.getByRole("button", { name: "Set Radius in motion" }).click();
  await ruler.click();
  await expect(page).not.toHaveURL(/px/);
  await expect(code).toContainText(/radius=\{[\d.]+\}/);
});

test("đo bằng pixel: vị trí tính từ mép mà hình bám vào, link giữ nguyên", async ({ page }) => {
  await page.goto("/shaders/circle?origin=top-right");
  const code = codeOf(page);
  await unfold(page, "Position");
  await page.getByRole("button", { name: "Measure Center position in pixels" }).click();
  await page.getByRole("textbox", { name: "Center position, from the side, pixels" }).fill("24");
  await page.getByRole("textbox", { name: "Center position, from the top or bottom, pixels" }).fill("16");
  await expect(code).toContainText('center={{ x: "24px", y: "16px" }}');
  // Thanh địa chỉ viết theo sau một nhịp.
  await expect(page).toHaveURL(/center=24px(\+|%20)16px/);
  await page.reload();
  await expect(code).toContainText('center={{ x: "24px", y: "16px" }}');
  // Gói shaders chỉ khai kiểu số ở thông số này, nên code phải ép kiểu thì TypeScript mới nhận.
  await page.goto("/shaders/checkerboard?cells=40px");
  await expect(code).toContainText('cells={"40px" as never}');
});

test("mixer: một số chạy theo lớp khác, đi theo lớp đó khi đổi chỗ, đứng yên lại khi lớp đó bị bỏ", async ({ page }) => {
  await page.goto("/shaders/mix?mix=image-texture.radial-gradient.halftone&1.url=petals&2.off=1");
  const code = codeOf(page);
  await row(page, "Halftone").click();
  await page.getByRole("button", { name: "Set Frequency in motion" }).click();
  await page.getByRole("radio", { name: "With a layer" }).check();
  await expect(code).toContainText('type: "map"');
  const goes = page.getByRole("combobox", { name: "Goes by" });
  await goes.selectOption({ label: "Radial Gradient" });
  await expect(code).toContainText('source: "radialGradient"');
  // Lớp đang ẩn thì không có trong code, trừ khi có ai đi theo nó.
  await expect(code).toContainText('<RadialGradient id="radialGradient" visible={false}');
  await expect(row(page, "Halftone")).toContainText("Driven by Radial Gradient");
  await expect(row(page, "Radial Gradient")).toContainText("Drives Halftone");
  await axe(page);
  await page.getByRole("button", { name: "Move Halftone, 1 of 3" }).press("ArrowDown");
  await layers(page, ["Radial Gradient", "Halftone", "Image Texture"]);
  await expect(page).toHaveURL(/2\.frequency=by(\+|%20)3/);
  await expect(code).toContainText('source: "radialGradient"');
  await row(page, "Radial Gradient").press("Delete");
  await expect(code).not.toContainText("map");
  await expect(page).not.toHaveURL(/by/);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(code).toContainText('source: "radialGradient"');
});

test("mixer: nhóm lại thì xếp hàng, nhân đôi, dời, bỏ được cả khối; lớp bên trong không mất", async ({ page, context }) => {
  await page.goto("/shaders/mix?mix=aurora.circle.star");
  const code = codeOf(page);
  await row(page, "Star").click();
  await addLayer(page, "Group");
  await layers(page, ["Group", "Star", "Circle", "Aurora"]);
  await page.getByRole("combobox", { name: "Holds" }).selectOption({ label: "2 layers, down to Circle" });
  await expect(page).toHaveURL(/2\.in=1/);
  await expect(page).toHaveURL(/3\.in=1/);
  await page.getByRole("combobox", { name: "Arrange" }).selectOption("In a row");
  await page.getByRole("slider", { name: "Gap" }).press("PageUp");
  await expect(row(page, "Group")).toContainText("In a row");
  await expect(code).toContainText(/<Group flow=\{\{ mode: "row", gap: \d+/);
  expect((await code.innerText()).replace(/\s+/g, " ")).toMatch(/<Group [^>]*> <Circle [^>]*\/> <Star [^>]*\/> <\/Group>/);
  await axe(page);
  await page.getByRole("button", { name: "Duplicate Group" }).click();
  await layers(page, ["Group", "Star", "Circle", "Group", "Star", "Circle", "Aurora"]);
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("button", { name: "Move Group, 1 of 4" }).press("ArrowDown");
  await layers(page, ["Aurora", "Group", "Star", "Circle"]);
  // Người nhận link thấy đúng nhóm đó.
  await expect(page).toHaveURL(/mix=circle\.star\.group\.aurora/);
  const friend = await context.newPage();
  await friend.goto(page.url());
  await expect(codeOf(friend)).toContainText('mode: "row"');
  expect((await codeOf(friend).innerText()).replace(/\s+/g, " ")).toMatch(/<Star [^>]*\/> <\/Group> <Aurora/);
  await friend.close();
  await row(page, "Group").press("Delete");
  await layers(page, ["Aurora", "Star", "Circle"]);
  await expect(page).not.toHaveURL(/\.in=/);
  await expect(code).not.toContainText("Group");
});

test("mixer: mũi tên trái phải đưa lớp vào trong hay ra ngoài; hiệu ứng ôm lớp nào thì chỉ đụng lớp đó", async ({ page }) => {
  await page.goto("/shaders/mix?mix=aurora.circle.blur");
  const code = codeOf(page);
  await row(page, "Blur").click();
  await expect(page.getByRole("combobox", { name: "Works on" })).toHaveValue("0");
  await page.getByRole("combobox", { name: "Works on" }).selectOption({ label: "Only Circle" });
  await expect(page).toHaveURL(/2\.in=1/);
  expect((await code.innerText()).replace(/\s+/g, " ")).toMatch(/<Blur [^>]*> <Circle [^>]*\/> <\/Blur>/);
  await page.getByRole("button", { name: "Move Circle, 2 of 3" }).press("ArrowLeft");
  await expect(page).not.toHaveURL(/\.in=/);
  await page.getByRole("button", { name: "Move Circle, 2 of 3" }).press("ArrowRight");
  await expect(page).toHaveURL(/2\.in=1/);
  await expect(page.getByRole("button", { name: "Move Circle, 2 of 3" })).toBeFocused();
});

test("mixer: một lớp chỉ nằm trong một ô của khung, đo theo phần trăm hay theo pixel", async ({ page }) => {
  await page.goto("/shaders/mix?mix=aurora.mesh-gradient");
  const code = codeOf(page);
  await row(page, "Mesh Gradient").click();
  const place = await unfold(page, "Layer position");
  await place.getByRole("combobox", { name: "Covers" }).selectOption("A part of the frame");
  await expect(code).toContainText(/boundingBox=\{\{ [^}]*width: "60%", height: "60%"/);
  await place.getByRole("slider", { name: "Corners" }).press("PageUp");
  await expect(code).toContainText(/cornerRadius: \d+/);
  await place.getByRole("slider", { name: "Width" }).press("PageDown");
  const wide = Number(await place.getByRole("slider", { name: "Width" }).inputValue());
  expect(wide).toBeLessThan(0.6);

  // Đổi cách đo thì ô nằm yên: bao nhiêu phần của khung hình thì ra đúng bấy nhiêu điểm ảnh.
  const frame = await page.locator("iframe").first().evaluate((node: HTMLIFrameElement) => ({ width: node.contentWindow!.innerWidth, height: node.contentWindow!.innerHeight }));
  await place.getByRole("combobox", { name: "Covers" }).selectOption("A box measured in pixels");
  const box = async (name: string) => Number(await place.getByRole("slider", { name }).inputValue());
  expect(Math.abs((await box("Width")) - frame.width * wide)).toBeLessThanOrEqual(1);
  expect(Math.abs((await box("Height")) - frame.height * 0.6)).toBeLessThanOrEqual(1);
  await place.getByRole("combobox", { name: "Held to" }).selectOption("Top right");
  await place.getByRole("slider", { name: "From the side" }).press("PageUp");
  await expect(code).toContainText(/boundingBox=\{\{ [^}]*origin: "top-right"/);
  await expect(page).toHaveURL(/2\.room=fixed/);
  await expect(page).toHaveURL(/2\.pin=top-right/);
  // Số của cách đo cũ không nằm lại trong link.
  await expect(page).not.toHaveURL(/2\.(place|wide|high)=/);
  await axe(page);

  // Ngược lại cũng vậy, rồi chọn cả khung hình thì phủ kín trở lại chứ không nằm lệch.
  await place.getByRole("combobox", { name: "Covers" }).selectOption("A part of the frame");
  expect(await box("Width")).toBeCloseTo(wide, 2);
  await expect(page).toHaveURL(/2\.place=0\.[6-9]/);
  await expect(page).not.toHaveURL(/2\.(across|tall|away|down)=/);
  await place.getByRole("combobox", { name: "Covers" }).selectOption("The whole frame");
  await expect(code).not.toContainText("boundingBox");
  await expect(code).not.toContainText("transform");
  await expect(page).not.toHaveURL(/2\.(place|grow|turn)=/);
});

test("mixer: tone mapping và màu P3 đi theo link và nằm trong code", async ({ page }) => {
  await page.goto("/shaders/mix?mix=aurora.glow");
  const code = codeOf(page);
  const light = await unfold(page, "Light and color");
  await light.getByRole("combobox", { name: "Tone mapping" }).selectOption("ACES");
  await light.getByRole("switch", { name: "Display P3" }).click();
  await expect(page).toHaveURL(/tone=aces&p3=1/);
  await expect(code).toContainText('toneMapping="aces"');
  await expect(code).toContainText('colorSpace="p3-linear"');
  await page.reload();
  await expect(code).toContainText('toneMapping="aces"');
  await page.goto("/shaders/mix?mix=aurora&tone=nope");
  await expect(code).not.toContainText("toneMapping");
});

test("đèn: thêm, bỏ, đổi màu từng đèn; nhiều nhất là sáu", async ({ page }) => {
  await page.goto("/shaders/irradiance");
  const code = codeOf(page);
  const add = page.getByRole("button", { name: "Add a light" });
  for (let i = 0; i < 4; i++) await add.click();
  await expect(add).toBeDisabled();
  await expect(page.getByText("Light 6 of 6")).toBeVisible();
  await expect.poll(async () => (await code.innerText()).match(/intensity:/g)?.length).toBe(6);
  await axe(page);
  const remove = page.getByRole("button", { name: "Remove this light" });
  for (let i = 0; i < 5; i++) await remove.click();
  await expect(remove).toBeDisabled();
  await expect.poll(async () => (await code.innerText()).match(/intensity:/g)?.length).toBe(1);
});

test("file của người dùng: model 3D thành hình; file hỏng, file không hợp thì nói rõ vì sao", async ({ page }) => {
  const pear = readFileSync("public/art/pear.glb");
  const trouble = page.getByRole("alert").filter({ hasText: /\w/ });
  await page.goto("/shaders/chrome");
  // Trang vừa mở có thể chưa kịp nghe, nên thả tới khi có trả lời.
  await expect(async () => {
    await drop(page, "vase.glb", "", Buffer.from("not a model, only a few words in a file"));
    await expect(trouble).toContainText("This is not a .glb file.", { timeout: 500 });
  }).toPass();
  await expect(page).not.toHaveURL(/mesh3D/);
  await trouble.getByRole("button", { name: "Close" }).click();
  await expect(trouble).toHaveCount(0);
  await drop(page, "vase.glb", "", pear);
  await expect(page).toHaveURL(/shape=mesh3D/);
  await expect(page.getByText("vase.glb")).toBeVisible();
  await expect(codeOf(page)).toContainText('type: "mesh3D"');
  // Hai vật liệu này của gói shaders không nhận file 3D.
  for (const [path, words] of [["particles", "Particles cannot use a 3D model. Bring an SVG instead."], ["halftone", "Halftone cannot use a 3D model. Bring a picture instead."]]) {
    await page.goto(`/shaders/${path}`);
    await expect(async () => {
      await drop(page, "vase.glb", "", pear);
      await expect(trouble).toContainText(words, { timeout: 500 });
    }).toPass();
    await expect(page.getByRole("option", { name: "Your 3D model" })).toHaveCount(0);
  }
});

test("mixer: link có lớp camera thì đợi người xem bấm mới xin camera", async ({ page }) => {
  await page.addInitScript(() => {
    const asked = () => (document.title = "đã xin camera");
    navigator.mediaDevices.getUserMedia = () => (asked(), Promise.reject(new DOMException("no", "NotAllowedError")));
  });
  await page.goto("/shaders/mix?mix=webcam-texture.pixelate");
  await expect(page.getByRole("button", { name: "Turn on the camera" })).toBeVisible();
  await expect(page).not.toHaveTitle("đã xin camera");
  await expect(codeOf(page)).toContainText("<WebcamTexture");
});
