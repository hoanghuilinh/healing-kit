import type { Shape } from "./controls";
import { isMotion, readMotion, spanOf, writeMotion, type Swing } from "./motion";

/** Một núm của hình. `default` là số gói shaders tự dùng khi code không ghi. */
export interface Param {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  default: number;
  /** Chính nó là tốc độ, không tự chạy được. */
  still?: boolean;
  /** Chỉ thấy được khi mặt khối có vân: quả cầu trơn thì xoay cũng như không. */
  grain?: boolean;
}
interface Kind {
  label: string;
  family: "Flat" | "Solid" | "Your own";
  params: Param[];
  /** Hình tự xoay khi vừa chọn. Khối tròn đều thì xoay cũng như không. */
  turns?: boolean;
  /** Từng số của hình có tự chạy hay đi theo con trỏ được không. Gói shaders chỉ làm vậy với khối đặc. */
  moves?: boolean;
}

const size = (key: string, label: string, value: number, max = 0.6, min = 0.02): Param => ({ key, label, min, max, step: 0.01, default: value });
const angle = (key: string, label: string, value = 0): Param => ({ key, label, min: -180, max: 180, step: 1, default: value });
const count = (key: string, label: string, value: number, min: number, max: number): Param => ({ key, label, min, max, step: 1, default: value });
const part = (key: string, label: string, value: number, max = 100, min = 0, step = 1): Param => ({ key, label, min, max, step, default: value });
const pace: Param = { ...part("speed", "Shape speed", 1, 4, 0, 0.1), still: true };
const tilt = (x = 0, y = 0, z = 0) => [angle("rotX", "Lean", x), angle("rotY", "Turn", y), angle("rotZ", "Roll", z)];

const round = (label: string, ...params: Param[]): Kind => ({ label, family: "Flat", params });
const flat = (label: string, ...params: Param[]): Kind => round(label, ...params, { ...angle("rotation", "Rotation"), min: 0, max: 360 });
const still = (label: string, ...params: Param[]): Kind => ({ label, family: "Solid", params, moves: true });
const solid = (label: string, ...params: Param[]): Kind => ({ ...still(label, ...params), turns: true });

/** Hình của các shader vật liệu. */
const MATERIAL: Record<string, Kind> = {
  circleSDF: round("Circle", size("radius", "Radius", 0.35)),
  ellipseSDF: flat("Ellipse", size("radius", "Width", 0.38), size("height", "Height", 0.25)),
  roundedRectSDF: flat("Rounded rect", size("radius", "Width", 0.36), size("height", "Height", 0.25), size("rounding", "Rounding", 0.06, 0.3, 0)),
  polygonSDF: flat("Polygon", size("radius", "Radius", 0.38), count("sides", "Sides", 6, 3, 12), size("rounding", "Rounding", 0.1, 1, 0)),
  starSDF: flat("Star", size("radius", "Radius", 0.4), count("sides", "Points", 5, 3, 16), size("innerRatio", "Depth", 0.5, 0.95, 0.1)),
  flowerSDF: flat("Flower", size("radius", "Radius", 0.38), count("sides", "Petals", 6, 3, 16), size("innerRatio", "Depth", 0.55, 0.95, 0.1)),
  heartSDF: flat("Heart", size("radius", "Radius", 0.35)),
  ringSDF: round("Ring", size("radius", "Radius", 0.3), size("innerRatio", "Thickness", 0.1, 0.3, 0.01)),
  arcSDF: flat("Arc", size("radius", "Radius", 0.36), count("aperture", "Opening", 270, 10, 360)),
  crossSDF: flat("Cross", size("radius", "Radius", 0.36), size("innerRatio", "Thickness", 0.12, 0.4, 0.01), size("rounding", "Rounding", 0.04, 0.2, 0)),
  crescentSDF: flat("Crescent", size("radius", "Radius", 0.36), size("innerRatio", "Bite", 0.85, 1.2, 0.3), size("offset", "Bite offset", 0.16, 0.5, 0.01)),
  teardropSDF: flat("Teardrop", size("radius", "Radius", 0.22), size("height", "Height", 0.42, 0.7, 0.1)),
  vesicaSDF: flat("Leaf", size("radius", "Radius", 0.5, 1), size("innerRatio", "Spread", 0.5, 0.95, 0.05)),
  trapezoidSDF: flat("Trapezoid", size("innerRatio", "Top width", 0.2), size("radius", "Bottom width", 0.38), size("height", "Height", 0.25)),
  parallelogramSDF: flat("Parallelogram", size("radius", "Width", 0.34), size("height", "Height", 0.2), size("offset", "Skew", 0.16, 0.4, -0.4)),

  sphere3D: still("Sphere", size("radius", "Radius", 0.35), ...tilt().map((param) => ({ ...param, grain: true }))),
  cube3D: solid("Cube", size("sizeX", "Width", 0.27), size("sizeY", "Height", 0.27), size("sizeZ", "Depth", 0.27), size("rounding", "Rounding", 0.02, 0.2, 0), ...tilt(25, 35)),
  torus3D: solid("Torus", size("radius", "Radius", 0.3), size("tube", "Tube", 0.12, 0.25), ...tilt(55)),
  capsule3D: solid("Capsule", size("radius", "Radius", 0.16, 0.4), size("height", "Length", 0.2), ...tilt(0, 0, 35)),
  cylinder3D: solid("Cylinder", size("radius", "Radius", 0.22), size("height", "Height", 0.26), size("rounding", "Rounding", 0.02, 0.2, 0), ...tilt(60, 0, 30)),
  cone3D: solid("Cone", size("radius", "Base", 0.3), size("topRadius", "Tip", 0.02, 0.5, 0), size("height", "Height", 0.3), ...tilt(25, 0, 15)),
  pyramid3D: solid("Pyramid", size("size", "Base", 0.3), size("height", "Height", 0.45, 0.8), ...tilt(-10, 30)),
  prism3D: solid("Prism", size("radius", "Radius", 0.28), size("height", "Height", 0.14), ...tilt(25, 30)),
  octahedron3D: solid("Octahedron", size("radius", "Radius", 0.42), ...tilt(10, 25)),
  dodecahedron3D: solid("Dodecahedron", size("radius", "Radius", 0.34), ...tilt(20, 10)),
  diamond3D: solid("Diamond", size("radius", "Radius", 0.3), size("height", "Height", 0.42), ...tilt(15)),
  gem3D: solid("Cut gem", size("radius", "Radius", 0.3), size("height", "Height", 0.32), count("facets", "Facets", 8, 3, 16), ...tilt(15)),
  ellipsoid3D: solid("Ellipsoid", size("radiusX", "Width", 0.38), size("radiusY", "Height", 0.22), size("radiusZ", "Depth", 0.3), ...tilt(0, 0, 20)),
  hemisphere3D: solid("Half sphere", size("radius", "Radius", 0.4), size("cut", "Cut", 0, 0.35, -0.35), ...tilt(30)),
  link3D: solid("Chain link", size("radius", "Radius", 0.18), size("length", "Length", 0.15), size("tube", "Tube", 0.08, 0.2), ...tilt(20, 30)),
  helix3D: solid("Helix", size("radius", "Radius", 0.22), size("tube", "Tube", 0.06, 0.15), size("pitch", "Pitch", 0.16, 0.4, 0.05), ...tilt(20)),
  ribbon3D: still("Ribbon", size("width", "Width", 0.15, 0.4), size("thickness", "Thickness", 0.03, 0.1, 0.01), size("length", "Length", 0.38, 0.6), size("wave", "Wave", 0.1, 0.3, 0), count("waveFrequency", "Folds", 7, 1, 16), count("twist", "Twist", 140, 0, 360), pace, ...tilt(12, 18)),
  blob3D: still("Blob", size("radius", "Radius", 0.3), size("wobble", "Wobble", 0.07, 0.2, 0), count("wobbliness", "Bumps", 5, 1, 12), pace, ...tilt()),
  metaballs3D: still("Drops", count("balls", "Drops", 4, 1, 8), size("ballRadius", "Drop size", 0.16, 0.3), size("spread", "Spread", 0.2, 0.5, 0), size("blend", "Merge", 0.12, 0.3, 0), pace, ...tilt()),
  gyroscope3D: still("Gyroscope", size("radius", "Radius", 0.34), size("width", "Ring width", 0.1, 0.25), { ...size("thickness", "Ring thickness", 0.028, 0.08, 0.004), step: 0.002 }, { ...size("rounding", "Ring rounding", 0.006, 0.02, 0), step: 0.001 }, size("core", "Core", 0.14, 0.3, 0), pace, ...tilt(15)),

  svg: { label: "Your SVG, flat", family: "Your own", params: [] },
  svgExtrude3D: { label: "Your SVG, solid", family: "Your own", turns: true, moves: true, params: [size("depth", "Depth", 0.12, 0.4), { ...size("bevel", "Bevel", 0.02, 0.08, 0), step: 0.005 }, ...tilt(15, 30)] },
  mesh3D: { label: "Your 3D model", family: "Your own", turns: true, moves: true, params: [{ ...size("size", "Size", 0.42, 1, 0.05) }, ...tilt()] },
};

const spin = (value: number) => part("spinY", "Spin", value, 1, -1, 0.01);
const form = (label: string, ...params: Param[]): Kind => ({ label, family: "Solid", params });
/** Hình của Form 3D, dùng thang số riêng từ 0 tới 100. */
const WRAPPED: Record<string, Kind> = {
  ribbon: form("Ribbon", part("angle", "Angle", 0, 360), part("twist", "Twist", 50), part("width", "Width", 40), part("thickness", "Thickness", 20), part("seed", "Seed", 0)),
  sphere: form("Sphere", part("radius", "Radius", 60), spin(0.1)),
  torus: form("Torus", part("outerRadius", "Radius", 60), part("tubeRadius", "Tube", 25), angle("rotX", "Lean", -90), spin(0.05)),
  box: form("Box", part("sizeX", "Width", 50), part("sizeY", "Height", 50), part("sizeZ", "Depth", 50), part("rounding", "Rounding", 20), angle("rotX", "Lean", 15), spin(0.1)),
  capsule: form("Capsule", part("radius", "Radius", 25), part("height", "Length", 80), angle("rotX", "Lean"), spin(0.1)),
  mobius: form("Mobius strip", part("ringRadius", "Radius", 60), part("halfWidth", "Width", 30), part("thickness", "Thickness", 8), angle("rotX", "Lean", -30), spin(0.05)),
};

const TURNING: Swing = { type: "auto-animate", mode: "loop", outputMin: 0, outputMax: 360, speed: 0.1, easing: "linear" };

/** Hình lấy từ một file: thông số nào giữ địa chỉ, mẫu để thử trước khi người dùng chọn file của mình, và chỗ để điền trong code. */
interface FromFile {
  what: "logo" | "model";
  key: "svgUrl" | "meshUrl";
  sample: string;
  yours: string;
}
const LOGO: FromFile = { what: "logo", key: "svgUrl", sample: "/art/logo.svg", yours: "/your-logo.svg" };
const MODEL: FromFile = { what: "model", key: "meshUrl", sample: "/art/pear.glb", yours: "/your-model.glb" };
const FILES: Record<string, FromFile> = { svg: LOGO, svgExtrude3D: LOGO, mesh3D: MODEL };
export const fileOf = ({ type }: Shape): FromFile | undefined => FILES[type];
/** File này đổ vào hình đang có thì thành hình gì. Logo phẳng hay đặc thì theo hình mà nó thay. */
export const typeFor = (what: FromFile["what"], { type }: Shape) => (FILES[type]?.what === what ? type : what === "model" ? "mesh3D" : type.endsWith("SDF") ? "svg" : "svgExtrude3D");

/** Bộ hình ứng với giá trị này: vật liệu hay Form 3D. */
export const shapesLike = (shape: Shape) => (shape.type in WRAPPED ? WRAPPED : MATERIAL);
/** Những hình mà một núm nhận được. */
export const shapesFor = ({ default: base, models }: { default: Shape; models?: false }) => Object.entries(shapesLike(base)).filter(([type]) => models !== false || FILES[type] !== MODEL);
export const paramsOf = (shape: Shape) => shapesLike(shape)[shape.type].params;
/** Từng số của hình này có tự chạy hay đi theo con trỏ được không. */
export const canRun = (shape: Shape) => Boolean(shapesLike(shape)[shape.type].moves);

/** Hình lúc vừa chọn: hình ban đầu thì giữ nguyên như trong file, hình khác thì theo số mặc định. */
export function shapeOf(base: Shape, type: string): Shape {
  if (type === base.type) return base;
  const { params, turns } = shapesLike(base)[type];
  return {
    type,
    ...(FILES[type] && { [FILES[type].key]: FILES[type].sample }),
    ...Object.fromEntries(params.filter((p) => p.default !== 0).map((p) => [p.key, p.default])),
    ...(turns && { rotY: TURNING }),
  };
}

/** Thước của một con số trong hình, để núm chuyển động dùng. */
export const trackOf = ({ key: prop, min, max, step }: Param) => ({ prop, min, max, step });

const word = (value: unknown) => (isMotion(value) ? writeMotion(value).replaceAll(" ", "~") : String(value));
/** "torus3D radius_0.3 rotY_loop~0~360~0.1~linear": tên hình rồi những số khác với lúc vừa chọn. */
export function writeShape(base: Shape, shape: Shape) {
  const start = shapeOf(base, shape.type);
  const changed = paramsOf(shape).filter(({ key, default: own }) => word(shape[key] ?? own) !== word(start[key] ?? own));
  return [shape.type, ...changed.map(({ key }) => `${key}_${word(shape[key])}`)].join(" ");
}

export function readShape(control: Parameters<typeof shapesFor>[0], text: string): Shape {
  const base = control.default;
  const [type, ...words] = text.split(" ");
  if (!shapesFor(control).some(([one]) => one === type)) return base;
  const shape = { ...shapeOf(base, type) };
  for (const one of words) {
    const [key, raw] = one.split("_");
    const param = paramsOf(shape).find((p) => p.key === key);
    if (!param || !raw) continue;
    const motion = canRun(shape) && !param.still && readMotion(raw.replaceAll("~", " "), spanOf(trackOf(param)));
    if (motion) shape[key] = motion;
    else if (Number.isFinite(Number(raw))) shape[key] = Math.min(param.max, Math.max(param.min, Number(raw)));
  }
  return shape;
}
