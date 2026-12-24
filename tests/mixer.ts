import { expect, type Page } from "@playwright/test";

/** Danh sách lớp trong Shader Mixer, từ trên xuống. */
export const layers = (page: Page, names: string[]) => expect.poll(async () => (await page.locator("[data-row]").allInnerTexts()).map((text) => text.split("\n")[0])).toEqual(names);
/** Hàng đầu tiên của lớp có tên này. */
export const row = (page: Page, name: string) => page.locator("[data-row]").filter({ hasText: new RegExp(`^${name}`) }).first();
export const addLayer = async (page: Page, name: string) => {
  await page.getByRole("button", { name: "Add layer" }).click();
  await page.getByRole("textbox", { name: "Search layers by name or purpose" }).fill(name);
  await page.getByRole("region", { name: "Found" }).getByRole("button", { name, exact: true }).click();
};
/** Mở nhóm núm đang gấp. */
export const unfold = async (page: Page, name: string) => {
  const group = page.locator("details").filter({ has: page.locator("summary", { hasText: name }) }).first();
  if (!(await group.evaluate((node: HTMLDetailsElement) => node.open))) await group.locator("summary").click();
  return group;
};
