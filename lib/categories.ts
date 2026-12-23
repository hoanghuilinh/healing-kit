// Tên và kiểu, không kèm dữ liệu. Mã chạy trong trình duyệt lấy từ đây, để cả danh mục không đi theo từng trang.
export type Category = keyof typeof categories;
export type Engine = "css" | "motion" | "webgl" | "webgpu" | "canvas";

export const ENGINES = { css: "CSS", motion: "Motion", webgl: "WebGL", webgpu: "WebGPU", canvas: "Canvas" };

export interface Entry {
  slug: string;
  title: string;
  /** What people call this kind of thing when they search for it. */
  kind: string;
  description: string;
  category: Category;
  tags: string[];
  engine: Engine;
  status: "draft" | "stable";
  addedAt: string;
  /** Lô phát hành, để xếp mới nhất trước khi nhiều component cùng ngày. */
  batch: number;
  /** Bề rộng vẽ demo trong ô lưới 4:3, trước khi thu nhỏ. */
  tile: number;
}

export const categories = {
  backgrounds: "Backgrounds",
  text: "Text",
  buttons: "Buttons",
  cards: "Cards",
  forms: "Forms",
  navigation: "Navigation",
  overlays: "Overlays",
  scroll: "Scroll",
  media: "Media",
  feedback: "Feedback",
  data: "Data",
  ai: "AI",
  blocks: "Blocks",
  pages: "Pages",
};
