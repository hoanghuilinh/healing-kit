import data from "@/data/mixes.json";

/** Những chồng lớp có sẵn để bắt đầu. Cái đầu là cái hiện ra khi mở trang. */
export const MIXES = data.start;
/** Kho cho nút "Surprise me". Chồng nào cũng đã được nhìn bằng mắt rồi mới vào đây. */
export const SURPRISES = data.surprise;
/** Tên ảnh của một chồng trong `public/shaders`. */
export const mixImage = (id: string) => `mix-${id}`;
