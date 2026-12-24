// `blur` and `bloom` are done by the engine, once each. The rest is one question per pixel: how far is it from the sharp band?
import { bloom, blur, child, defineShader, p, wgsl } from "shaders/std";

export default defineShader({
  name: "DreamyFocus",
  props: {
    focus: { default: 0.5, description: "Where the sharp band is, from 0 at the top to 1 at the bottom", ui: { type: "range", min: 0, max: 1, step: 0.01, label: "Focus height" } },
    softness: { default: 40, description: "How blurred everything else is", ui: { type: ["range", "map"], min: 0, max: 100, step: 1, label: "Softness" } },
    glow: { default: 0.6, description: "How much the bright parts glow outside the band", ui: { type: "range", min: 0, max: 2, step: 0.01, label: "Glow" } },
  },
  inputs: { soft: blur(child, { radius: p("softness") }), halo: bloom(child, { threshold: 0.7, radius: 40 }) },
  effect: wgsl`
    let band = smoothstep(0.05, 0.3, abs(uv.y - focus));
    let base = mix(child, soft(uv), band);
    return vec4f(base.rgb + halo(uv).rgb * glow * band, base.a);
  `,
});
