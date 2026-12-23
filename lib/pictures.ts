import { REPO } from "./site";

/** Ảnh mẫu để thử shader, theo thứ tự trên trang. */
export const SAMPLES: Record<string, string> = { corner: "Reading corner", petals: "Petals", cup: "Coffee cup", dunes: "Dunes", tide: "Tide", night: "City at night", stones: "Stones", arches: "Arch", ridges: "Mountains", blocks: "Blocks", vase: "Vase", shakshuka: "Shakshuka" };
export const pictureSrc = (name: string) => `/art/${name}.webp`;
/** Địa chỉ dùng trong code mang về, để dán vào dự án nào cũng thấy ảnh ngay. */
export const pictureOnline = (name: string) => (name === "own" ? "/your-photo.jpg" : `https://raw.githubusercontent.com/${REPO}/main/public${pictureSrc(name)}`);
