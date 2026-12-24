// `events` keeps the last eight presses. For each one, e.xy is where it was and e.z how many seconds ago.
import { defineShader, events, wgsl } from "shaders/std";

export default defineShader({
  name: "ClickRipples",
  props: {
    color: { default: "#ffffff", description: "Color of the rings", ui: { type: "color", label: "Color" } },
    width: { default: 0.006, description: "How wide a ring is, as a part of the height", ui: { type: "range", min: 0.002, max: 0.08, step: 0.001, label: "Width" } },
    fill: { default: 0, description: "How much color stays inside a ring", ui: { type: "range", min: 0, max: 1, step: 0.01, label: "Fill" } },
    speed: { default: 0.5, description: "How fast a ring grows", ui: { type: "range", min: 0.1, max: 2, step: 0.01, label: "Ring speed" } },
  },
  inputs: { clicks: events("click", { max: 8, maxAge: 3 }) },
  paint: wgsl`
    var c = 0.0;
    for (var i = 0; i < 8; i++) {
      let e = clicks(i);
      if (e.z < 0.0) { continue; }
      let d = length((uv - e.xy) * vec2f(aspect, 1.0)) - e.z * speed;
      let ring = 1.0 - smoothstep(width * 0.5, width * 0.5 + 0.003, abs(d));
      let inside = 1.0 - smoothstep(0.0, 0.003, d);
      c += max(ring, inside * fill) * exp(-e.z * 1.5);
    }
    return vec4f(color.rgb, clamp(c, 0.0, 1.0));
  `,
});
