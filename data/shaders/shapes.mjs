// Nhóm Shapes: mỗi hình một tấm áp phích hai màu, in hơi nhám. Lớp chính là hình, các núm chỉnh đều tác động lên nó.
const poster = (paper, shape) => `
      <SolidColor color="${paper}" />
      ${shape}
      <FilmGrain strength={0.3} />`;

export default {
  Arc: {
    kind: "pie slice",
    about: "A slice of a circle. Open it, close it, and it is a pie, a fan or a half moon.",
    tags: ["arc", "pie", "wedge", "semicircle", "geometry"],
    dark: false,
    layers: poster("#f3dfc1", `<Arc color="#2c6e6b" radius={0.4} aperture={262} rotation={128} {...look} />`),
  },
  Circle: {
    kind: "round shape, sharp or soft",
    about: "A circle, sharp or soft, filled or outlined. Soft and large, it is a glow. Used as a mask, it is a porthole.",
    tags: ["circle", "dot", "sun", "geometry", "mask"],
    dark: false,
    layers: poster("#f7ead6", `<Circle color="#e4472e" radius={0.8} {...look} />`),
  },
  Crescent: {
    kind: "crescent moon",
    about: "A circle with a bite taken out of it. Move the bite and the moon wanes.",
    tags: ["moon", "crescent", "night", "geometry"],
    layers: poster("#1b2a4a", `<Crescent color="#ffd98a" radius={0.34} innerRatio={0.86} offset={0.16} rotation={325} {...look} />`),
  },
  Cross: {
    kind: "plus sign",
    about: "A plus with arms as long, thick and round as you want them.",
    tags: ["plus", "cross", "add", "geometry"],
    layers: poster("#2d5d50", `<Cross color="#f5d9b0" radius={0.34} thickness={0.11} rounding={0.05} {...look} />`),
  },
  Ellipse: {
    kind: "leaning circle",
    about: "A circle that leans. Two radii and an angle.",
    tags: ["ellipse", "oval", "geometry"],
    dark: false,
    layers: poster("#f2c1a8", `<Ellipse color="#7b2d3b" radiusX={0.44} radiusY={0.24} rotation={328} {...look} />`),
  },
  Flower: {
    kind: "flower shape",
    about: "Petals around a middle. Three for a clover, twelve for a daisy.",
    tags: ["flower", "petals", "daisy", "geometry"],
    layers: poster("#e76f51", `<Flower color="#fff0d2" radius={0.42} sides={8} innerRatio={0.52} rotation={11} {...look} />`),
  },
  Heart: {
    kind: "heart shape",
    about: "A heart. Turn it a little and it looks hand cut.",
    tags: ["heart", "love", "like", "valentine", "geometry"],
    dark: false,
    layers: poster("#f8cfc8", `<Heart color="#c8233c" radius={0.33} rotation={8} {...look} />`),
  },
  Line: {
    kind: "line between two points",
    about: "A straight line between two points: solid, dashed or dotted, with round or square ends.",
    tags: ["line", "dashed", "dotted", "stroke", "geometry"],
    dark: false,
    layers: poster("#efe5d0", `<Line color="#20403c" pointA={{ x: 0.14, y: 0.78 }} pointB={{ x: 0.86, y: 0.22 }} thickness={0.09} style="dashed" dashLength={0.16} gapLength={0.13} {...look} />`),
  },
  Parallelogram: {
    kind: "slanted box",
    about: "A box in a hurry. Set the width, the height and how far it leans.",
    tags: ["parallelogram", "slanted", "speed", "geometry"],
    layers: poster("#1f3b57", `<Parallelogram color="#ff9f5a" width={0.36} height={0.2} skew={0.18} {...look} />`),
  },
  Polygon: {
    kind: "three sides to twelve",
    about: "Three sides to twelve, with corners as round as you like.",
    tags: ["polygon", "hexagon", "triangle", "octagon", "geometry"],
    layers: poster("#d98e04", `<Polygon color="#fff3da" radius={0.4} sides={6} rounding={0.18} rotation={8} {...look} />`),
  },
  Ring: {
    kind: "band in a circle",
    about: "A ring with a band as thin as a wire or as thick as a tire.",
    tags: ["ring", "donut", "circle", "geometry"],
    dark: false,
    layers: poster("#cfe3dc", `<Ring color="#1d6a72" radius={0.31} thickness={0.1} {...look} />`),
  },
  RoundedRect: {
    kind: "rounded box",
    about: "A box with round corners. As a mask, it cuts any other layer into a card.",
    tags: ["rectangle", "card", "rounded", "mask", "geometry"],
    layers: poster("#8c2f39", `<RoundedRect color="#f9dcc4" width={0.4} height={0.27} rounding={0.09} rotation={352} {...look} />`),
  },
  Star: {
    kind: "star shape",
    about: "Three points to twelve, fat or thin. Ten fat ones make a price tag.",
    tags: ["star", "badge", "sticker", "rating", "geometry"],
    layers: poster("#23395b", `<Star color="#ffc857" radius={0.44} sides={5} innerRatio={0.48} rotation={12} {...look} />`),
  },
  Teardrop: {
    kind: "drop shape",
    about: "Round at the bottom, sharp at the top. Turn it over and it is a map pin.",
    tags: ["drop", "water", "pin", "leaf", "geometry"],
    dark: false,
    layers: poster("#dcecee", `<Teardrop color="#1f7a9c" radius={0.21} height={0.42} rotation={14} {...look} />`),
  },
  Trapezoid: {
    kind: "wide at one end",
    about: "Wide at one end, narrow at the other: a lampshade, a bucket, a road going away.",
    tags: ["trapezoid", "lampshade", "geometry"],
    dark: false,
    layers: poster("#efd9b4", `<Trapezoid color="#b5452c" bottomWidth={0.42} topWidth={0.22} height={0.27} {...look} />`),
  },
  Vesica: {
    kind: "leaf shape",
    about: "Where two circles overlap. Upright it is a leaf, on its side an eye.",
    tags: ["leaf", "eye", "lens", "geometry"],
    dark: false,
    layers: poster("#eef0d8", `<Vesica color="#4a7c43" radius={0.62} spread={0.5} rotation={38} {...look} />`),
  },
};
