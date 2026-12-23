# Technology decisions

Orbit uses npm workspaces. The browser editor and exported player share a versioned project format. See the [architecture guide](architecture.md) for dependency direction and the [code map](agents/code-map.md) for implementation owners.

## Workspace boundaries

| Package | Responsibility |
| --- | --- |
| `@orbit/core` | Scene schemas, validation, asset paths, atlas and audio region parsing, timing and serialization. Runs in Node without a DOM. |
| `@orbit/runtime` | PixiJS objects, GSAP playback, Spine resources and sound. The runtime build includes Core. Host applications supply the external rendering and playback dependencies. |
| `@orbit/studio` | Svelte 5, strict TypeScript and Vite. Studio owns file access, ZIP handling with fflate, tools and panels. Each editor session has its own Svelte context. |
| `@orbit/sdk` | Component registration, field schemas and scripting contracts. |

Use Playwright for browser workflows and portable data checks. See [verification instructions](AGENTS.md). Package manifests and the lockfile record dependency versions.

## Scene data and animation

Store object properties, transforms and resource references in the scene. Keep selection, zoom, active tools and PixiJS instances outside the serialized document. Canvas and Inspector edits share the undo history. A drag should produce a single undo step. When adding an object type, provide its defaults, renderer and Inspector fields together.

PixiJS 8 renders the scene. The `parent` field controls transform inheritance. The `layer` field controls drawing through render layers. Preview and exported playback share the runtime.

GSAP evaluates transitions between property keys. Each track identifies an object and property. Times are in seconds. Adjacent keys determine duration and the destination key defines incoming easing. Separate properties can animate concurrently. Keep path geometry independent of timing and editor handles so different playback durations can reuse a curve.

## Providers

- [Spine for PixiJS](https://esotericsoftware.com/spine-pixi) uses the scene clock for the Spine 4.2 examples. Check export and runtime compatibility together when upgrading.
- `@pixi/sound` uses a shared Web Audio clock. AudioBufferSourceNode schedules clips and GainNode controls output.
- The initial particle prototype review covered sprite trails, editor field metadata and Spine emitters. Random sampling must support reproducible seeks. Imported path data must never execute expressions as code. The current rendering and behavior decisions appear below.
- Evaluate 3D separately when a project needs perspective or depth.

## TypeScript and the component SDK

Load Monaco on demand. Its TypeScript worker extracts Inspector metadata without executing project code. A script defines shared behavior and fields. Each attachment stores its own settings and references. Trusted Run sessions send lifecycle, keyboard and pointer events to a worker. Keep that boundary intact when adding debugging tools. See the [SDK guide](packages/sdk/README.md).

## Local files and export

Folder and ZIP workflows share scene serialization. Keep relative paths portable. A folder manifest lists scene files and the active scene. ZIP exports retain `scene.json` for compatibility and add a manifest when needed. The first transfer should include referenced files. Later JSON-only exports can reuse unchanged files.

Studio holds File System Access handles for the current session. It checks for external changes before writing and skips unchanged files. Browsers without write access use directory import and ZIP download.

The Project browser separates resource IDs from paths. Moving a resource preserves serialized references and moves companion files together. Empty folders use editor metadata. Missing manifest media can be supplied before decoding. A successful save writes replacements at the expected paths.

## Tilemap drawing · v0.10.0–3

A tilemap references an existing scene asset. Its row-major cells store atlas names or zero-based slice indices as strings, with null for empty cells. Studio tracks grid visibility and selection separately. Runtime uses native PixiJS containers and sprites and shares each frame texture within a map. Evaluate an optional tile renderer after profiling dense levels.

Tilemap cells store width in `size` and an optional `height` in pixels. Older projects omit height and use size for both axes.

Tilemap collisions use an optional `collisions` array aligned with `cells`. A null entry means no collision. Metadata does not require a physics library.

## Native components · v0.10.6–14

Core owns typed, serializable `nativeComponents` entries and upgrades legacy item data in memory. Runtime computes parallax on wrapper containers after resolving camera targets, resetting transforms before each seek. Built-ins use the existing PixiJS dependency. Studio passes snapshots to trusted scripts and validates playback commands. Script bindings stay in `components`. Standalone hosts can play authored camera and parallax data without evaluating project scripts.

## Rapier2D · v0.11.0

Studio dynamically imports @dimforge/rapier2d-compat 0.19.3. Runtime declares it as an optional peer. Package Manager can enable it explicitly. Enabled physics components also activate the module automatically. Developer ZIP generates provider imports and dependencies from the project module list.

Runtime uses 100 pixels per meter, positive Y gravity of 9.81 m/s² and a 60 Hz fixed step. Adjacent collision cells of the same kind share a horizontal collider. One-way filtering reads pre-step body data. Backward seeks rebuild the world and replay from zero. A single catch-up is limited to 36,000 steps. Dispose the player to release the Rapier world and event queue.

## Particle rendering · v0.13.0

The rb/particle source informed the emission parameters and lifetime interpolation. The shipped renderer uses PixiJS v8 ParticleContainer and Particle directly. No local source dependency, shared ticker or script expressions are required. Core enumerates deterministic births from absolute scene time and seed. Runtime reuses up to 1,024 live particles per emitter and samples authored X/Y tracks and motion paths at birth. Newer births take priority at the limit.

Emitters share the owner's parent space and render behind the owner. Parent transforms affect the whole trail. Live physics and script translations do not contribute historical birth positions. Spine particles and per-emitter filter chains remain outside this release.

## Particle behavior registry · v0.13.1

Each emitter stores an array of { type, enabled, config } entries. Orbit uses its own schema inspired by the Rainbet emitter registry. This is not a direct loader for Rainbet project files. Legacy Orbit settings and version 1 presets convert to behavior entries. Version 2 presets retain the behavior list. Color, alpha and size interpolate linearly. Speed curves integrate piecewise to reproduce distances on direct seeks. Offsets are measured in local pixels from the owner pivot and transformed at birth. Motion vectors remain in parent coordinates.
