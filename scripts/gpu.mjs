// Cờ để Chromium vẽ WebGPU bằng CPU, cho máy không có card đồ hoạ. Chỉ dùng khi cần nhìn shader: có trang chậm đi nhiều vì mấy cờ này.
// Phải có cả --use-vulkan=swiftshader lẫn --use-angle=swiftshader: thiếu một cái thì shader vẫn chạy mà khung hình trống trơn.
export const GPU = ["--enable-unsafe-webgpu", "--enable-features=Vulkan", "--use-vulkan=swiftshader", "--use-angle=swiftshader", "--ignore-gpu-blocklist", "--disable-vulkan-surface"];
