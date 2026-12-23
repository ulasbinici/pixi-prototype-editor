# Orbit · Pixi Prototype Editor

Orbit is a browser editor for prototyping 2D scenes with PixiJS. Designers can arrange assets, animate objects and share playable web builds. Developers can load the same scene data in a PixiJS application or extend a project with TypeScript components.

[Roadmap](roadmap.md) · [Feature guide](features.md) · [Technology decisions](tachstach.md) · [Gameplay SDK](packages/sdk/README.md)

## Run Studio locally

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Studio starts with one empty **Untitled** scene. Examples stay in their own project folders.

## Try a project

Choose **File → Open Project Folder…** (Ctrl+O) and select a folder containing `demo.project.orbit`. Start with [Space Example](example-projects/space-example/README.md) to edit a scene or [Component Lab](example-projects/component-lab/README.md) to try a scripted button.

| Example | Try this |
| --- | --- |
| [Motion Lab](example-projects/motion-lab/README.md) | Draw a path and scrub through a turn. |
| [Particle Tail](example-projects/particle-tail/README.md) | Seek to two seconds and edit Flight's path to steer both ribbons. |
| [Camera Lab](example-projects/camera-lab/README.md) | Follow a target and inspect camera bounds. |
| [Particle Lab](example-projects/particle-lab/README.md) | Move an emitter and adjust its behaviors. |
| [Skybridge Creek](example-projects/platform-game/README.md) | Inspect the terrain atlas and run the platform game. |
| [Night Relay](example-projects/infinite-runner/README.md) | Explore background folders and obstacle prefabs. |

## Make your first animation

1. Drop a PNG or WebP onto the canvas. Drop it into **Project** instead to import it without placing an object.
2. Select the sprite and add a **Position X** key at time zero. Move the playhead forward, add another X key and select its diamond.
3. Drag the sprite horizontally on the canvas. The selected key records the new position. Press Space to preview the motion.
4. Open **Project folders** to organize files. Click a resource to see its ID, paths and references in the current scene. Drag it onto the canvas to create another instance.
5. Select a TypeScript file in Project to open it beside the Scene tab. Use **Run** for interactive behavior. Only approve scripts you trust.

Drag the dividers to resize Hierarchy, Inspector and the bottom panel. Double-click a divider to reset it. The [feature guide](features.md) covers shortcuts, timeline controls and import formats.

## Save and share

| Goal | Action |
| --- | --- |
| Continue editing locally | Use **File → Save Project to Folder…** with an empty folder, then Ctrl+S. |
| Transfer an editable project | Choose **File → Download ZIP**. Reopen it with **File → Open Project ZIP…**. |
| Update an existing integration | Export scene JSON when the referenced files already exist at the expected paths. |
| Let someone play in a browser | Use **Project → Build Web Game…** and host the extracted build. |

Folder projects store readable scene JSON under `scenes/` and TypeScript under `scripts/`. Browsers without folder write access import a copy and save a ZIP. Keep an editable copy before distributing a web build.

## Load an exported scene in PixiJS

Extract the project ZIP into a static directory served by your application. In this workspace, import `@orbit/runtime`. For an external Vite project, start with the developer export below.

```ts
import { loadProjectScene, loadScene } from "@orbit/runtime";

// Load the active scene. Pass a zero-based scene index to select another.
const view = await loadProjectScene("/lunar/project.json");
// For a single scene without a manifest, use this instead.
// const view = await loadScene("/lunar/scene.json");

app.stage.addChild(view.container);
playButton.onclick = () => view.play(); // A user gesture enables audio.
// Pause, seek in seconds or stop with view.pause(), view.seek(1) and view.stop().
// Call view.destroy() when removing the scene.
```

The host application controls canvas size and background color.

## Package Manager and developer exports

Open **Project → Package Manager** to see the core libraries and optional providers. Enable a provider to retain it even without assets. Expand Required entries to locate resources across all scenes. Remove the resources before disabling the provider. Studio loads supported modules locally and never runs npm.

Save a project folder to synchronize package.json. Use **Project → Export Developer ZIP** for a Vite player with a local copy of Core and Runtime. Review package.json, then run `npm install`, `npm run dev` and `npm run build` in the extracted directory. The player loads the active scene and plays its visual timeline and audio. Project scripts remain data. Add custom application logic in src/main.ts. Re-export to regenerate providers when module selection changes.

For custom players, load the scene before initializing the Pixi application so Spine can register its render pipe. If a renderer already exists, call `attachSpinePipe(app.renderer)` after loading a Spine scene and before rendering it.

## Web builds

Open **Project → Build Web Game…** and choose a scene. Use **Preview** to check the framing, then **Build Web ZIP**. Extract the archive and serve the directory containing `index.html` over HTTP or HTTPS. A subdirectory works. Opening via file:// does not support resource fetching. No backend is required. Keep a separate project ZIP for editing.

Build settings apply to one export. Fit preserves the full scene. Fill crops the edges. Canvas resolution changes the pixel buffer without changing scene coordinates. Trimming is optional and preserves visual assets for scripted scenes. Fonts and sound banks remain intact. Only approve scripts you trust.

Try [Browser Lab](example-projects/browser-lab/README.md) for script binding, [Infinite Runner](example-projects/infinite-runner/) for Spine and [Gameplay Lab](example-projects/gameplay-lab/) for physics. Run `npm run build:player` after player changes during development. Studio rebuilds it automatically before dev and production builds.

## Development

Read the [architecture guide](architecture.md), [code map](agents/code-map.md) and [contributor guide](AGENTS.md) before changing package boundaries.

| Workspace | Responsibility |
| --- | --- |
| [Core](packages/core/src/index.ts) | Scene data, validation and portable project files |
| [Runtime](packages/runtime/src/index.ts) | PixiJS rendering, animation and optional providers |
| [SDK](packages/sdk/src/index.ts) | Component definitions and script APIs |
| [Studio](apps/studio/src/App.svelte) | Editing sessions, file access and [Svelte controls](apps/studio/src/components/ui/index.ts) |

```sh
npm run build
npm run build:runtime
npm test
```

Browser tests use installed Chrome and the built files in `dist/`. Rebuild after source changes.
