// Cờ để Chromium vẽ WebGPU bằng CPU, cho máy không có card đồ hoạ. Chỉ dùng khi cần nhìn shader: có trang chậm đi nhiều vì mấy cờ này.
export const GPU = ["--enable-unsafe-webgpu", "--enable-features=Vulkan", "--use-vulkan=swiftshader", "--use-angle=vulkan", "--ignore-gpu-blocklist", "--disable-vulkan-surface"];
