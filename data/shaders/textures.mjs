// Bố cục của nhóm Textures: những lớp tự vẽ, không cần ảnh. `bg` là nền của khung, thấy được qua chỗ trong suốt.
import { htmlFile, textFile, videoFile, webcamFile } from "../../scripts/shader-files.mjs";

export default {
  Aurora: {
    kind: "northern lights",
    about: "Curtains of light that fold and drift across a night sky, with a few stars behind them.",
    tags: ["aurora", "sky", "night", "stars", "hero background"],
    bg: "bg-[#050a18]",
    layers: `
      <FloatingParticles count={700} particleSize={0.45} speed={0} twinkle={0.8} />
      <Aurora colorA="#7c5cff" colorB="#3ef0a5" colorC="#19b5c9" intensity={85} speed={3} height={130} {...look} />`,
  },
  Beam: {
    kind: "beam of light",
    about: "One soft beam between two points. Give each end its own width and softness.",
    tags: ["light", "laser", "glow", "line"],
    bg: "bg-[#0b0710]",
    layers: `<Beam startPosition={{ x: 0.12, y: 0.82 }} endPosition={{ x: 0.86, y: 0.2 }} startThickness={0} endThickness={0.4} startSoftness={0.4} endSoftness={1.2} insideColor="#fff0cf" outsideColor="#ff5a1f" {...look} />`,
  },
  Blob: {
    kind: "soft 3D blob",
    about: "A rounded shape that keeps changing its mind, lit from one side like a lozenge.",
    tags: ["organic", "3d", "gradient", "shape"],
    bg: "bg-[#f7e6d4]",
    dark: false,
    layers: `<Blob colorA="#ffb65c" colorB="#e63963" size={0.62} deformation={0.6} softness={0.1} highlightIntensity={0.6} highlightColor="#fff3c9" {...look} />`,
  },
  BlockNoise: {
    kind: "blocky noise",
    about: "Soft squares that melt into each other, like camouflage that will not sit still.",
    tags: ["noise", "pattern", "camouflage", "organic"],
    layers: `
      <BlockNoise
        stops={[
          { color: "#12302c", position: 0.28 },
          { color: "#2f6b5a", position: 0.42 },
          { color: "#c9d8a4", position: 0.58 },
          { color: "#f4efd9", position: 0.74 },
        ]}
        scale={1.6}
        contrast={0.6}
        speed={0.6}
        {...look}
      />`,
  },
  BlueNoise: {
    kind: "fine speckle",
    about: "Even, sandy speckle with no clumps and no gaps. Laid over a gradient, it looks printed.",
    tags: ["grain", "noise", "texture", "sand", "paper"],
    dark: false,
    layers: `
      <LinearGradient colorA="#f6d9a8" colorB="#d3533c" start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} />
      <BlueNoise colorA="#ffffff" colorB="#3d1420" grain={3} opacity={0.5} blendMode="overlay" {...look} />`,
  },
  BrickPattern: {
    kind: "brick wall",
    about: "A brick wall with uneven clay and pale mortar. Rows can slide past each other.",
    tags: ["pattern", "wall", "tiles", "masonry"],
    layers: `<BrickPattern colorBrick="#b5502f" colorMortar="#e8d3b9" cellsX={7} cellsY={12} mortar={0.08} variation={0.4} {...look} />`,
  },
  Checkerboard: {
    kind: "check in two colors",
    about: "Two colors, taking turns. From kitchen floor to racing flag, depending on the colors.",
    tags: ["pattern", "squares", "tiles", "retro"],
    dark: false,
    layers: `<Checkerboard colorA="#f6ead3" colorB="#2f6f63" cells={8} {...look} />`,
  },
  Chevron: {
    kind: "zigzag stripes",
    about: "Zigzag stripes that march slowly upward, or stand still if you ask them to.",
    tags: ["pattern", "zigzag", "stripes", "retro"],
    layers: `<Chevron colorA="#1d2f4f" colorB="#f2b23e" count={7} balance={0.42} speed={0.12} {...look} />`,
  },
  ColorWheel: {
    kind: "cycling gradient",
    about: "Colors that follow each other across the screen forever. All of the rainbow, or three of your own.",
    tags: ["rainbow", "gradient", "spectrum", "color"],
    labels: { mode: "Colors" },
    layers: `<ColorWheel mode="custom" colorA="#ff6f4e" colorB="#ffd37a" colorC="#2bb3a3" scale={1.7} angle={28} speed={0.06} {...look} />`,
  },
  ConicGradient: {
    kind: "gradient around a point",
    about: "Color that turns around a point, from dawn to dusk and back again without a seam.",
    tags: ["gradient", "radial", "angular", "color"],
    layers: `
      <ConicGradient
        stops={[
          { color: "#ffd9a0", position: 0 },
          { color: "#f0764a", position: 0.2 },
          { color: "#7a2f6b", position: 0.42 },
          { color: "#1b2a5a", position: 0.6 },
          { color: "#4f8fa8", position: 0.8 },
          { color: "#ffd9a0", position: 1 },
        ]}
        center={{ x: 0.5, y: 0.62 }}
        rotation={200}
        {...look}
      />`,
  },
  CurlNoise: {
    kind: "swirling noise",
    about: "Currents that never cross, like cream turning in coffee.",
    tags: ["noise", "fluid", "marble", "organic"],
    layers: `
      <CurlNoise
        stops={[
          { color: "#2b130b", position: 0.2 },
          { color: "#7a3c1d", position: 0.42 },
          { color: "#d99a5b", position: 0.6 },
          { color: "#f8e7cb", position: 0.8 },
        ]}
        scale={1.2}
        speed={0.5}
        {...look}
      />`,
  },
  DiamondGradient: {
    kind: "gradient in diamonds",
    about: "A gradient that grows outward in diamonds. Repeat it and it becomes a tile.",
    tags: ["gradient", "diamond", "geometric", "art deco"],
    layers: `<DiamondGradient colorA="#ffcf8a" colorB="#54203f" size={0.36} repeat={3} roundness={0.12} {...look} />`,
  },
  DotGrid: {
    kind: "grid of blinking dots",
    about: "A quiet grid of dots. Some of them blink, and never the same ones twice in a row.",
    tags: ["dots", "pattern", "grid", "background", "twinkle"],
    bg: "bg-[#0c1220]",
    layers: `<DotGrid color="#ffcf8a" density={22} dotSize={0.34} twinkle={0.8} {...look} />`,
  },
  ErosionNoise: {
    kind: "river delta noise",
    about: "Ridges and branching valleys, like land seen from a plane after a thousand years of rain.",
    tags: ["terrain", "noise", "map", "landscape", "branches"],
    layers: `
      <ErosionNoise
        stops={[
          { color: "#0f3b46", position: 0.1 },
          { color: "#2f7f79", position: 0.36 },
          { color: "#e4c48d", position: 0.58 },
          { color: "#fbf1dc", position: 0.86 },
        ]}
        scale={1.2}
        {...look}
      />`,
  },
  FallingLines: {
    kind: "falling light streaks",
    about: "Thin streaks that fall at their own pace and fade behind themselves, like rain past a streetlight.",
    tags: ["rain", "lines", "streaks", "motion", "matrix"],
    bg: "bg-[#120d1c]",
    layers: `<FallingLines colorA="#ffd9a3" colorB="#ff7a4d00" angle={96} speed={0.42} density={22} trailLength={0.55} strokeWidth={0.12} {...look} />`,
  },
  FloatingParticles: {
    kind: "drifting fireflies",
    about: "Small lights that wander in roughly the same direction and scatter when the pointer comes near.",
    tags: ["particles", "fireflies", "dust", "snow", "pointer"],
    layers: `
      <LinearGradient colorA="#0b2a24" colorB="#050d0c" start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} />
      <FloatingParticles particleColor="#ffe08a" shape="glow" count={300} particleSize={4} speed={0.18} angle={70} twinkle={0.9} cursorStrength={0.6} {...look} />`,
  },
  FlowingGradient: {
    kind: "silk gradient",
    about: "Wide bands of color that slide over each other like heavy silk.",
    tags: ["gradient", "silk", "fluid", "hero background"],
    layers: `<FlowingGradient colorA="#2a1040" colorB="#7a2f6b" colorC="#f0764a" colorD="#ffd9a0" speed={0.8} {...look} />`,
  },
  FractalNoise: {
    kind: "clouds",
    about: "Noise with finer noise inside it. With these colors it is a sky with slow clouds.",
    tags: ["noise", "clouds", "sky", "fbm", "smoke"],
    dark: false,
    layers: `
      <FractalNoise
        stops={[
          { color: "#3d86c6", position: 0.3 },
          { color: "#8fc0e2", position: 0.5 },
          { color: "#ffffff", position: 0.72 },
        ]}
        octaves={6}
        detail={1.4}
        speed={0.1}
        {...look}
      />`,
  },
  GaborNoise: {
    kind: "fingerprint noise",
    about: "Stripes that keep bending to follow each other, like a fingerprint or a zebra.",
    tags: ["noise", "zebra", "fingerprint", "stripes", "organic"],
    dark: false,
    layers: `<GaborNoise colorA="#f3e9d8" colorB="#1f1a17" scale={1} frequency={10} contrast={2.4} speed={0.4} {...look} />`,
  },
  Godrays: {
    kind: "shafts of light",
    about: "Light that falls through a gap somewhere above, with dust moving in it.",
    tags: ["light", "rays", "sun", "underwater", "atmosphere"],
    bg: "bg-[#04222b]",
    layers: `
      <LinearGradient colorA="#0f6570" colorB="#031a24" start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} />
      <Godrays center={{ x: 0.36, y: -0.25 }} density={0.24} intensity={0.75} spotty={0.8} speed={0.4} rayColor="#bff5e4" {...look} />`,
  },
  Grid: {
    kind: "grid lines",
    about: "Thin ruled lines, like graph paper or a blueprint. Lay it over anything.",
    tags: ["grid", "lines", "blueprint", "graph paper", "background"],
    bg: "bg-[#1c4a86]",
    layers: `<Grid color="#ffffff4d" cellColor="#ffffff14" cells={12} thickness={1} variation={0.6} {...look} />`,
  },
  HexGrid: {
    kind: "honeycomb",
    about: "A honeycomb, each cell a slightly different amber.",
    tags: ["hexagon", "honeycomb", "pattern", "grid"],
    layers: `<HexGrid colorA="#e59a1c" colorB="#fff0c2" cells={9} thickness={3} variation={0.45} {...look} />`,
  },
  IsometricCubes: {
    kind: "stacked blocks",
    about: "Stacked cubes, or a floor with holes in it. Your eyes decide, then change their mind.",
    tags: ["cubes", "isometric", "pattern", "illusion", "3d"],
    dark: false,
    layers: `<IsometricCubes colorA="#f2a65a" colorB="#2c7a7b" lineColor="#fdf3e1" cells={6} thickness={2} colorVariation={0.7} {...look} />`,
  },
  LinearGradient: {
    kind: "straight gradient",
    about: "A straight gradient with as many stops as you like, mixed in a color space that keeps the middle bright.",
    tags: ["gradient", "color", "background", "sunset"],
    layers: `
      <LinearGradient
        stops={[
          { color: "#16324f", position: 0 },
          { color: "#4b6c8f", position: 0.34 },
          { color: "#f0a36b", position: 0.68 },
          { color: "#ffe2b0", position: 1 },
        ]}
        start={{ x: 0.42, y: 0 }}
        end={{ x: 0.58, y: 1 }}
        colorSpace="oklab"
        {...look}
      />`,
  },
  Marble: {
    kind: "veined green stone",
    about: "Dark green stone with pale veins, the kind old banks are made of. The veins shift if you watch long enough.",
    tags: ["stone", "marble", "veins", "luxury", "texture"],
    layers: `<Marble colorA="#103c34" colorB="#0a2a25" colorC="#e8d9b0" scale={2} turbulence={16} speed={0.02} {...look} />`,
  },
  MeshGradient: {
    kind: "drifting fields of color",
    about: "Soft swaths of color that drift past each other and never quite repeat.",
    tags: ["gradient", "mesh", "hero background", "color"],
    layers: `
      <MeshGradient
        stops={[
          { color: "#0f4c5c", position: 0 },
          { color: "#2a9d8f", position: 0.28 },
          { color: "#f6d79b", position: 0.55 },
          { color: "#f08a5d", position: 0.78 },
          { color: "#b83b5e", position: 1 },
        ]}
        count={4}
        swirl={0.4}
        speed={0.8}
        {...look}
      />`,
  },
  MultiPointGradient: {
    kind: "five point gradient",
    about: "Five colors, five places. Move a point and everything around it follows.",
    tags: ["gradient", "mesh", "pastel", "color"],
    dark: false,
    layers: `
      <MultiPointGradient
        colorA="#ff9e7a"
        positionA={{ x: 0.14, y: 0.18 }}
        colorB="#ffd98f"
        positionB={{ x: 0.82, y: 0.12 }}
        colorC="#7cc6b8"
        positionC={{ x: 0.12, y: 0.86 }}
        colorD="#4f86b8"
        positionD={{ x: 0.9, y: 0.84 }}
        colorE="#fff4df"
        positionE={{ x: 0.52, y: 0.48 }}
        {...look}
      />`,
  },
  PerlinNoise: {
    kind: "soft noise",
    about: "The classic smooth noise. In these colors it reads as a weather map.",
    tags: ["noise", "perlin", "map", "weather", "organic"],
    layers: `
      <PerlinNoise
        stops={[
          { color: "#143a5a", position: 0.22 },
          { color: "#2a7f8e", position: 0.4 },
          { color: "#9fd0a5", position: 0.52 },
          { color: "#f3d27a", position: 0.66 },
          { color: "#e2694a", position: 0.82 },
        ]}
        scale={1.2}
        speed={0.4}
        {...look}
      />`,
  },
  Plasma: {
    kind: "glowing plasma",
    about: "Folds of light that fold again, like embers under a thin crust.",
    tags: ["plasma", "energy", "glow", "embers", "abstract"],
    layers: `<Plasma density={1.4} speed={1} intensity={2} warp={0.5} balance={56} colorA="#ff6a24" colorB="#14030a" {...look} />`,
  },
  Prism: {
    kind: "split light beam",
    about: "White light goes in, every color comes out. The fan turns slowly as you watch.",
    tags: ["prism", "rainbow", "light", "spectrum", "beam"],
    bg: "bg-[#0a0a0c]",
    layers: `<Prism position={{ x: 0.06, y: 0.3 }} splitPosition={{ x: 0.42, y: 0.5 }} beamWidth={0.03} spread={0.8} intensity={1.8} endFalloff={0.9} {...look} />`,
  },
  RadialGradient: {
    kind: "gradient from a point",
    about: "A gradient that spreads from a point. Low on the screen, it is a sun going down.",
    tags: ["gradient", "radial", "sun", "glow"],
    layers: `
      <RadialGradient
        stops={[
          { color: "#fff3cf", position: 0 },
          { color: "#ffb25e", position: 0.2 },
          { color: "#e2604a", position: 0.44 },
          { color: "#6d2a56", position: 0.72 },
          { color: "#1c1838", position: 1 },
        ]}
        center={{ x: 0.5, y: 0.92 }}
        radius={1.1}
        colorSpace="oklab"
        {...look}
      />`,
  },
  Ripples: {
    kind: "concentric ripples",
    about: "Rings that spread from a point, raked softly like sand in a stone garden.",
    tags: ["rings", "waves", "zen", "water", "sand"],
    dark: false,
    layers: `<Ripples center={{ x: 0.68, y: 0.42 }} colorA="#f3e8d6" colorB="#dcc6a4" speed={0.3} frequency={34} softness={2} {...look} />`,
  },
  Satin: {
    kind: "draped satin",
    about: "A hanging cloth that breathes in a light wind, with the shine running along the folds.",
    tags: ["fabric", "silk", "cloth", "curtain", "luxury"],
    layers: `<Satin color="#0d5c4a" highlightColor="#8fe0c1" foldCount={7} foldDepth={0.55} breeze={0.5} speed={0.8} {...look} />`,
  },
  Scratches: {
    kind: "hairline scratches",
    about: "Fine scratches at every angle, like the back of an old watch.",
    tags: ["scratches", "worn", "film", "metal", "texture"],
    layers: `<Scratches colorA="#efe6d6" colorB="#24272b" scale={1.2} thickness={1.4} speed={0.15} {...look} />`,
  },
  SimplexNoise: {
    kind: "lava lamp noise",
    about: "Smooth noise pushed hard until it turns into slow liquid shapes.",
    tags: ["noise", "simplex", "liquid", "organic", "lava lamp"],
    layers: `
      <SimplexNoise
        stops={[
          { color: "#431a4a", position: 0.36 },
          { color: "#d8434e", position: 0.44 },
          { color: "#ff9a4d", position: 0.58 },
          { color: "#ffe0a3", position: 0.72 },
        ]}
        scale={0.8}
        contrast={0.8}
        speed={0.4}
        {...look}
      />`,
  },
  SineWave: {
    kind: "rolling waves",
    about: "Three soft waves, one behind the other. The settings move the one in front.",
    tags: ["wave", "sea", "line", "motion"],
    bg: "bg-[#0c2a3a]",
    layers: `
      <SineWave color="#1f6f8b" amplitude={0.1} frequency={0.8} speed={0.6} position={{ x: 0.5, y: 0.42 }} thickness={0.5} softness={0.3} />
      <SineWave color="#58b4ae" amplitude={0.13} frequency={1.1} speed={-0.8} position={{ x: 0.5, y: 0.6 }} thickness={0.4} softness={0.2} />
      <SineWave color="#ffe3b3" amplitude={0.12} frequency={0.9} speed={1} position={{ x: 0.5, y: 0.8 }} thickness={0.36} softness={0.1} {...look} />`,
  },
  SolidColor: {
    kind: "flat color",
    about: "One flat color. It is the floor that every other layer stands on.",
    tags: ["color", "background", "base"],
    layers: `<SolidColor color="#e4572e" {...look} />`,
  },
  Spiral: {
    kind: "turning spiral",
    about: "A spiral that turns without getting anywhere. Slow it down before you stare at it.",
    tags: ["spiral", "hypnotic", "illusion", "retro"],
    layers: `<Spiral colorA="#c93b2b" colorB="#fbeedb" speed={0.4} scale={0.8} {...look} />`,
  },
  Strands: {
    kind: "ribbons of light",
    about: "Fine threads of light, plucked like strings between two points.",
    tags: ["lines", "ribbons", "wave", "strings", "light"],
    bg: "bg-[#0a0d14]",
    layers: `
      <Strands
        stops={[
          { color: "#ffcf70", position: 0 },
          { color: "#ff7a59", position: 0.4 },
          { color: "#d6456b", position: 0.7 },
          { color: "#3fb8af", position: 1 },
        ]}
        amplitude={2.4}
        frequency={0.4}
        lineCount={12}
        spread={0.35}
        pinEdges
        {...look}
      />`,
  },
  Stripes: {
    kind: "awning stripes",
    about: "Even stripes at any angle, still or on the move. These belong over a cafe door.",
    tags: ["stripes", "pattern", "awning", "retro"],
    layers: `<Stripes colorA="#c8442f" colorB="#fdf1dd" angle={90} density={7} speed={0} {...look} />`,
  },
  StudioBackground: {
    kind: "studio backdrop",
    about: "The curved paper wall behind a product photo, with three lamps you can move and tint.",
    tags: ["studio", "backdrop", "product", "lighting", "photo"],
    dark: false,
    layers: `<StudioBackground color="#efdcc6" keyColor="#fff0d9" keyIntensity={24} fillColor="#f3c19d" fillIntensity={34} backColor="#e39a77" backIntensity={48} brightness={30} center={{ x: 0.5, y: 0.74 }} {...look} />`,
  },
  SunBurst: {
    kind: "retro sunburst",
    about: "Rays from behind the horizon, turning slowly. Straight off an old matchbox.",
    tags: ["sunburst", "rays", "retro", "poster"],
    layers: `<SunBurst color="#ffd58a" background="#d8432b" center={{ x: 0.5, y: 0.96 }} rayCount={22} softness={0.02} radius={1.2} feather={0.6} speed={0.12} {...look} />`,
  },
  Swirl: {
    kind: "swirled paint",
    about: "Two paints that have been stirred once and are still deciding.",
    tags: ["swirl", "paint", "fluid", "gradient"],
    layers: `<Swirl colorA="#0f5e6b" colorB="#f3b36a" speed={0.7} detail={1.6} blend={46} {...look} />`,
  },
  Text: {
    kind: "text filled with color",
    about: "Type from any Google font, drawn by the shader so every other layer can work on it. Here it holds a moving gradient.",
    tags: ["text", "type", "headline", "gradient text", "mask"],
    file: textFile,
    says: "text",
    // Chữ là khuôn cho dải màu bên trong, nên màu của chữ không hiện ra.
    idle: ["color"],
    words: false,
    bg: "bg-[#17110f]",
    layers: `
      <Text id="words" visible={false} text={text} fontFamily="Bricolage Grotesque" fontWeight={800} fontSize={0.24} lineHeight={0.9} letterSpacing={-0.02} {...look} />
      <MeshGradient
        maskSource="words"
        stops={[
          { color: "#ffcf70", position: 0 },
          { color: "#ff7a59", position: 0.35 },
          { color: "#d6456b", position: 0.65 },
          { color: "#3fb8af", position: 1 },
        ]}
        speed={2}
      />`,
    // Chữ trắng nhân với dải màu thì ra chữ mang dải màu, giống như chữ làm khuôn.
    mixer: {
      layers: `
        <SolidColor color="#17110f" />
        <Text {...look} />
        <MeshGradient blendMode="multiply" stops={[{ color: "#ffcf70", position: 0 }, { color: "#ff7a59", position: 0.35 }, { color: "#d6456b", position: 0.65 }, { color: "#3fb8af", position: 1 }]} speed={2} />`,
    },
  },
  TriangularGrid: {
    kind: "triangle mosaic",
    about: "Triangles set edge to edge, each a shade apart, like folded paper seen from above.",
    tags: ["triangles", "mosaic", "low poly", "pattern", "grid"],
    layers: `<TriangularGrid colorA="#1f5f6b" colorB="#0e3a45" cells={8} thickness={0.6} variation={0.7} {...look} />`,
  },
  Truchet: {
    kind: "maze of curves",
    about: "Quarter circles dropped at random that still join up into one long wandering line.",
    tags: ["truchet", "maze", "curves", "tiles", "pattern"],
    dark: false,
    layers: `<Truchet colorA="#f5e3c8" colorB="#d1495b" cells={9} thickness={14} {...look} />`,
  },
  VideoTexture: {
    kind: "video layer",
    about: "A video as a layer, and any effect you like on top of it. Here it runs through a newspaper press.",
    tags: ["video", "media", "layer", "loop"],
    file: videoFile,
    show: { src: "/art/one-day-out.webm", poster: "/art/one-day-out.webp" },
    sample: "/your-video.mp4",
    words: false,
    layers: `
      <VideoTexture url={src} objectFit="cover" {...look} />
      <Halftone style="cmyk" frequency={110} paperColor="#fbf3e2" />`,
  },
  Voronoi: {
    kind: "cells",
    about: "Cells that jostle for room. In these colors, the side of a giraffe.",
    tags: ["cells", "voronoi", "giraffe", "stained glass", "organic"],
    layers: `<Voronoi colorA="#b9672c" colorB="#7b3813" colorBorder="#f7e3bd" scale={6} speed={0.3} edgeIntensity={1} edgeSoftness={0.03} colorSpace="oklab" {...look} />`,
  },
  Waveform: {
    kind: "audio waveform",
    about: "Bars that move the way a voice does. Drive the height from a real sound, or let it hum on its own.",
    tags: ["audio", "sound", "equalizer", "music", "voice"],
    bg: "bg-[#14110f]",
    layers: `<Waveform colorA="#ff7a59" colorB="#ffd37a" from={{ x: 0.08, y: 0.5 }} to={{ x: 0.92, y: 0.5 }} count={44} barWidth={0.5} height={0.7} {...look} />`,
  },
  WaveletNoise: {
    kind: "brushed noise",
    about: "Overlapping ripples that look combed, somewhere between fur and wind on water.",
    tags: ["noise", "water", "fur", "ripples", "texture"],
    layers: `
      <WaveletNoise
        stops={[
          { color: "#08242f", position: 0.25 },
          { color: "#12606b", position: 0.45 },
          { color: "#6bc0ad", position: 0.65 },
          { color: "#f2ecd0", position: 0.88 },
        ]}
        scale={1.1}
        speed={0.5}
        {...look}
      />`,
  },
  Weave: {
    kind: "woven cloth",
    about: "Over, under, over, under. Two threads, with the shadow where they cross.",
    tags: ["fabric", "linen", "textile", "pattern", "basket"],
    dark: false,
    layers: `<Weave colorA="#efe2cb" colorB="#c98d5e" cells={14} gap={0.12} {...look} />`,
  },
  WebcamTexture: {
    kind: "live camera layer",
    about: "The visitor's camera as a layer, once they have said yes. Here it comes out in two colors of dots.",
    tags: ["camera", "webcam", "video", "live", "photo booth"],
    file: webcamFile,
    scene: "camera",
    wide: true,
    words: false,
    bg: "bg-[#17110f]",
    layers: `
      <WebcamTexture {...look} />
      <Dither pattern="bayer4" pixelSize={3} threshold={0.52} colorA="#26324f" colorB="#ffe1b8" />`,
  },
  WorleyNoise: {
    kind: "light through water",
    about: "Distance to the nearest point, drawn as light. These settings give the bright net on the floor of a pool.",
    tags: ["noise", "caustics", "water", "pool", "cells"],
    layers: `<WorleyNoise colorA="#e6fff8" colorB="#0f7f97" scale={4} mode="f2MinusF1" contrast={1.8} balance={0.2} speed={0.6} {...look} />`,
  },
  ImageTexture: {
    kind: "picture layer",
    about: "A picture as a layer. Put any effect after it and the picture is what it works on.",
    tags: ["image", "picture", "photo", "media", "layer"],
    src: "/art/corner.webp",
    words: false,
    layers: `<ImageTexture url={src} objectFit="cover" {...look} />`,
  },
  HTMLInCanvas: {
    kind: "live HTML layer",
    about: "Real buttons and text under a shader, and they still work. Where the browser cannot do that yet, they show as plain HTML.",
    tags: ["html", "dom", "interface", "glitch", "experimental"],
    file: htmlFile,
    scene: "html",
    inside: `
<div className="grid size-full place-content-center justify-items-center gap-4 text-white">
  <h1 className="text-5xl font-medium">Your words here</h1>
  <button type="button" className="rounded-full bg-white px-5 py-2 text-black">Still a real button</button>
</div>`,
    words: false,
    bg: "bg-[#17110f]",
    layers: `
      <HTMLInCanvas {...look}>{children}</HTMLInCanvas>
      <CRTScreen pixelSize={160} scanlineFrequency={300} scanlineIntensity={0.25} colorShift={1.2} vignetteIntensity={0.5} />`,
  },
};
