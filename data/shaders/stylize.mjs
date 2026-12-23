// Nhóm Stylize: in, vẽ, làm cũ, làm hỏng một bức ảnh.
export default {
  Ascii: {
    kind: "ASCII art",
    about: "Draws the picture out of letters, dense ones for the bright parts and dots for the dark.",
    tags: ["ascii", "terminal", "letters", "code", "retro"],
    src: "/art/lamp.webp",
    bg: "bg-[#0d0c0b]",
    idle: ["alphaThreshold", "preserveAlpha"],
    layers: `<Ascii cellSize={22} gamma={0.35} spacing={0.95} {...look} />`,
  },
  Chalkboard: {
    kind: "chalk drawing",
    about: "Redraws the picture in chalk on a school blackboard, edges first and then some hatching.",
    tags: ["chalk", "blackboard", "sketch", "drawing", "school"],
    src: "/art/cup.webp",
    layers: `<Chalkboard boardColor="#20352e" chalkColor="#f3efe0" edgeSensitivity={0.62} edgeThickness={2} shading={0.3} hatchScale={11} grain={0.5} {...look} />`,
  },
  ChromaticAberration: {
    kind: "red and blue fringes",
    about: "Pulls red and blue apart, the way a cheap lens or 3D glasses do.",
    tags: ["rgb split", "3d glasses", "lens", "glitch", "fringe"],
    src: "/art/night.webp",
    layers: `<ChromaticAberration strength={0.2} angle={18} {...look} />`,
  },
  CompressionArtifacts: {
    kind: "over-compressed JPEG",
    about: "The look of a picture that has been saved, sent and saved again forty times.",
    tags: ["jpeg", "compression", "low quality", "meme", "blocks"],
    src: "/art/cup.webp",
    layers: `<CompressionArtifacts quality={4} {...look} />`,
  },
  ContourLines: {
    kind: "topographic map lines",
    about: "Draws a line wherever the light changes level. Over noise, it is a hiking map.",
    tags: ["topographic", "map", "contour", "terrain", "lines"],
    dark: false,
    layers: `
      <PerlinNoise colorA="#000000" colorB="#ffffff" scale={0.9} speed={0.2} contrast={0.3} />
      <ContourLines levels={16} lineWidth={1.4} gamma={1} colorMode="custom" lineColor="#8a5a34" backgroundColor="#f1e8d2" {...look} />`,
  },
  CRTScreen: {
    kind: "old television",
    about: "Glowing red, green and blue dots, scanlines and dark corners. Your picture, on channel three.",
    tags: ["crt", "tv", "scanlines", "retro", "arcade"],
    src: "/art/arches.webp",
    layers: `<CRTScreen pixelSize={96} scanlineIntensity={0.4} scanlineFrequency={260} brightness={1.4} colorShift={1.6} vignetteIntensity={0.8} vignetteRadius={0.62} {...look} />`,
  },
  DataMosh: {
    kind: "melting video codec",
    about: "Blocks of the picture get stuck and drag their color behind them, like a video that lost its place.",
    tags: ["datamosh", "glitch", "codec", "melt", "video"],
    src: "/art/petals.webp",
    layers: `<DataMosh intensity={0.7} blockSize={40} drift={0.5} churn={0.4} {...look} />`,
  },
  Dither: {
    kind: "two color dither",
    about: "Two colors and a lot of dots, the way old computers showed photographs.",
    tags: ["dither", "pixel", "1-bit", "retro", "bayer"],
    src: "/art/vase.webp",
    layers: `<Dither pattern="bayer4" pixelSize={3} threshold={0.52} colorA="#26324f" colorB="#ffe1b8" {...look} />`,
  },
  DropShadow: {
    kind: "soft shadow",
    about: "A soft shadow that follows the outline of whatever is inside it, holes and all.",
    tags: ["shadow", "depth", "elevation", "paper cut"],
    dark: false,
    layers: `
      <SolidColor color="#f0c9a4" />
      <DropShadow color="#6b2a12" distance={0.07} angle={125} blur={9} intensity={0.6} {...look}>
        <Flower color="#fff6e6" radius={0.4} sides={9} innerRatio={0.6} />
      </DropShadow>`,
    mixer: { bg: "#f0c9a4", layers: `<Flower color="#fff6e6" radius={0.4} sides={9} innerRatio={0.6} /><DropShadow {...look} />` },
  },
  Engraving: {
    kind: "banknote engraving",
    about: "Redraws the picture as engraved lines that swell in the shadows, like the portrait on a banknote.",
    tags: ["engraving", "banknote", "line art", "etching", "print"],
    src: "/art/stones.webp",
    dark: false,
    layers: `<Engraving style="crosshatch" frequency={120} angle={12} relief={0.8} contrast={1.3} inkColor="#1d2b3a" paperColor="#f3ead8" {...look} />`,
  },
  FilmGrain: {
    kind: "noise of real film",
    about: "The fine noise of real film, heavier in the shadows. It also hides the bands in a gradient.",
    tags: ["grain", "noise", "film", "texture", "gradient"],
    layers: `
      <LinearGradient
        stops={[
          { color: "#241536", position: 0 },
          { color: "#7a2f5c", position: 0.36 },
          { color: "#ee7a50", position: 0.7 },
          { color: "#ffd9a0", position: 1 },
        ]}
        start={{ x: 0.3, y: 0 }}
        end={{ x: 0.7, y: 1 }}
        colorSpace="oklab"
      />
      <FilmGrain strength={0.8} bias={1.4} {...look} />`,
  },
  Glitch: {
    kind: "digital glitch",
    about: "Tears, color bars and slipping lines, in bursts. Best kept short.",
    tags: ["glitch", "error", "cyberpunk", "rgb split", "broken"],
    src: "/art/radio.webp",
    layers: `<Glitch intensity={0.9} speed={1.4} rgbShift={12} blockDensity={12} colorBarIntensity={0.4} {...look} />`,
  },
  Glow: {
    kind: "bloom",
    about: "Lets the bright parts spill over their edges, like lights through a misty window.",
    tags: ["glow", "bloom", "light", "dreamy", "night"],
    src: "/art/night.webp",
    layers: `<Glow intensity={7} threshold={0.42} size={42} {...look} />`,
  },
  GradientMap: {
    kind: "recolor with a gradient",
    about: "Reads how light each part is and gives it a new color. The gradient keeps sliding through.",
    tags: ["gradient map", "psychedelic", "recolor", "thermal", "photo filter"],
    src: "/art/dunes.webp",
    layers: `<GradientMap palette="custom" colorLow="#12305a" colorMid="#e2574c" colorHigh="#ffe6a8" speed={0.08} contrast={1.2} {...look} />`,
  },
  Halftone: {
    kind: "printed dots",
    about: "Four inks in tilted rows of dots, as in a Sunday newspaper. Or one ink, if money is tight.",
    tags: ["halftone", "print", "cmyk", "newspaper", "comic"],
    src: "/art/petals.webp",
    layers: `<Halftone style="cmyk" frequency={88} misprint={0.0025} misprintAngle={40} paperColor="#fbf3e2" cyanColor="#1d9bd1" magentaColor="#e84a7f" yellowColor="#ffd83d" blackColor="#1f1b18" {...look} />`,
  },
  KeyFrames: {
    kind: "motion tracking overlay",
    about: "Little trackers lock on to whatever moves and leave a trail of keyframes, like a video editor at work.",
    tags: ["tracking", "motion", "keyframes", "video editor", "overlay"],
    bg: "bg-[#101418]",
    layers: `
      <Blob colorA="#ffb65c" colorB="#c43b52" size={0.5} deformation={0.9} speed={1.4} />
      <KeyFrames trackers={16} threshold={0.3} markerColor="#7df0a0" keyframeColor="#ffd45c" {...look} />`,
  },
  LensDistortion: {
    kind: "rainbow lens warp",
    about: "Splits the picture into dozens of colored copies and fans them out, like looking through the edge of a prism.",
    tags: ["lens", "dispersion", "rainbow", "warp", "prism"],
    src: "/art/petals.webp",
    layers: `<LensDistortion spread={0.6} count={40} swirl={0.4} focusCenter={0.9} perspective={0} {...look} />`,
  },
  LensFlare: {
    kind: "camera lens flare",
    about: "What a real lens does when the sun gets in: a star, a halo and a row of ghosts.",
    tags: ["lens flare", "sun", "light", "cinematic", "photo"],
    src: "/art/ridges.webp",
    layers: `<LensFlare lightPosition={{ x: 0.27, y: 0.24 }} intensity={0.9} ghostIntensity={0.8} haloIntensity={0.4} starburstPoints={8} {...look} />`,
  },
  LightLeak: {
    kind: "film light leak",
    about: "Warm light that got into the camera and burned one side of the frame. It breathes a little.",
    tags: ["light leak", "film", "vintage", "analog", "warm"],
    src: "/art/corner.webp",
    layers: `<LightLeak position={{ x: 1, y: 0.2 }} spread={0.7} intensity={0.3} streaks={0.45} {...look} />`,
  },
  ObjectTracker: {
    kind: "computer vision boxes",
    about: "Boxes around whatever stands out, with a number on each. It looks clever and knows nothing.",
    tags: ["detection", "computer vision", "boxes", "surveillance", "overlay"],
    src: "/art/stones.webp",
    layers: `<ObjectTracker detectionMode="dark" threshold={0.5} layout="grid" cellSize={300} labelMode="percentage" strokeColor="#ffffff" fillColor="#ffffff14" labelBackgroundColor="#ffffff" labelColor="#1b1b1b" fontSize={0.028} {...look} />`,
  },
  Paper: {
    kind: "paper texture",
    about: "Gives flat color the tooth of real paper. Works best on large, quiet areas.",
    tags: ["paper", "texture", "stationery", "grain", "craft"],
    dark: false,
    layers: `
      <SolidColor color="#f0d9b8" />
      <Circle color="#d8553a" center={{ x: 0.42, y: 0.5 }} radius={0.52} />
      <Circle color="#2b5f66" center={{ x: 0.62, y: 0.5 }} radius={0.52} blendMode="multiply" />
      <Paper roughness={0.5} grainScale={0.8} displacement={0.3} {...look} />`,
  },
  ParticleField: {
    kind: "picture made of particles",
    about: "Breaks the picture into thousands of points with depth. Push through them with the pointer and they find their way back.",
    tags: ["particles", "3d", "points", "pointer", "explode"],
    src: "/art/petals.webp",
    bg: "bg-[#0c0a0a]",
    layers: `<ParticleField count={26000} particleSize={0.9} depth={0.9} rotationX={-16} rotationY={{ type: "auto-animate", mode: "ping-pong", outputMin: -26, outputMax: 26, speed: 0.24 }} {...look} />`,
  },
  Pixelate: {
    kind: "big square pixels",
    about: "Big square pixels. Round them off and leave a gap, and you get a peg board.",
    tags: ["pixel", "mosaic", "lego", "led", "8-bit"],
    src: "/art/petals.webp",
    bg: "bg-[#1b1512]",
    layers: `<Pixelate scale={44} gap={0.12} roundness={1} {...look} />`,
  },
  ReflectivePlane: {
    kind: "wet floor reflection",
    about: "A polished floor under whatever is above it, blurrier the further down you look.",
    tags: ["reflection", "floor", "water", "mirror", "product"],
    src: "/art/night.webp",
    layers: `<ReflectivePlane height={0.62} distance={0.7} falloff={0.6} blur={2.4} {...look} />`,
  },
  Sparkle: {
    kind: "twinkling glints",
    about: "Star shaped glints that come and go on the brightest parts of the picture.",
    tags: ["sparkle", "glitter", "stars", "shine", "sea"],
    src: "/art/tide.webp",
    layers: `<Sparkle size={90} intensity={12} threshold={0.42} rayLength={7} colorize={0.5} {...look} />`,
  },
  Stone: {
    kind: "carved in stone",
    about: "Presses the picture into rough stone, veins and all.",
    tags: ["stone", "marble", "carved", "relief", "texture"],
    src: "/art/petals.webp",
    layers: `<Stone intensity={0.9} scale={1.2} contrast={0.2} distortion={0.3} {...look} />`,
  },
  TimeTrail: {
    kind: "long exposure trails",
    about: "Whatever moves leaves a glow behind that fades slowly, like headlights in a long exposure.",
    tags: ["trail", "echo", "long exposure", "light painting", "motion"],
    bg: "bg-[#0b0a12]",
    layers: `
      <SolidColor color="#0b0a12" />
      <Arc color="#ffb35c" radius={0.34} aperture={14} rotation={{ type: "auto-animate", mode: "loop", outputMin: 0, outputMax: 360, speed: 1, easing: "linear" }} />
      <Arc color="#ff5e4d" radius={0.22} aperture={18} rotation={{ type: "auto-animate", mode: "loop", outputMin: 360, outputMax: 0, speed: 1.4, easing: "linear" }} />
      <TimeTrail trailLength={1.6} diffusion={0.6} zoom={1.006} {...look} />`,
    // Hai cung tròn ở trên tự quay, mà địa chỉ của Mixer không viết được chuyển động. Đàn chim thì tự bay.
    mixer: { layers: `<Boids colorA="#ff5e4d" colorB="#ffb35c" agentShape="dot" count={400} size={1.6} speed={2.4} /><TimeTrail {...look} />` },
  },
  VHS: {
    kind: "worn VHS tape",
    about: "A tape that has been watched too often: noise, bleeding color and a line that will not stay down.",
    tags: ["vhs", "tape", "retro", "noise", "80s"],
    src: "/art/corner.webp",
    layers: `<VHS wobble={3} scanlineNoise={1} smear={1.6} {...look} />`,
  },
  Vignette: {
    kind: "darkened corners",
    about: "Dims the corners so the eye goes where you want it.",
    tags: ["vignette", "focus", "edges", "photo", "cinematic"],
    src: "/art/corner.webp",
    layers: `<Vignette radius={0.42} falloff={0.6} intensity={0.9} center={{ x: 0.5, y: 0.55 }} {...look} />`,
  },
  Watercolor: {
    kind: "watercolor painting",
    about: "Lets the colors pool and dry with a darker edge, on paper you can almost feel.",
    tags: ["watercolor", "painting", "paper", "art", "illustration"],
    src: "/art/cup.webp",
    dark: false,
    layers: `<Watercolor radius={6} bleed={0.6} paper={0.25} strength={0.8} {...look} />`,
  },
  Wool: {
    kind: "knitted picture",
    about: "Your picture, as if someone had knitted it over a long winter.",
    tags: ["wool", "knit", "fabric", "felt", "cozy"],
    src: "/art/blocks.webp",
    layers: `<Wool intensity={0.9} scale={3} contrast={-0.1} distortion={0.3} {...look} />`,
  },
};
