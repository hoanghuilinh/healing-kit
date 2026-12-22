import { defineConfig } from "@playwright/test";

// Chạy trên bản đã build (thư mục out), đúng thứ người dùng nhận.
export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  // Máy CI không có GPU: ít trang chạy cùng lúc thì mỗi trang mới đủ khung hình.
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["line"]] : "line",
  timeout: 30_000,
  use: {
    baseURL: "http://localhost:3200",
    permissions: ["clipboard-read", "clipboard-write"],
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
  },
  webServer: { command: "npm run start", url: "http://localhost:3200", reuseExistingServer: !process.env.CI },
});
