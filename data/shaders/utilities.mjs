export default {
  Group: {
    kind: "layers in a row",
    about: "Holds several layers and treats them as one: line them up, move them together, mask them all at once.",
    tags: ["group", "layout", "row", "column", "container"],
    dark: false,
    layers: `
      <SolidColor color="#f2e3c6" />
      <Group flow={{ mode: "row", gap: 48, align: "center" }} {...look}>
        <Circle color="#d8472f" radius={0.3} />
        <RoundedRect color="#1f5f6b" width={0.15} height={0.15} rounding={0.04} />
        <Star color="#eaa52c" radius={0.16} sides={5} rotation={270} />
      </Group>
      <FilmGrain strength={0.3} />`,
  },
};
