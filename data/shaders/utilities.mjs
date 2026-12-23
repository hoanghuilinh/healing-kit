export default {
  Group: {
    kind: "layers in a row",
    about: "Holds several layers and treats them as one: line them up, move them together, mask them all at once.",
    tags: ["group", "layout", "row", "column", "container"],
    dark: false,
    layers: `
      <SolidColor color="#f2e3c6" />
      <Group flow={{ mode: "row", gap: { unit: "uv", value: 0.12 }, align: "center" }} {...look}>
        <Circle color="#d8472f" radius={0.3} />
        <Polygon color="#1f5f6b" radius={0.13} sides={4} rotation={45} />
        <Star color="#eaa52c" radius={0.16} sides={5} rotation={-90} />
      </Group>
      <FilmGrain strength={0.3} />`,
  },
};
