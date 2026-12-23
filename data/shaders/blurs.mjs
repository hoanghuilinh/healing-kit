// Nhóm Blurs: làm mờ ảnh. Ảnh được chọn sao cho mỗi kiểu mờ có lý do để ở đó.
export default {
  AngularBlur: {
    kind: "spin blur",
    about: "Spins the picture around a point, sharp in the middle and smeared toward the edges, like a wheel at speed.",
    tags: ["blur", "spin", "rotation", "motion", "speed"],
    src: "/art/petals.webp",
    layers: `<AngularBlur intensity={34} focus={0.16} highlights={0.4} {...look} />`,
  },
  Blur: {
    kind: "soft focus",
    about: "A plain, even blur. Turns any picture into a calm backdrop for the words on top of it.",
    tags: ["blur", "gaussian", "backdrop", "soft", "background"],
    src: "/art/tide.webp",
    layers: `<Blur intensity={46} {...look} />`,
  },
  BokehBlur: {
    kind: "lens blur with bokeh",
    about: "The blur of a fast lens. Every bright spot opens into a disc, a heart or a star.",
    tags: ["blur", "bokeh", "lens", "city lights", "photo"],
    src: "/art/meadow.webp",
    layers: `<BokehBlur radius={26} highlightGain={10} highlightThreshold={0.5} bladeShape="circle" chromaticFringe={0.35} {...look} />`,
  },
  ChannelBlur: {
    kind: "blur one color at a time",
    about: "Blurs red, green and blue by different amounts, so a sharp white line grows a colored glow.",
    tags: ["blur", "rgb", "glow", "halation", "neon", "print"],
    layers: `
      <SolidColor color="#0b0b0d" />
      <Flower color="#0b0b0d" strokeColor="#ffffff" strokeThickness={0.02} radius={0.62} sides={9} innerRatio={0.5} />
      <ChannelBlur redIntensity={0} greenIntensity={30} blueIntensity={80} {...look} />`,
  },
  DiffuseBlur: {
    kind: "grainy scatter blur",
    about: "Scatters every pixel a little way from home. Softer than grain, rougher than blur.",
    tags: ["blur", "grain", "scatter", "frosted", "texture"],
    src: "/art/silk.webp",
    layers: `<DiffuseBlur intensity={54} {...look} />`,
  },
  LinearBlur: {
    kind: "motion blur",
    about: "Drags the picture along one line. A sunset becomes a few long strokes of color.",
    tags: ["blur", "motion", "speed", "streaks", "photo"],
    src: "/art/tide.webp",
    layers: `<LinearBlur intensity={92} angle={0} highlights={0.3} {...look} />`,
  },
  ProgressiveBlur: {
    kind: "blur that fades in",
    about: "Sharp at one end, melting at the other. Made for captions at the bottom of a photo.",
    tags: ["blur", "gradient blur", "caption", "fade", "ios"],
    src: "/art/corner.webp",
    layers: `<ProgressiveBlur intensity={78} angle={90} center={{ x: 0.5, y: 0.36 }} falloff={0.5} {...look} />`,
  },
  TiltShift: {
    kind: "miniature effect",
    about: "Keeps one band in focus and lets the rest go, until a real room looks like a dollhouse.",
    tags: ["blur", "tilt-shift", "miniature", "focus", "photo"],
    src: "/art/corner.webp",
    layers: `<TiltShift intensity={62} width={0.2} falloff={0.4} center={{ x: 0.5, y: 0.6 }} {...look} />`,
  },
  ZoomBlur: {
    kind: "rush away from a point",
    about: "Everything rushes away from one point, the way it looks when you twist the lens during the shot.",
    tags: ["blur", "zoom", "speed", "radial", "impact"],
    src: "/art/night.webp",
    layers: `<ZoomBlur intensity={46} center={{ x: 0.5, y: 0.5 }} focus={0.12} highlights={0.6} {...look} />`,
  },
};
