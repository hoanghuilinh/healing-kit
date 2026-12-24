// `map` answers one question: which place in the picture should be shown here? Return `uv` and nothing changes.
import { defineShader, wgsl } from "shaders/std";

export default defineShader({
  name: "RippleWarp",
  props: {
    center: { default: { x: 0.5, y: 0.5 }, description: "Where the rings start", ui: { type: "position", label: "Center" } },
    amount: { default: 0.015, description: "How much they bend the picture", ui: { type: "range", min: 0, max: 0.06, step: 0.001, label: "Amount" } },
    rings: { default: 30, description: "How close together they are", ui: { type: "range", min: 5, max: 80, step: 1, label: "Rings" } },
  },
  map: wgsl`
    let d = (uv - center) * vec2f(aspect, 1.0);
    let r = length(d);
    // Nothing at the very middle, where there is no outward, and nothing far away.
    let reach = smoothstep(0.0, 0.1, r) * smoothstep(0.8, 0.0, r);
    let wave = sin(r * rings - time * 3.0) * amount * reach;
    return uv + d / max(r, 1e-5) * wave / vec2f(aspect, 1.0);
  `,
});
