// Nhóm Shape Effects: một chất liệu bọc lên một hình khối. `shape` đổi được sang hình khác hoặc logo SVG.
const spin = (speed) => `{ type: "auto-animate", mode: "loop", outputMin: 0, outputMax: 360, speed: ${speed}, easing: "linear" }`;
const rock = (from, to, speed = 0.4) => `{ type: "auto-animate", mode: "ping-pong", outputMin: ${from}, outputMax: ${to}, speed: ${speed} }`;

export default {
  BrushedMetal: {
    kind: "combed steel",
    about: "Metal combed in one direction, so the light smears into long streaks. Steel here, brass with two colors changed.",
    tags: ["metal", "steel", "aluminium", "brass", "3d", "logo"],
    bg: "bg-[#1a1c20]",
    layers: `<BrushedMetal lightColor="#f2dcc0" darkColor="#3a2415" brushAngle={90} anisotropy={0.6} environment={1.5} shape={{ type: "torus3D", radius: 0.27, tube: 0.12, rotX: 58, rotY: ${rock(-24, 24, 0.3)} }} {...look} />`,
  },
  CarbonFiber: {
    kind: "woven carbon",
    about: "Woven carbon under a clear coat. The sheen flips from thread to thread as the shape turns.",
    tags: ["carbon", "weave", "car", "racing", "3d", "logo"],
    labels: { lightColor: "Fiber color" },
    bg: "bg-[#3a3d42]",
    layers: `<CarbonFiber weaveScale={22} fiberSheen={1.4} shape={{ type: "cube3D", sizeX: 0.24, sizeY: 0.24, sizeZ: 0.24, rounding: 0.06, rotX: 24, rotY: ${spin(0.12)} }} {...look} />`,
  },
  Chrome: {
    kind: "mirror chrome",
    about: "Polished chrome in a photo studio, with a hint of amber and ice where the reflections break.",
    tags: ["chrome", "metal", "mirror", "y2k", "3d", "logo"],
    bg: "bg-[#0f1013]",
    layers: `<Chrome curvature={0.8} waviness={0.3} shape={{ type: "blob3D", radius: 0.31, wobble: 0.08, wobbliness: 4, speed: 0.6 }} {...look} />`,
  },
  Crystal: {
    kind: "cut crystal lens",
    about: "A cut stone that breaks up whatever is behind it. Lay it over a picture or a gradient.",
    tags: ["crystal", "diamond", "gem", "refraction", "lens"],
    layers: `
      <MeshGradient
        stops={[
          { color: "#12355b", position: 0 },
          { color: "#2a7f9e", position: 0.35 },
          { color: "#f6c28b", position: 0.7 },
          { color: "#d1495b", position: 1 },
        ]}
      />
      <Crystal facets={9} refraction={1.2} dispersion={0.9} highlights={0.9} shape={{ type: "gem3D", radius: 0.34, height: 0.34, facets: 8, rotX: 24, rotY: ${spin(0.1)} }} {...look} />`,
  },
  Emboss: {
    kind: "pressed into paper",
    about: "Presses a shape into whatever is under it, or lifts it out. Paper, leather, a wall.",
    tags: ["emboss", "deboss", "letterpress", "paper", "stationery"],
    dark: false,
    layers: `
      <SolidColor color="#efe3cf" />
      <Paper roughness={0.45} grainScale={0.8} />
      <Emboss depth={-0.8} lightAngle={235} lightIntensity={0.9} shadowIntensity={0.5} shape={{ type: "flowerSDF", radius: 0.36, sides: 8, innerRatio: 0.55 }} {...look} />`,
  },
  Frost: {
    kind: "block of ice",
    about: "Clear ice, deep blue where it is thick, with frost creeping in from the edges.",
    tags: ["ice", "frozen", "winter", "cold", "3d", "logo"],
    bg: "bg-[#0a1622]",
    layers: `<Frost iceColor="#5cc4f2" density={3} absorption={0.8} frostAmount={0.7} sparkle={0.8} shape={{ type: "octahedron3D", radius: 0.42, rotX: 14, rotY: ${spin(0.1)} }} {...look} />`,
  },
  Glass: {
    kind: "solid glass",
    about: "A piece of clear glass, lying on your picture and bending it the way glass does.",
    tags: ["glass", "lens", "refraction", "liquid glass", "3d", "logo"],
    src: "/art/dunes.webp",
    layers: `<Glass refraction={1.1} thickness={0.5} aberration={0.5} highlight={0.3} fresnel={0.15} shape={{ type: "sphere3D", radius: 0.34 }} {...look} />`,
  },
  Goo: {
    kind: "wet slime",
    about: "Blobs of something wet that stick together and more or less hold a shape.",
    tags: ["slime", "goo", "liquid", "jelly", "3d", "logo"],
    bg: "bg-[#f3e9d6]",
    dark: false,
    layers: `<Goo gooColor="#8fce3f" translucency={0.7} blobScale={0.26} bulge={1.2} wetness={2.6} containment={0.94} shape={{ type: "heartSDF", radius: 0.34 }} {...look} />`,
  },
  Heatmap: {
    kind: "thermal glow",
    about: "Heat moving through a shape, as a thermal camera would see it.",
    tags: ["heat", "thermal", "glow", "infrared", "logo"],
    bg: "bg-[#02010f]",
    layers: `<Heatmap innerGlow={0.6} outerGlow={0.35} contour={0.6} shape={{ type: "flowerSDF", radius: 0.36, sides: 6, innerRatio: 0.5 }} {...look} />`,
  },
  Hologram: {
    kind: "sci-fi hologram",
    about: "A projection that hums, flickers and never quite holds still. Any shape, or your logo.",
    tags: ["hologram", "sci-fi", "scanlines", "projection", "3d", "logo"],
    bg: "bg-[#02090c]",
    layers: `<Hologram color="#6ff2d8" brightness={2.2} depthLines={0.7} scanlines={0.6} shape={{ type: "gyroscope3D", radius: 0.36, speed: 0.6, rotX: 18 }} {...look} />`,
  },
  Holographic: {
    kind: "holographic sticker",
    about: "Foil that throws a different color from every angle, with a little glitter in it.",
    tags: ["foil", "sticker", "iridescent", "rainbow", "badge", "logo"],
    bg: "bg-[#ece8e1]",
    dark: false,
    layers: `<Holographic foilScale={1.2} saturation={0.7} crinkle={0.6} sparkle={0.6} shape={{ type: "starSDF", radius: 0.38, sides: 12, innerRatio: 0.82, rotation: 8 }} {...look} />`,
  },
  Irradiance: {
    kind: "light spilling round a shape",
    about: "Colored lamps behind a dark shape. The light catches the edges and spills across the wall.",
    tags: ["light", "backlight", "eclipse", "glow", "shadow", "logo"],
    layers: `
      <SolidColor color="#0d0c12" />
      <Irradiance
        lights={[
          { position: { x: 0.24, y: 0.2 }, color: "#ff8a3c", intensity: 4 },
          { position: { x: 0.8, y: 0.8 }, color: "#19c2ae", intensity: 4 },
        ]}
        reach={5}
        lightRange={2}
        core={1.4}
        shape={{ type: "ringSDF", radius: 0.26, innerRatio: 0.12 }}
        {...look}
      />`,
  },
  LightEdge: {
    kind: "light around an edge",
    about: "Light that runs around the outline of a shape. Around a card, it says: this one.",
    tags: ["border", "glow", "edge", "card", "highlight", "logo"],
    bg: "bg-[#0b0a10]",
    layers: `
      <LightEdge
        stops={[
          { color: "#ff7a45", position: 0 },
          { color: "#ffd98f", position: 0.5 },
          { color: "#2ec4b6", position: 1 },
        ]}
        thickness={0.2}
        bloom={0.45}
        spots={3}
        speed={0.8}
        shape={{ type: "roundedRectSDF", radius: 0.42, height: 0.28, rounding: 0.1 }}
        {...look}
      />`,
  },
  LiquidMetal: {
    kind: "flowing chrome",
    about: "Molten chrome that keeps flowing while it holds the shape you gave it.",
    tags: ["liquid", "metal", "chrome", "mercury", "3d", "logo"],
    bg: "bg-[#d9d6d0]",
    dark: false,
    layers: `<LiquidMetal turbulence={0.9} ripple={3} speed={0.5} dispersion={0.4} shape={{ type: "metaballs3D", balls: 5, ballRadius: 0.16, spread: 0.2, blend: 0.14, speed: 0.6 }} {...look} />`,
  },
  Nebula: {
    kind: "galaxy in a marble",
    about: "Clouds of gas and a few stars, sealed inside polished glass.",
    tags: ["space", "galaxy", "nebula", "marble", "planet", "3d"],
    bg: "bg-[#05060d]",
    layers: `<Nebula coreColor="#ffd9a0" gasColor="#e2543f" veilColor="#14506b" stars={0.35} glow={0.2} cavity={0.45} dust={0.7} gasScale={0.45} shape={{ type: "sphere3D", radius: 0.38 }} {...look} />`,
  },
  Neon: {
    kind: "neon sign",
    about: "A bent glass tube with gas in it, and its glow on the bricks behind.",
    tags: ["neon", "sign", "glow", "tube", "bar", "logo"],
    layers: `
      <BrickPattern colorBrick="#1a1210" colorMortar="#0b0706" cellsX={9} cellsY={14} mortar={0.08} variation={0.5} />
      <Neon color="#ff5a3c" secondaryColor="#ffb05c" glowColor="#ff4a2e" tubeThickness={0.24} intensity={2} glowIntensity={1.1} glowRadius={0.4} flickerSpeed={1.2} flickerAmount={0.16} shape={{ type: "heartSDF", radius: 0.32 }} {...look} />`,
  },
  Obsidian: {
    kind: "black iridescent glass",
    about: "Glass that is nearly black until a side turns away from you. Then it burns with color.",
    tags: ["black", "iridescent", "glass", "dark", "3d", "logo"],
    bg: "bg-[#17171c]",
    layers: `<Obsidian iridescence={1.2} rimWidth={0.7} gloss={0.6} shape={{ type: "dodecahedron3D", radius: 0.33, rotX: 18, rotY: ${spin(0.12)} }} {...look} />`,
  },
  Particles: {
    kind: "swarm in a shape",
    about: "Thousands of points that settle into a shape, scatter from the pointer and drift back home.",
    tags: ["particles", "swarm", "dots", "pointer", "3d", "logo"],
    bg: "bg-[#0d0f14]",
    layers: `<Particles colorA="#ffd08a" colorB="#ff6a4d" count={14000} size={2.2} particleShape="glow" exposure={1.8} agitation={0.08} shape={{ type: "torus3D", radius: 0.28, tube: 0.11, rotX: 52, rotY: ${spin(0.1)} }} {...look} />`,
  },
  Plastic: {
    kind: "glossy plastic",
    about: "Molded plastic with soft studio light on it. Toys, buttons, things you want to press.",
    tags: ["plastic", "toy", "glossy", "inflated", "3d", "logo"],
    bg: "bg-[#f2c14e]",
    dark: false,
    layers: `<Plastic colorA="#ff6b57" colorB="#c92a3a" roughness={0.1} crumple={0} shading={0.5} shape={{ type: "link3D", radius: 0.17, length: 0.13, tube: 0.085, rotX: 24, rotY: ${rock(-50, 50, 0.24)}, rotZ: 32 }} {...look} />`,
  },
  PrismaticGlass: {
    kind: "prism glass",
    about: "Heavy glass where every color takes its own way through, and some light never gets out.",
    tags: ["prism", "glass", "dispersion", "rainbow", "refraction", "3d", "logo"],
    src: "/art/tide.webp",
    layers: `<PrismaticGlass dispersion={1} innerFire={2} coating={0.5} backdrop={1} shape={{ type: "octahedron3D", radius: 0.36, rotX: 20, rotY: ${spin(0.08)} }} {...look} />`,
  },
  SmokeFill: {
    kind: "smoke in a bottle",
    about: "Smoke that curls inside a shape and cannot get out. Stir it with the pointer.",
    tags: ["smoke", "fluid", "potion", "pointer", "logo"],
    bg: "bg-[#0f0e13]",
    warmup: 9000,
    layers: `<SmokeFill colorA="#ffd5a1" colorB="#d8432b" emitFrom={{ x: 0.5, y: 0.7 }} speed={30} spread={60} emitRadius={0.08} intensity={1} dissipation={0.1} detail={30} colorDecay={0.4} gravity={1.4} shape={{ type: "circleSDF", radius: 0.38 }} {...look} />`,
  },
  ThinFilm: {
    kind: "soap bubble",
    about: "Only the edge catches the light, in the colors of oil on water.",
    tags: ["bubble", "soap", "iridescent", "oil", "rim light", "3d"],
    bg: "bg-[#0e1a22]",
    layers: `<ThinFilm intensity={1.6} rimWidth={1.3} dispersion={0.7} shape={{ type: "blob3D", radius: 0.33, wobble: 0.05, wobbliness: 4, speed: 0.7 }} {...look} />`,
  },
  Voxels: {
    kind: "built from cubes",
    about: "Any shape, rebuilt from little lit cubes. A flat shape turns into pixel art.",
    tags: ["voxel", "cubes", "pixel art", "blocks", "3d", "logo"],
    bg: "bg-[#bfe0dc]",
    dark: false,
    layers: `<Voxels colorA="#ff8a5c" colorB="#b5304a" voxelSize={0.038} voxelShape="rounded" bevel={0.16} shape={{ type: "torus3D", radius: 0.26, tube: 0.12, rotX: 58, rotY: ${spin(0.1)} }} {...look} />`,
  },
  Water: {
    kind: "body of water",
    about: "Water with weight to it: deeper color where it is thick, foam where the waves break.",
    tags: ["water", "sea", "wave", "liquid", "3d", "logo"],
    bg: "bg-[#f4ecdd]",
    dark: false,
    layers: `<Water waterColor="#1ba7c4" clarity={0.5} foam={0.35} caustics={0.4} shape={{ type: "sphere3D", radius: 0.38 }} {...look} />`,
  },
};
