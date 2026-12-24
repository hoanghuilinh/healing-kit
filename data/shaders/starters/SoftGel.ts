// `surface` fills a shape, flat or solid. `shapeDistance` says how deep inside it this pixel is, `shapeSlope` which way the nearest edge lies, and light does the rest.
import { defineShader, wgsl } from "shaders/std";
import { aaFill, fresnel, normalFromHeight } from "shaders/std/wgsl";

export default defineShader({
  name: "SoftGel",
  props: {
    tint: { default: "#7aa8ff", description: "Color of the gel", ui: { type: "color", label: "Tint", group: "Color" } },
    gloss: { default: 0.6, description: "How bright the highlight is", ui: { type: "range", min: 0, max: 1, step: 0.01, label: "Gloss", group: "Color" } },
    round: { default: 0.2, description: "How far in from the edge it goes on curving", ui: { type: "range", min: 0.02, max: 0.5, step: 0.01, label: "Roundness", group: "Color" } },
  },
  inputs: { aaFill, fresnel, normalFromHeight },
  surface: wgsl`
    // Steep at the edge, flat once you are far enough in. That is what makes it a pillow and not a tent.
    let steep = 1.0 - smoothstep(0.0, round, -shapeDistance);
    let n = normalFromHeight(-shapeSlope * steep * 1.6, 0.6);
    let light = normalize(vec3f(-0.4, -0.6, 0.7));
    let diffuse = 0.45 + 0.55 * max(dot(n, light), 0.0);
    // Some of the light goes in on one side and comes out on the other. That is the difference to paint.
    let through = max(dot(n.xy, -light.xy), 0.0) * 0.9;
    let spec = pow(max(dot(reflect(-light, n), vec3f(0.0, 0.0, 1.0)), 0.0), 40.0) * gloss;
    let rim = fresnel(n.z, 0.04) * 0.5;
    return vec4f(tint.rgb * (diffuse + through) + vec3f(spec + rim), aaFill(shapeDistance));
  `,
});
