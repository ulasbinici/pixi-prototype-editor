# Orbit roadmap

Studio is a web authoring tool for designers and animators. Developers can use its portable project data and standalone player in their own applications.

**Current milestone: v0.18.7 · Project browser and example folders**

**Next milestone: v0.19 · Prefab Editor**

## Completed

| Version | Delivered | Example or reference |
| --- | --- | --- |
| Foundation | PixiJS scene editing, GSAP property keys, timeline and JSON/ZIP export | [Studio](README.md) |
| v0.2 | Hierarchy, transforms, groups, render layers and sprite atlases | [Space Example](example-projects/space-example/) |
| v0.3 | Vector shapes, editable text, local fonts and bitmap fonts | [Features](features.md) |
| v0.4 | Animated sprites, sequence and frame keys, timeline and continuous playback | [Space Example](example-projects/space-example/) |
| v0.5 | Spine 4.2, animation and skin tracks, stage key editing and auto-key | [Space Example](example-projects/space-example/) |
| v0.6 | Audio sprites, sound instances and timeline cues | [Component Lab](example-projects/component-lab/README.md) |
| v0.7 | Multi-scene project folders, TypeScript, separate Core and Runtime, Studio panels, SDK and prefabs | [SDK](packages/sdk/README.md) |
| v0.8.0–5 | Bézier path drawing, path playback, presets and reusable exports | [Motion Lab](example-projects/motion-lab/README.md) |
| v0.8.6–10 | Path sampling, mesh ropes, animated trails and reveals | [Particle Tail](example-projects/particle-tail/README.md) |
| v0.8.11–17 | Module manifests, optional providers, Package Manager, npm dependency sync and developer ZIP | [Project workflow](README.md) |
| v0.9.0 | Fixed or tracking camera, offsets, zoom, world bounds, editor framing and standalone playback | [Camera Lab](example-projects/camera-lab/README.md) |
| v0.9.1 | Multiple camera components, framing gizmos, motion paths and script-driven cuts | [Camera Cuts](example-projects/camera-lab/README.md) |
| v0.9.2 | Compact camera markers and transparent corner handles | [Camera Lab](example-projects/camera-lab/README.md) |
| v0.10.0 | Tilemap data and PixiJS rendering | [Features](features.md) |
| v0.10.1 | Tile palette and tileset settings | [Features](features.md) |
| v0.10.2 | Brush, eraser, rectangle and flood fill | [Features](features.md) |
| v0.10.3 | Tile grid, snapped drawing, cell selection, toolbar creation dialog and rectangular cells | [Features](features.md) |
| v0.10.4 | Tile layers, parallax and reusable terrain atlas | [Tilemap Lab](example-projects/tilemap-lab/README.md) |
| v0.10.5 | Tile collision metadata and editing overlay | [Collision Lab](example-projects/tilemap-lab_collision/README.md) |
| v0.10.6 | Level export verification | [Features](features.md) |
| v0.10.7 | Native component registry | [Features](features.md) |
| v0.10.8 | Component Inspector and actions | [Features](features.md) |
| v0.10.9 | Parallax component | [Features](features.md) |
| v0.10.10 | Camera component | [Features](features.md) |
| v0.10.11 | Runtime component lifecycle | [Features](features.md) |
| v0.10.12 | Script component access | [Features](features.md) |
| v0.10.13 | Package Manager component catalog | [Features](features.md) |
| v0.10.14 | Component example and migration tests | [Native Lab](example-projects/native-lab/README.md) |
| v0.11.0 | Optional Rapier2D, Rigidbody2D, box and tile colliders, one-way surfaces and sensor contacts | [Physics Lab](example-projects/physics-lab/README.md) |
| v0.12.0 | Held keys, horizontal movement, grounded jumps and contact events for trusted scripts | [Gameplay Lab](example-projects/gameplay-lab/README.md) |
| v0.13.0 | Particle Editor, deterministic trails, bursts, lifetime controls and reusable presets | [Particle Lab](example-projects/particle-lab/README.md) |
| v0.13.1 | Independent behavior cards, editable spawn origins and floating particle and tile tools | [Particle Lab](example-projects/particle-lab/README.md) |
| v0.14.0 | Level design | [Skybridge Creek](example-projects/platform-game/README.md), tileset and parallax |
| v0.14.1 | Character | Spine Boy idle, run and jump |
| v0.14.2 | Camera | Follow and level bounds |
| v0.14.3 | Shooting | Projectiles and hits |
| v0.14.4 | Enemies | Patrol and attack prefabs |
| v0.14.5 | Health | Damage, death and respawn |
| v0.14.6 | Collectibles | Coins, score and HUD |
| v0.14.7 | Feedback | Particles and sound |
| v0.14.8 | Game flow | Finish, game over and restart |
| v0.14.9 | Distribution | [Studio ZIP and standalone browser build](example-projects/platform-game/README.md#standalone-browser-build) |
| v0.15.0 | Local Studio UI controls | [UI](apps/studio/src/components/ui/index.ts) |
| v0.15.1 | Inspector layout | Responsive property and action rows |
| v0.15.2 | Project browser | Resource categories and scenes |
| v0.15.3 | Views | List and adjustable thumbnails |
| v0.15.4 | TypeScript | Project files, editor tabs and Console |
| v0.15.5 | Navigation | Search, filters and folder breadcrumbs |
| v0.15.6 | Script actions | Create, rename, move, duplicate and delete |
| v0.15.7 | Script binding | Drag a single component onto a hierarchy row |
| v0.15.8 | Script folders | Nested paths and confirmed disk removals |
| v0.15.9 | Local play | [Browser Lab](example-projects/browser-lab/README.md) and new-tab tests |
| v0.16.0 | Standalone Player | [Player entry](apps/player/main.js) |
| v0.16.1 | Project Builder | [Package](packages/project-builder/src/index.ts) |
| v0.16.2 | Build settings | Select one scene, title, canvas resolution and fit mode |
| v0.16.3 | Local preview | Same player receives unsaved scene data |
| v0.16.4 | Web ZIP | Relative URLs for static HTTP hosting |
| v0.16.5 | Optional modules | Include only required or enabled Spine, audio and Rapier chunks |
| v0.16.6 | Media check | Optional trimming of unreferenced visual assets in scenes without active scripts |
| v0.16.7 | Splash | Configurable loading message and launch prompt |
| v0.16.8 | Build report | ZIP size, included files, modules and build errors |
| v0.16.9 | Distribution tests | [Browser Lab, Infinite Runner, Gameplay Lab](tests/web-build.spec.js) |
| v0.16.10 | Project browser | Multi-select type menu and consistent file thumbnails |
| v0.16.11 | Command registry | [Menu commands](apps/studio/src/editor/Commands.ts) and keyboard navigation |
| v0.16.12 | Application menus | File, Edit, Project, Scene, View, Settings and Window |
| v0.16.13 | Project lifecycle | New, close, dirty indicator and discard confirmation |
| v0.16.14 | Preferences | Local appearance and project grid metadata |
| v0.16.15 | World editing | Off-frame rendering and selection, framing, marquee, grid, rulers and snapping |
| v0.16.16 | Guides — Drag from rulers, edit coordinates and snap to guides | [Workspace](features.md#studio-workspace--v0161620) |
| v0.16.17 | Selection refinement — More selection modes for nested groups and tile layers | [Workspace](features.md#studio-workspace--v0161620) |
| v0.16.18 | Multi-edit — Shared inspector values and distribution tools | [Workspace](features.md#studio-workspace--v0161620) |
| v0.16.19 | Context tools — Context menus, smart guides and gizmo filters | [Workspace](features.md#studio-workspace--v0161620) |
| v0.16.20 | Workspace — Command palette, keyboard customization and named layouts | [Workspace](features.md#studio-workspace--v0161620) |
| v0.17.0 | [Gameplay SDK](packages/sdk/README.md) groups per-attachment APIs and retains flat calls. [Night Relay](example-projects/infinite-runner/README.md) uses the grouped context. | [SDK](packages/sdk/README.md) |
| v0.17.1 | Night Relay binds its score through textObject(). Inspector and worker filter text targets and reuse SceneObject prefab remapping. | [SDK](packages/sdk/README.md) |
| v0.17.2 | Scene queries by ID, typed text lookup and duplicate-safe name searches. | [SDK](packages/sdk/README.md) |
| v0.17.3 | Shared script clock, audio cue playback and direct events. Camera Lab, Component Lab, Gameplay Lab, Skybridge Creek and Night Relay use grouped APIs. | [SDK](packages/sdk/README.md) |
| v0.18.0 | Project browser — Nested resource paths and a folder tree | [Project browser](features.md#v018-project-browser) |
| v0.18.1 | File actions — Create, rename, duplicate and remove | [Project browser](features.md#v018-project-browser) |
| v0.18.2 | Organize — Move files and folders by drag and drop | [Project browser](features.md#v018-project-browser) |
| v0.18.3 | Navigation — Breadcrumbs, history and scoped search | [Project browser](features.md#v018-project-browser) |
| v0.18.4 | Context actions — Right-click files and directories | [Project browser](features.md#v018-project-browser) |
| v0.18.5 | Asset Inspector — Details and usage | [Project browser](features.md#v018-project-browser) |
| v0.18.6 | Repair — Missing file recovery | [Project browser](features.md#v018-project-browser) |
| v0.18.7 | Examples — Migrate example folders | [Project browser](features.md#v018-project-browser) |

Canvas selection reveals nested rows. [Night Relay](example-projects/infinite-runner/README.md), an endless runner with recycled tilemaps and randomized gates, demonstrates linked obstacle and road prefabs and a single script-driven distance label.

The Spawn shape selector previews bounds and supports a torus with adjustable inner and outer radii. Empty emitters use their origin marker without a zero-area selection rectangle.

## Planned

| Version | Milestone | First use case |
| --- | --- | --- |
| v0.19 | Prefab Editor | Isolated editing |
| v0.20 | Workspace | Panel docking |
| v0.21 | Animation Studio | Timeline and curve editing |
| v0.22 | Particle Studio | Behaviors and effects |
| v0.23 | Developer integration | VS Code and Cursor extensions, project loading, runtime dependencies and build tools |
| v0.24 | Framework support | External components, custom Inspectors, framework tools and Rainbet slot integration |
| Backlog | Editor productivity | hierarchy menus, component clipboard, docking, Inspector consistency and more particle behaviors |
| Backlog | Optional hosting integration | Hosted projects and share links remain out of scope for local builds |

Debugger work is deferred. Keep script source identities and the worker boundary available for future source maps and pause controls.

Keep game-specific frameworks outside Core.

Update this file when a milestone ships or priorities change. Move verified work to Completed, link its example, and adjust the current and next milestones.
