# Healing Kit

Free React components for Tailwind CSS: forms, navigation, overlays, data, AI interfaces, motion, blocks and pages. Try them live at [healing-kit.vercel.app](https://healing-kit.vercel.app), tune them, then copy the code or install with the shadcn CLI.

```bash
npx shadcn@latest add hoanghuilinh/healing-kit/tilt-card
```

There are also 216 shaders that draw with [Shaders](https://github.com/shader-effects-inc/shaders) by Shader Effects Inc.: 201 from the library, and 15 starters that grew out of its examples and carry all of their code. Each one has its settings, a still picture for browsers without WebGPU, and an install command:

```bash
npx shadcn@latest add hoanghuilinh/healing-kit/mesh-gradient-shader
```

The [Shader Mixer](https://healing-kit.vercel.app/shaders/mix) stacks them like layers in a design tool, with groups, blend modes and masks, and writes the whole stack as one component.

Each component is one file that you own. It uses the standard shadcn color tokens, so your theme applies as soon as you paste it.

## Work on it

```bash
npm install
```

```bash
npm run dev
```

The site runs at http://localhost:3100. Components live in `registry/kit/<name>/`, and the shaders are written from `data/shaders/`. Run `npm run check` before you open a pull request.

Working docs are in Vietnamese: start with [CLAUDE.md](CLAUDE.md) and [docs/HANDOFF.md](docs/HANDOFF.md).

## License

[MIT](LICENSE). Code adapted from other projects is listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
