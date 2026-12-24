// `shape` returns how far this pixel is from the edge, less than nothing on the inside. The fill, the stroke, the position and the angle come from the engine.
import { defineShader, wgsl } from "shaders/std";
import { sdRoundBox } from "shaders/std/wgsl";

export default defineShader({
  name: "Pill",
  props: {
    width: { default: 0.4, description: "Half its width, as a part of the frame", ui: { type: "range", min: 0.05, max: 1, step: 0.01, label: "Width", group: "Shape" } },
    height: { default: 0.15, description: "Half its height, as a part of the frame", ui: { type: "range", min: 0.05, max: 1, step: 0.01, label: "Height", group: "Shape" } },
  },
  inputs: { sdRoundBox },
  shape: wgsl`
    let d = sdRoundBox(p, vec2f(width, height), height);
    return d;
  `,
  bounds: { size: { width: "width", height: "height" } },
});
