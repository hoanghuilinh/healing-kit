// Nhóm Distortions: bẻ, gập, lặp lại thứ ở bên dưới.
export default {
  BarShift: {
    kind: "sliced and shifted strips",
    about: "Cuts the picture into bars and slides each one its own way, like a poster torn and glued back badly.",
    tags: ["slices", "bars", "glitch", "collage", "strips"],
    src: "/art/vase.webp",
    layers: `<BarShift count={11} angle={0} intensity={0.16} seed={4} speed={0.3} {...look} />`,
  },
  Bend: {
    kind: "curved screen",
    about: "Bends the picture like a wide curved screen, with the ends coming toward you.",
    tags: ["bend", "curve", "screen", "perspective", "3d"],
    src: "/art/ridges.webp",
    bg: "bg-[#0d1420]",
    layers: `<Bend strength={0.62} falloff={0.2} {...look} />`,
  },
  Bulge: {
    kind: "magnifying bulge",
    about: "A round swelling that follows the pointer, as if something were pushing from behind the picture.",
    tags: ["bulge", "magnify", "lens", "pinch", "pointer"],
    src: "/art/blocks.webp",
    layers: `<Bulge center={{ type: "mouse-position", smoothing: 0.2 }} strength={0.8} radius={0.8} falloff={0.4} {...look} />`,
  },
  ConcentricSpin: {
    kind: "rings that turn",
    about: "Cuts the picture into rings and turns each one at its own speed.",
    tags: ["rings", "rotate", "puzzle", "circular", "motion"],
    src: "/art/arches.webp",
    layers: `<ConcentricSpin intensity={46} rings={7} speed={0.4} speedRandomness={0.7} smoothness={0.02} {...look} />`,
  },
  CornerPin: {
    kind: "pin the four corners",
    about: "Pins each corner of the picture wherever you like: on a billboard, a phone at an angle, the side of a box.",
    tags: ["perspective", "warp", "mockup", "billboard", "corners"],
    src: "/art/dunes.webp",
    bg: "bg-[#e9dfce]",
    layers: `<CornerPin topLeft={{ x: 0.2, y: 0.24 }} topRight={{ x: 0.8, y: 0.1 }} bottomLeft={{ x: 0.2, y: 0.72 }} bottomRight={{ x: 0.8, y: 0.9 }} {...look} />`,
  },
  DisplacementMap: {
    kind: "bend by another layer",
    about: "Uses one layer to push another around. Here noise you cannot see makes the picture look like it is behind bathroom glass.",
    tags: ["displacement", "map", "refraction", "glass", "bump"],
    src: "/art/arches.webp",
    layers: `
      <WorleyNoise id="bumps" visible={false} colorA="#000000" colorB="#ffffff" scale={7} speed={0.3} />
      <ImageTexture url={src} objectFit="cover" />
      <DisplacementMap source="bumps" amount={0.16} {...look} />`,
  },
  Flip: {
    kind: "mirror image",
    about: "Turns a layer upside down or left to right. Turn only the lower half and there is a lake.",
    tags: ["flip", "mirror", "reflection", "lake", "upside down"],
    src: "/art/ridges.webp",
    layers: `
      <ImageTexture url={src} objectFit="cover" />
      <LinearGradient id="lake" visible={false} colorA="#ffffff00" colorB="#ffffff" start={{ x: 0.5, y: 0.499 }} end={{ x: 0.5, y: 0.501 }} />
      <Group maskSource="lake">
        <ImageTexture url={src} objectFit="cover" />
        <Flip flipY {...look} />
      </Group>`,
    mixer: { layers: `<ImageTexture url={src} objectFit="cover" /><Flip flipY {...look} />` },
  },
  FlowField: {
    kind: "picture as a fluid",
    about: "The picture turns to liquid and drifts, without ever spilling out of its frame.",
    tags: ["fluid", "liquid", "warp", "marble", "motion"],
    src: "/art/silk.webp",
    layers: `<FlowField strength={0.24} detail={1.6} speed={1.6} evolutionSpeed={2} {...look} />`,
  },
  FlutedGlass: {
    kind: "reeded glass",
    about: "Ribbed glass, the kind in old office doors, standing in front of your picture.",
    tags: ["glass", "reeded", "ribbed", "refraction", "hero background"],
    src: "/art/petals.webp",
    layers: `<FlutedGlass frequency={12} refraction={3} softness={0.7} aberration={0.5} highlight={0.35} {...look} />`,
  },
  Form3D: {
    kind: "picture wrapped on a 3D form",
    about: "Wraps the picture around a twisting ribbon, a ring, a box or a ball, with light on it.",
    tags: ["3d", "ribbon", "wrap", "torus", "sphere"],
    src: "/art/silk.webp",
    bg: "bg-[#1b0f14]",
    layers: `<Form3D shape3d={{ type: "ribbon", angle: 18, twist: 46, width: 58, thickness: 12, seed: 0 }} zoom={62} glossiness={60} lighting={64} speed={0.6} uvMode="mirror" {...look} />`,
  },
  GlassTiles: {
    kind: "glass blocks",
    about: "A wall of glass blocks. Each one bends its own small piece of the view.",
    tags: ["glass", "tiles", "blocks", "bathroom", "refraction"],
    src: "/art/tide.webp",
    layers: `<GlassTiles intensity={5} tileCount={11} roundness={0.4} {...look} />`,
  },
  Kaleidoscope: {
    kind: "mirrored wedges",
    about: "Mirrors one wedge of the picture around a point and turns it slowly, with no two moments alike.",
    tags: ["kaleidoscope", "mandala", "symmetry", "pattern", "mirror"],
    src: "/art/petals.webp",
    layers: `<Kaleidoscope segments={10} center={{ x: 0.42, y: 0.4 }} angle={{ type: "auto-animate", mode: "loop", outputMin: 0, outputMax: 360, speed: 0.08, easing: "linear" }} {...look} />`,
  },
  Mirror: {
    kind: "reflect across a line",
    about: "Folds the picture along a line. Lay the line flat and the mountains stand over a lake.",
    tags: ["mirror", "reflection", "symmetry", "lake"],
    src: "/art/ridges.webp",
    layers: `<Mirror angle={90} center={{ x: 0.5, y: 0.6 }} {...look} />`,
  },
  Perspective: {
    kind: "tilted plane",
    about: "Lays whatever is below it flat and tilts it away, all the way to the horizon.",
    tags: ["perspective", "tilt", "floor", "3d", "horizon"],
    bg: "bg-[#f3b27a]",
    dark: false,
    layers: `
      <Checkerboard colorA="#f8ead2" colorB="#b5452c" cells={22} />
      <Perspective tilt={64} pan={0} zoom={1.6} offset={{ x: 0.5, y: 0.5 }} {...look} />`,
  },
  PolarCoordinates: {
    kind: "tiny planet",
    about: "Curls a wide picture around a point until its horizon closes into a tiny planet.",
    tags: ["planet", "polar", "panorama", "circular", "warp"],
    src: "/art/night.webp",
    layers: `
      <ImageTexture url={src} objectFit="cover" />
      <Mirror angle={90} />
      <PolarCoordinates center={{ x: 0.5, y: 0.5 }} radius={1.4} edges="stretch" {...look} />`,
  },
  RectangularCoordinates: {
    kind: "unrolled circle",
    about: "Cuts a round picture open and rolls it out flat, like peeling an orange in one strip.",
    tags: ["unroll", "polar", "panorama", "warp"],
    src: "/art/petals.webp",
    layers: `<RectangularCoordinates scale={0.9} edges="mirror" {...look} />`,
  },
  Repeater: {
    kind: "pattern from one shape",
    about: "Draw one thing, get a wallpaper. Repeats it in a grid, a ring or a line, each copy a little different.",
    tags: ["repeat", "pattern", "wallpaper", "grid", "tile"],
    dark: false,
    layers: `
      <SolidColor color="#f3e4c9" />
      <Repeater mode="grid" columns={7} rows={5} gapX={0.02} gapY={0.02} stagger={0.5} instanceRotation={16} jitterRotation={0.4} jitterScale={0.16} {...look}>
        <Flower color="#d8432b" radius={0.16} sides={7} innerRatio={0.5} />
        <Circle color="#f9c65d" radius={0.09} />
      </Repeater>`,
    // Lớp lồng bên trong thì nó tự ôm sát hình. Trong Mixer nó lặp cả khung, nên cắt khung cho vuông và vẽ hoa kín khung.
    mixer: { bg: "#f3e4c9", layers: `<Flower color="#d8432b" radius={0.48} sides={7} innerRatio={0.5} /><Circle color="#f9c65d" radius={0.27} /><Repeater cropLeft={0.125} cropRight={0.125} {...look} />` },
  },
  Spherize: {
    kind: "picture on a ball",
    about: "Wraps the picture around a ball and puts a lamp beside it.",
    tags: ["sphere", "planet", "ball", "3d", "lens"],
    src: "/art/dunes.webp",
    bg: "bg-[#120a08]",
    layers: `<Spherize radius={0.8} depth={1.4} lightPosition={{ x: 0.3, y: 0.24 }} lightIntensity={0.5} lightSoftness={0.8} lightColor="#ffe7c4" {...look} />`,
  },
  Stretch: {
    kind: "pixel stretch",
    about: "Takes the last row of pixels and pulls it like taffy, all the way to the edge.",
    tags: ["stretch", "smear", "pixels", "glitch", "poster"],
    src: "/art/stones.webp",
    layers: `<Stretch center={{ x: 0.5, y: 0.52 }} angle={90} strength={1} {...look} />`,
  },
  Surface3D: {
    kind: "cloth in the wind",
    about: "Lays whatever is below it over a moving surface, with light on the slopes. Stripes make a flag.",
    tags: ["3d", "cloth", "flag", "waves", "terrain"],
    bg: "bg-[#0f2a3a]",
    layers: `
      <Stripes colorA="#f7ead2" colorB="#d8472f" angle={90} density={9} speed={0} />
      <Surface3D amplitude={0.34} frequency={1.3} tilt={42} zoom={1.2} speed={0.8} lighting={62} glossiness={24} highlights={26} {...look} />`,
  },
  Twirl: {
    kind: "twist around a point",
    about: "Winds the picture around a point, and slowly lets it unwind again.",
    tags: ["twirl", "swirl", "twist", "vortex"],
    src: "/art/blocks.webp",
    layers: `<Twirl intensity={{ type: "auto-animate", mode: "ping-pong", outputMin: -2.4, outputMax: 2.4, speed: 0.3 }} {...look} />`,
  },
  WaveDistortion: {
    kind: "wavy picture",
    about: "Sends waves through the picture, from a slow swell to a hard zigzag.",
    tags: ["wave", "wobble", "ripple", "underwater", "motion"],
    src: "/art/arches.webp",
    layers: `<WaveDistortion strength={0.2} frequency={2.2} speed={0.9} angle={0} {...look} />`,
  },
};
