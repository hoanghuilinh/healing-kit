// `pointerTrail` remembers where the pointer has been and lets it fade. `blackbody` turns that into the colors of hot metal: red, then orange, then nearly white.
import { defineShader, pointerTrail, wgsl } from "shaders/std";
import { blackbody } from "shaders/std/wgsl";

export default defineShader({
  name: "CursorHeat",
  props: {
    strength: { default: 0.8, description: "How hot it gets", ui: { type: "range", min: 0, max: 1, step: 0.01, label: "Heat" } },
  },
  inputs: { blackbody, trail: pointerTrail({ decay: 0.7, radius: 0.05 }) },
  effect: wgsl`
    let h = trail(uv).x * strength;
    return vec4f(child.rgb + blackbody(h) * h, child.a);
  `,
});
