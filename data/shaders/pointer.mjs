// Nhóm Interactive: thứ chỉ sống dậy khi có con trỏ. `scene: "pointer"` để trang tự lướt thử một con trỏ khi chưa ai chạm.
export default {
  Boids: {
    kind: "flock of birds",
    about: "Two thousand birds at dusk, each one only watching its neighbors. Scare them with the pointer.",
    tags: ["birds", "flock", "murmuration", "swarm", "pointer"],
    warmup: 2500,
    layers: `
      <LinearGradient
        stops={[
          { color: "#2b2f5a", position: 0 },
          { color: "#a5527a", position: 0.45 },
          { color: "#f7a271", position: 0.78 },
          { color: "#ffd9a0", position: 1 },
        ]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        colorSpace="oklab"
      />
      <Boids colorA="#1d1730" colorB="#fff1d6" agentShape="arrow" count={2000} size={1.2} speed={1.6} {...look} />`,
  },
  ChromaFlow: {
    kind: "color that follows the pointer",
    about: "Liquid color that runs after the pointer, a different one for each direction.",
    tags: ["fluid", "liquid", "color", "pointer", "hover"],
    scene: "pointer",
    bg: "bg-[#1a1030]",
    layers: `
      <SolidColor color="#1a1030" />
      <ChromaFlow baseColor="#e4572e" upColor="#ffcf70" downColor="#7a2f6b" leftColor="#2bb3a3" rightColor="#ff7a59" intensity={1.1} radius={3.4} {...look} />`,
  },
  CursorRipples: {
    kind: "ripples under the pointer",
    about: "The picture lies under a few inches of water, and the pointer is your finger.",
    tags: ["water", "ripples", "pointer", "hover", "pond"],
    scene: "pointer",
    src: "/art/petals.webp",
    layers: `<CursorRipples intensity={13} decay={7} radius={0.5} chromaticSplit={0.8} {...look} />`,
  },
  CursorTrail: {
    kind: "comet tail pointer",
    about: "A ribbon of color that chases the pointer and narrows as it falls behind.",
    tags: ["trail", "comet", "pointer", "ribbon", "hover"],
    scene: "pointer",
    bg: "bg-[#121019]",
    layers: `<CursorTrail colorA="#ffd27a" colorB="#e0415f" radius={2} length={2} softness={0.4} shrink={0.7} {...look} />`,
  },
  Fog: {
    kind: "drifting fog",
    about: "Fog that fills the frame and parts for the pointer. It closes again behind you.",
    tags: ["fog", "mist", "weather", "atmosphere", "pointer"],
    src: "/art/ridges.webp",
    warmup: 1500,
    layers: `<Fog colorA="#e8eef0" colorB="#5b7486" opacity={0.62} speed={0.8} turbulence={1.4} mouseInfluence={0.5} mouseRadius={0.16} {...look} />`,
  },
  GridDistortion: {
    kind: "picture on a rubber grid",
    about: "The picture is printed on a rubber sheet, divided into squares. Drag the pointer and the squares give way.",
    tags: ["grid", "warp", "pointer", "hover", "pixel"],
    scene: "pointer",
    src: "/art/petals.webp",
    layers: `<GridDistortion intensity={5} decay={0.8} radius={1} gridSize={32} {...look} />`,
  },
  InkFlow: {
    kind: "ink in water",
    about: "Draw with the pointer and the ink curls away on its own after you let go.",
    tags: ["ink", "fluid", "paint", "draw", "pointer"],
    scene: "pointer",
    bg: "bg-[#0f1418]",
    layers: `<InkFlow colorMode="custom" color1="#e4472e" color2="#f3b04a" color3="#1f8f86" radius={0.4} force={2} curl={12} decay={0.18} {...look} />`,
  },
  Liquify: {
    kind: "push the picture around",
    about: "The picture behaves like pudding. Push it and it wobbles back into place.",
    tags: ["liquid", "jelly", "warp", "pointer", "hover"],
    scene: "pointer",
    src: "/art/blocks.webp",
    layers: `<Liquify intensity={15} stiffness={3} damping={2.4} radius={1} {...look} />`,
  },
  MagneticFilings: {
    kind: "iron filings and a magnet",
    about: "The school experiment: iron filings on paper, and the pointer is the magnet.",
    tags: ["magnet", "physics", "field", "particles", "pointer"],
    scene: "pointer",
    bg: "bg-[#f1ebdf]",
    dark: false,
    layers: `<MagneticFilings colorA="#2a2c30" colorB="#c8452b" shape="streak" count={9000} size={1.5} reach={0.8} strength={2.2} {...look} />`,
  },
  ParticleFlow: {
    kind: "dust in the air",
    about: "Dust drifting in sunlight. Wave the pointer through it and the eddies carry on for a while.",
    tags: ["dust", "particles", "fluid", "air", "pointer"],
    bg: "bg-[#10201c]",
    warmup: 1500,
    layers: `<ParticleFlow colorA="#8fd6bd" colorB="#ffd98e" count={9000} size={1.3} trails={0.6} swirl={32} ambient={0.4} {...look} />`,
  },
  PixelSort: {
    kind: "sort pixels as you point",
    about: "Pixels near the pointer line up by brightness and stay that way for a while.",
    tags: ["pixel sorting", "glitch", "pointer", "art", "streaks"],
    scene: "pointer",
    src: "/art/tide.webp",
    layers: `<PixelSort radius={0.34} strength={0.5} decay={0.06} axis="vertical" {...look} />`,
  },
  PixelThrow: {
    kind: "fling the pixels",
    about: "Flick the pointer and the bright pixels fly off with it, then slide home.",
    tags: ["pixels", "throw", "physics", "pointer", "smear"],
    scene: "pointer",
    src: "/art/petals.webp",
    layers: `<PixelThrow strength={0.5} radius={0.26} friction={0.22} momentum={0.7} {...look} />`,
  },
  ReactionDiffusion: {
    kind: "living coral pattern",
    about: "The chemistry behind zebra stripes and coral. It keeps growing, and grows faster where you draw.",
    tags: ["pattern", "coral", "organic", "turing", "growth"],
    bg: "bg-[#0f3c42]",
    warmup: 4000,
    idle: ["childInfluence", "childContrast", "childThreshold", "childInvert"],
    layers: `<ReactionDiffusion preset="coral" colorA="transparent" colorC="#ff9a6b" colorB="#ffe8cf" featureSize={3.4} speed={12} relief={0.6} {...look} />`,
  },
  Shatter: {
    kind: "cracked glass",
    about: "Your picture behind broken glass. The pieces near the pointer shift and catch the light.",
    tags: ["glass", "broken", "crack", "shards", "pointer"],
    scene: "pointer",
    src: "/art/corner.webp",
    layers: `<Shatter crackWidth={1.4} intensity={9} radius={0.7} chromaticSplit={1.6} refractionStrength={7} shardLighting={0.2} seed={7} {...look} />`,
  },
  Smoke: {
    kind: "rising smoke",
    about: "Smoke from somewhere below the frame, curling as it climbs. Wave it away with the pointer.",
    tags: ["smoke", "incense", "fluid", "steam", "pointer"],
    bg: "bg-[#101013]",
    warmup: 9000,
    layers: `<Smoke colorA="#ffe3c2" colorB="#8c5a6e" emitFrom={{ x: 0.5, y: 0.96 }} speed={40} spread={24} emitRadius={0.05} detail={30} dissipation={0.1} gravity={2} {...look} />`,
  },
  SmokeFlow: {
    kind: "smoke from the pointer",
    about: "The pointer is a stick of incense. Move it slowly.",
    tags: ["smoke", "incense", "pointer", "trail", "fluid"],
    scene: "pointer",
    bg: "bg-[#0e1016]",
    layers: `<SmokeFlow colorA="#ffe0b8" colorB="#d8574a" intensity={1.2} emitRadius={0.08} detail={26} dissipation={0.4} gravity={1.2} {...look} />`,
  },
};
