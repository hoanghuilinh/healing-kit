// `text` draws the words, and `blur` takes that drawing and softens it. Both can be read like any picture.
import { blur, defineShader, p, text, wgsl } from "shaders/std";

const title = text(p("label"), { font: "700 Inter, system-ui, sans-serif", size: 0.22 });

export default defineShader({
  name: "GlowTitle",
  props: {
    label: { default: "Tonight", description: "What it says. A new line is \\n", ui: { type: "text", label: "Text", group: "Text" } },
    color: { default: "#ff3d9a", description: "Color of the light", ui: { type: "color", label: "Light", group: "Color" } },
    tube: { default: "#ff3d9a", description: "Color of the letters. A real tube is nearly white", ui: { type: "color", label: "Letters", group: "Color" } },
    glow: { default: 24, description: "How far the light spreads", ui: { type: "range", min: 0, max: 80, step: 1, label: "Glow", group: "Color" } },
  },
  inputs: { title, halo: blur(title, { radius: p("glow") }) },
  paint: wgsl`
    let core = title(uv).a;
    let soft = halo(uv).a;
    return vec4f(color.rgb * soft * 2.0 + tube.rgb * core, clamp(core + soft, 0.0, 1.0));
  `,
});
