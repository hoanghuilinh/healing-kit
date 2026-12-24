import { defineConfig } from "@playwright/test";

import { GPU } from "./scripts/gpu.mjs";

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
    // Đừng thêm --use-angle=swiftshader: máy CI sẽ tưởng có card đồ hoạ và vẽ cả trang qua lớp giả lập, có trang vài giây mới được một khung.
    // Không cờ thì WebGL vẫn chạy bằng phần mềm, phần còn lại vẽ nhanh như thường.
  },
  projects: [
    // Máy CI làm tròn bề rộng từng chữ nên chữ rộng hơn vài phần trăm. Đặt cố định để chạy ở đâu cũng ra cùng kết quả.
    { name: "kit", testIgnore: /shaders\.spec/, use: { launchOptions: { args: ["--font-render-hinting=full"] } } },
    // WebGPU vẽ bằng CPU thì chậm và chiếm hết máy, nên đứng riêng để không làm lỡ nhịp các test khác.
    { name: "shaders", testMatch: /shaders\.spec/, timeout: 120_000, use: { launchOptions: { args: [...GPU, "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] } } },
  ],
  webServer: { command: "npm run start", url: "http://localhost:3200", reuseExistingServer: !process.env.CI },
});
