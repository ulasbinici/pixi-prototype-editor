# Orbit contributor guide

Orbit is a web editor for prototyping PixiJS scenes. Designers author projects in Studio. Developers can consume the exported data or use the standalone player. Keep projects portable across those environments.

## Start here

1. Run `git status -sb`. Preserve unrelated edits. Check for more specific instructions in the directories you touch.
2. Find the owner in the [current code map](agents/code-map.md). Follow the relevant call sites and read the closest test before editing.
3. Apply the [coding standards](agents/standards.md) and [feature workflow](agents/features.md). For structural changes, follow the [architecture guide](architecture.md).
4. Check [roadmap.md](roadmap.md) for milestone order. Update it with each completed milestone or scope change. Check [features.md](features.md) for product scope and [tachstach.md](tachstach.md) for technology decisions. Use English for project documentation, source comments, UI copy, examples and test descriptions. Preserve external identifiers and user-authored content.

## PixiJS references

For PixiJS work, start with the relevant project skill for [PixiJS v8](.agents/skills/pixijs/SKILL.md), [PixiJS 3D](.agents/skills/pixijs-3d/SKILL.md) or [PixiJS Sound](.agents/skills/pixijs-sound/SKILL.md). Verify version-sensitive behavior against the installed package. These files are copied from [pixijs-skills at 85b33ab](https://github.com/pixijs/pixijs-skills/tree/85b33ab522fb49069cb989d4cba47b59fbad6ed3/skills) with the [MIT license](.agents/skills/LICENSE-pixijs).

## Invariants

- Studio starts with a blank project. Keep sample scripts, scenes, generators and media under `example-projects/<project>/`. Open examples through the regular project flow.
- Core stays usable in Node without a DOM or renderer. Runtime consumes Core. Studio consumes both. Keep game-specific frameworks outside these layers.
- Preserve saved projects, public package entry points and editor behavior during refactors. Keep script execution behind the existing trust flow.
- Update the code map in the same change as a move or ownership change. Record new conventions once in the relevant guide and link to them here.

## GSAP references

For animation work, consult [GSAP core](.agents/skills/gsap-core/SKILL.md), [timelines](.agents/skills/gsap-timeline/SKILL.md) and [plugins](.agents/skills/gsap-plugins/SKILL.md). All eight project skills are vendored from [GreenSock at aed9cfd](https://github.com/greensock/gsap-skills/tree/aed9cfd3277740755f6bfc1155c7aa645403b760/skills) under the [MIT license](.agents/skills/LICENSE-gsap).

## Verification and delivery

Run commands from the repository root. Use `npm ci` for a clean dependency install and `npm run dev` for interactive development.

Keep command output in the terminal by default. When capturing build, test, dev server or runtime diagnostics, write only under the repository's `logs/` directory. Reuse names such as `logs/build.log` and `logs/test.log` to avoid accumulating files.

```sh
npm run build
npm run build:runtime
npm test
```

Studio's build runs Svelte and TypeScript checks. Browser tests use installed Chrome and serve files from `dist/`. Rebuild after edits before trusting a browser test. For focused checks, see the feature workflow. Documentation-only changes need link and path checks plus `git diff --check`.

Commit completed milestones locally, staging only relevant files. Leave remote pushes to an explicit request. Report the checks actually run and any remaining risks.
