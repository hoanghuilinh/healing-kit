// The height of the water is a grid of 192 cells. `op.wave` passes each bump on to its neighbors, `op.splat` pushes the water where the pointer moves, and `slope` says which way it leans.
import { defineShader, op, p, pointer, pointerSpeed, simulate, wgsl } from "shaders/std";

export default defineShader({
  name: "PondRipples",
  props: {
    intensity: { default: 0.04, description: "How much the ripples bend the picture", ui: { type: "range", min: 0, max: 0.2, step: 0.001, label: "Intensity" } },
    shine: { default: 0, description: "How much they catch the light", ui: { type: "range", min: 0, max: 2, step: 0.01, label: "Shine" } },
    radius: { default: 0.5, description: "How large the finger in the water is", ui: { type: "range", min: 0.1, max: 1, step: 0.1, label: "Finger" } },
    decay: { default: 6, description: "How soon the water is calm again", ui: { type: "range", min: 0, max: 20, step: 0.1, label: "Decay" } },
  },
  inputs: {
    field: simulate.grid({
      resolution: 192,
      history: 2,
      step: [op.wave({ damping: p("decay") }), op.splat({ at: pointer(), amount: pointerSpeed({ max: 2 }), radius: p("radius") })],
      derive: { slope: op.gradient() },
    }),
  },
  effect: wgsl`
    let s = field.slope(uv).xy;
    let bent = textureSampleLevel(childTexture, childSampler, uv + s * intensity, 0.0);
    return vec4f(bent.rgb + max(-s.x - s.y, 0.0) * shine * bent.a, bent.a);
  `,
});
