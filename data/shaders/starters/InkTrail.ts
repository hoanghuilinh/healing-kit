// `previousFrame` hands this layer its own last picture. Keep most of it, lay the new stroke on top, and you have a trail.
// The stroke is a line and not a dot: from where the pointer was one frame ago to where it is now. A fast hand leaves no gaps.
import { defineShader, previousFrame, wgsl } from "shaders/std";
import { sdSegment } from "shaders/std/wgsl";

export default defineShader({
  name: "InkTrail",
  props: {
    ink: { default: "#ff5a1f", description: "Color of the ink", ui: { type: "color", label: "Ink" } },
    fade: { default: 0.96, description: "How much of it is left after each frame", ui: { type: "range", min: 0.8, max: 0.999, step: 0.001, label: "Stays" } },
    size: { default: 0.03, description: "How wide the brush is, as a part of the height", ui: { type: "range", min: 0.005, max: 0.1, step: 0.001, label: "Brush" } },
  },
  inputs: { sdSegment, last: previousFrame() },
  paint: wgsl`
    let square = vec2f(aspect, 1.0);
    let d = sdSegment(uv * square, pointer * square, (pointer - pointerVelocity * dt) * square);
    let stroke = (1.0 - smoothstep(size * 0.5, size, d)) * min(length(pointerVelocity) * 4.0, 1.0);
    // What was there fades in how much it covers, never in its color.
    let before = last(uv);
    let kept = before.a * fade;
    let laid = stroke * ink.a;
    let alpha = laid + kept * (1.0 - laid);
    let rgb = (ink.rgb * laid + before.rgb * kept * (1.0 - laid)) / max(alpha, 0.0001);
    return vec4f(rgb, alpha);
  `,
});
