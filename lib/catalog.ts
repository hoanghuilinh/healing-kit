import data from "./generated/catalog.json";

export type Category = keyof typeof categories;
export type Engine = "css" | "motion" | "webgl" | "canvas";

export interface Entry {
  slug: string;
  title: string;
  description: string;
  category: Category;
  tags: string[];
  engine: Engine;
  status: "draft" | "stable";
  addedAt: string;
  frame: "window" | "page";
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

export const catalog = (data as Entry[]).filter((entry) => entry.status === "stable");
