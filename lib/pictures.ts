import { REPO } from "./site";

/** Ảnh mẫu để thử shader, theo thứ tự trên trang. */
export const SAMPLES: Record<string, string> = { corner: "Reading corner", petals: "Petals", cup: "Coffee cup", dunes: "Dunes", tide: "Tide", night: "City at night", stones: "Stones", arches: "Arch", ridges: "Mountains", blocks: "Blocks", vase: "Vase", shakshuka: "Shakshuka" };
/** Bốn ảnh nữa. Trang từng shader chỉ mời khi shader đó bắt đầu bằng chính ảnh này, Shader Mixer thì mời hết. */
export const MORE_SAMPLES: Record<string, string> = { lamp: "Desk lamp", meadow: "Meadow", radio: "Radio", silk: "Silk" };
export const isSample = (name: string) => Object.hasOwn(SAMPLES, name) || Object.hasOwn(MORE_SAMPLES, name);
export const pictureSrc = (name: string) => `/art/${name}.webp`;
/** Địa chỉ dùng trong code mang về, để dán vào dự án nào cũng thấy ngay. */
const online = (src: string) => `https://raw.githubusercontent.com/${REPO}/main/public${src}`;
export const pictureOnline = (name: string) => (name === "own" ? "/your-photo.jpg" : online(pictureSrc(name)));

/** Video mẫu, không có tiếng. */
export const VIDEOS: Record<string, string> = { "one-day-out": "One day out", lamp: "Desk lamp", radio: "Radio" };
export const videoSrc = (name: string) => `/art/${name}.webm`;
export const videoOnline = (name: string) => (name === "own" ? "/your-video.mp4" : online(videoSrc(name)));
