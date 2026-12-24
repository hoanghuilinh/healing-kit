// Tên và lời giới thiệu, không kèm dữ liệu. Mã chạy trong trình duyệt lấy từ đây.
export interface ShaderEntry {
  id: string;
  title: string;
  kind: string;
  group: ShaderGroup;
  tags: string[];
}
export type ShaderGroup = keyof typeof shaderGroups;

/** Nhóm, theo thứ tự trên trang. `first` là những món treo ở hàng đầu, phần còn lại xếp theo tên. */
export const shaderGroups = {
  textures: { title: "Textures", line: "Backgrounds and fills that draw themselves.", first: ["aurora", "mesh-gradient", "satin", "flowing-gradient", "marble", "godrays", "prism", "sine-wave", "strands", "plasma", "erosion-noise", "blob"] },
  materials: { title: "Materials", line: "Glass, chrome, neon and water, poured into any shape or your own logo.", first: ["liquid-metal", "glass", "crystal", "chrome", "neon", "prismatic-glass", "plastic", "water"] },
  pointer: { title: "Pointer", line: "They answer a cursor or a finger, or live a life of their own.", first: ["ink-flow", "smoke-flow", "shatter", "chroma-flow", "boids", "liquify"] },
  stylize: { title: "Stylize", line: "Make a picture look printed, painted or broadcast.", first: ["halftone", "engraving", "particle-field", "glow", "gradient-map", "dither", "chalkboard", "ascii"] },
  distortions: { title: "Distortions", line: "Bend, fold and repeat whatever is underneath.", first: ["fluted-glass", "flow-field", "form-3d", "kaleidoscope", "displacement-map", "polar-coordinates"] },
  transitions: { title: "Transitions", line: "Ways to get from one picture to the next.", first: ["noise-dissolve", "page-peel", "iris-wipe", "barn-doors"] },
  blurs: { title: "Blurs", line: "Focus, motion and depth for any picture.", first: ["bokeh-blur", "zoom-blur", "diffuse-blur", "progressive-blur"] },
  color: { title: "Color", line: "Grade a picture the way a film lab would.", first: ["tritone", "duotone", "film-stock", "solarize"] },
  shapes: { title: "Shapes", line: "Clean geometry with a fill, a stroke and soft edges.", first: ["flower", "star", "crescent", "heart"] },
  starters: { title: "Starters", line: "Short shaders with all of their code in the file. Change a line right here and watch what it does, or begin your own from one.", first: ["galaxy-drift", "curtain", "ink-fall", "fireflies", "logo-swarm", "break-and-mend", "glow-title", "pond-ripples"] },
  utilities: { title: "Utilities", line: "Puts several layers in one, to treat them as a single thing.", first: [] as string[] },
};
export const groupKeys = Object.keys(shaderGroups) as ShaderGroup[];
