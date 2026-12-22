import os from "node:os";

import { chromium, expect, test } from "@playwright/test";

// Tạm thời: hỏi máy CI vì sao có trang không vẽ được khung nào trong nhiều giây. Gỡ sau khi có số liệu.
test("đo máy CI", async () => {
  test.setTimeout(150_000);
  const say = (...parts: unknown[]) => console.log("PROBE", ...parts);
  say("cpu", os.cpus().length, os.cpus()[0].model, "tải", os.loadavg().map((one) => one.toFixed(1)).join(" "), "ram", Math.round(os.freemem() / 1e9), "/", Math.round(os.totalmem() / 1e9));
  for (const [name, args] of [
    ["như test", ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]],
    ["không cờ", []],
  ] as const) {
    const browser = await chromium.launch({ args: [...args] });
    const cdp = await browser.newBrowserCDPSession();
    const info = (await cdp.send("SystemInfo.getInfo")) as unknown as { gpu: { featureStatus: Record<string, string> } };
    say(name, JSON.stringify(info.gpu.featureStatus).slice(0, 700));
    for (const slug of ["answer-list", "wrong-turn-page", "loose-prints", "small-world", "point-here", "tall-grass"]) {
      const page = await browser.newPage({ viewport: { width: 1100, height: 720 } });
      await page.goto(`http://localhost:3200/preview/${slug}`);
      const frames = () =>
        page.evaluate(
          () =>
            new Promise<string>((done) => {
              const start = performance.now();
              let [count, last, worst] = [0, start, 0];
              const end = () => done(`${count} khung trong 2 giây, chờ lâu nhất ${Math.round(Math.max(worst, performance.now() - last))} ms`);
              const go = (now: number) => {
                count++;
                worst = Math.max(worst, now - last);
                last = now;
                if (now - start < 2000) requestAnimationFrame(go);
              };
              requestAnimationFrame(go);
              setTimeout(end, 2050);
            }),
        );
      const took = async (what: () => Promise<unknown>) => {
        const start = Date.now();
        await Promise.race([what(), new Promise((done) => setTimeout(done, 12_000))]);
        return Date.now() - start;
      };
      say(name, slug, await frames());
      if (slug === "point-here") {
        const code = page.getByRole("img", { name: "Code that opens tonight's menu" });
        say(name, slug, "chụp lúc yên", await took(() => code.screenshot()));
        say(name, slug, "gõ", await took(() => page.getByLabel("Where should it lead?").fill("https://example.com/a-much-longer-address?table=12&lang=vi")));
        say(name, slug, "chụp lúc đang mở", await took(() => code.screenshot()));
        say(name, slug, "chụp sau đó", await took(() => code.screenshot()));
        say(name, slug, "sau khi gõ", await frames());
      }
      await page.close();
    }
    await browser.close();
  }
  expect(true).toBe(true);
});
