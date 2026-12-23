# Current code map

This page describes checked-in files. See [architecture](../architecture.md) for package boundaries and the [refactor record](refactor.md) for migration history. Search by symbol instead of line number.

## Studio

Paths below are relative to [apps/studio](../apps/studio/src/). The [Studio Vite config](../apps/studio/vite.config.ts) selects this app. `../index.html` loads `main.ts`, which mounts `App.svelte`.

| Area | Entry point | Responsibility |
| --- | --- | --- |
| Application menus | `editor/Commands.ts`, `components/layout/FileMenu.svelte` | Command definitions, enabled state, menu focus and navigation |
| World editing | `editor/ViewportState.ts`, `editor/Marquee.svelte.ts`, `components/viewport/DesignSurface.svelte` | Viewport framing, area selection, rulers and grid. `editor/Guides.svelte.ts` owns per-scene session guides |
| Grid settings | `editor/WorkspacePreferences.svelte.ts`, `components/dialogs/GridSettings.svelte`, `services/project/ProjectIO.ts` | Local preferences and optional project grid metadata |
| Shell and session | `App.svelte`, `components/layout/`, `components/dialogs/DialogHost.svelte`, `editor/EditorContext.svelte.ts`, `editor/EditorSession.svelte.ts`, `editor/History.ts` | `components/layout/WorkspaceTools.svelte` owns palette search, extra shortcuts and named panel layouts. File actions, scene switching, selection, keyboard shortcuts, playback, undo and redo |
| Hierarchy and viewport | `components/hierarchy/Hierarchy.svelte`, `components/viewport/Viewport.svelte`, `tools/TransformTools.ts`, `editor/scene.ts` | Tree and layer UI, pointer gestures and gizmos. HierarchyItem renders a row and RenderLayers owns layer assignment. Scene functions handle local/world transforms, reparenting, grouping, paste and draw order |
| Inspector | `components/inspector/Inspector.svelte` and sibling property panels | AssetInspector.svelte reports scene usage and project identities. Scene fields, shared appearance and distribution in `MultiEdit.svelte`, type-specific object fields, transform controls and script bindings |
| Timeline | `components/timeline/Timeline.svelte`, `editor/TimelineState.ts`, `editor/keyframes.ts` | Rows, ruler, key selection and dragging. Track operations include `readTrack`, `writeTrack`, `poseAt` and `setPoseKey` |
| Animated sprite inspector | `components/inspector/AnimationPanel.svelte` | Sequence selection, frame ordering, preview and key callbacks. The main timeline lives in components/timeline |
| Asset browser | `components/assets/AssetBrowser.svelte`, `AssetToolbar.svelte` and sibling cards, `services/assets/atlas.ts` | ProjectBrowser.svelte combines the active scene library with project scripts and scenes. Studio editor/ProjectFiles.ts handles file operations. Core project/browser.ts indexes folders and logical file entries. Selection, drag sources and drop handling. Atlas import, packing, export and thumbnails live in the atlas module |
| Pixi and resources | `services/renderer/EditorRenderer.ts` | Rendering, hit testing and bounds |
| Session services | `services/createServices.ts`, `services/assets/AssetStore.ts`, `services/project/ProjectIO.ts` | Pixi lifecycle, asset registration, project import and download adapters |
| Local folders | `services/project/folder.ts` | Browser directory handles, folder reads and writes |
| Sound | `components/inspector/SoundFields.svelte`, `components/dialogs/SoundClipModal.svelte`, `Waveform` from `Studio UI` | Inspector controls, clip editing dialog and waveform visualization |
| Shared presentation | `Modal` from [editor-ui](../apps/studio/src/components/ui/index.ts), `styles/index.css` | Dialog shell and global styling. Check global selectors when changing markup |
| Script authoring | `components/assets/ProjectBrowser.svelte`, `scripting/ide.ts`, `scripting/types.worker.js` | Source editor, Monaco integration and TypeScript worker |
| Script contracts | `scripting/model.ts`, `scripting/orbit.d.ts` | Field metadata, source template and author-facing API declarations |
| Script playback | `scripting/play.ts`, `scripting/sandbox.ts`, `scripting/runner.js` | Preparation, execution bridge and worker-side behavior |

### Workspace layout

- `components/layout/WorkspaceLayout.svelte` owns the grid and stores panel sizes under `orbit.studio.layout.v1` in browser storage. `PanelDivider.svelte` handles pointer capture, arrow keys and reset. Keep size preferences out of exported data.
- `components/viewport/ViewportToolbar.svelte` switches between Scene and open script tabs. The viewport keeps Pixi mounted during code edits. `components/scripts/ScriptEditor.svelte` owns Monaco and diagnostics. ProjectBrowser owns file navigation and script actions. BottomPanel owns Console.
- Inspector sections use the shared `Accordion` control. `styles/panels.css` controls wrapping for asset cards and nested browsers.
- Run `npm test -- tests/workspace.spec.js` after building to verify the grid, saved dimensions, accordion behavior, asset rows and editor tabs.

### Editing operations

The session coordinates reactive state and commands. Start with these files under `editor/` for individual rules.

- `Shortcuts.ts` routes keyboard input. `Clipboard.ts` keeps copied objects local to the session.
- `Selection.ts` handles selection modifiers. `AssetSelection.ts` applies range selection to visible frames. `AssetRemoval.ts` checks scene and template dependencies and unlinks instances when removing a prefab.
- `History.ts` manages snapshot transitions. `Playback.ts` advances the clock in seconds.
- `ViewportState.ts` calculates fit and focus. `TimelineState.ts` prepares playback tracks and cue blocks.

### Component SDK

- `components/inspector/ComponentList.svelte` attaches registered definitions and exposes actions. `ComponentField.svelte` recursively renders groups, arrays and references.
- [SDK](../packages/sdk/src/index.ts) owns registry lookup, authoring helpers and metadata extraction. [API declarations](../packages/sdk/src/api.d.ts) augment the legacy Orbit declarations in Monaco.
- [Core config](../packages/core/src/components/config.ts) validates saved values and remaps typed references during copy and load.
- [Component Lab](../example-projects/component-lab/README.md) is the SDK fixture. Keep its scripts and media inside its folder.

## Packages

| Owner | Files under its src directory | Responsibility |
| --- | --- | --- |
| [Core](../packages/core/src/index.ts) | `scene/model.ts`, `scene/factory.ts`, `utils/index.ts` | Shared types, animation channels, identifiers and initial data |
| Core | `scene/prefabs.ts` | Scene-local templates, per-instance ID mapping and field overrides. Studio hydrates template resources alongside live items in `ProjectIO.ts`. |
| Core | `scene/validate.ts`, `scene/graph.ts`, `assets/atlas.ts`, `assets/audio.ts` | Scene checks, geometry, tree, sheet parsing, audio regions and clip validation |
| Core | `animation/timing.ts`, `animation/playback.ts` | Pose sampling, Spine time, sequence frames, duration and playback modes |
| Core | `project/project.ts`, `project/resources.ts` | Manifest, path validation, serialization, project file assembly and reading |
| [Runtime](../packages/runtime/src/index.ts) | `player/project.ts`, `player/loadScene.ts`, `player/player.ts`, `animation/timeline.ts` | `loadProjectScene` selects a project scene. `loadScene` builds the Pixi player and drives playback |
| Runtime | `components/spine.ts`, `audio/audio.ts` | Rig loading and display, audio decoding and playback |

Runtime mounts, resets and disposes parallax wrappers in `components/native.ts` around the camera pass. Runtime also owns `assets/fonts.ts`, `assets/texture.ts`, `components/text.ts` and `renderer/pose.ts` for resource creation and display updates.

## Useful traces

- **A drag changes the wrong key.** Start in the session's pointer handlers. Trace the selected time and object through `editor/keyframes.ts`, then compare the saved track with Core's sampling at that time.
- **An edit disappears after reload.** Compare the draft passed to `commitScene` with `serializeScene`, `buildProjectFiles` and `readProjectFiles`. Check the Studio folder adapter if only directory saves fail.
- **Preview differs from the standalone player.** Compare Studio's `services/renderer/EditorRenderer.ts` with Runtime's `player/player.ts` using the same scene and timestamp. Inspect shared timing before adding a renderer-specific fix.
- **An example needs changes.** Start at the [Space example manifest](../example-projects/space-example/demo.project.orbit). Follow its relative references. Keep examples independent of Studio imports.

## Motion paths

Core owns relative knots, timing and SVG conversion in `packages/core/src/animation/path.ts`. Coordinates are offsets from the animated position in parent space.

Studio renders the pen overlay in `components/viewport/PathOverlay.svelte`.

Runtime `animation/path.ts` samples GSAP paths for the player and Studio. Inspector timing controls live in `PathProperties.svelte`.

## Asset ownership

Core builds the scene manifest in `assets/manifest.ts`. Runtime `assets/AssetManager.ts` owns texture, rig, audio and font lifetimes. Studio `services/assets/AssetStore.ts` adds local import and thumbnail data. `components/assets/AssetManifest.svelte` lists aliases, paths and dependencies. Keep resource IDs stable when editing aliases and retain assets referenced by undo and redo snapshots.

Path presets live in Studio `tools/PathPresets.ts`. `PathToolbar.svelte` chooses a shape and `PathShape.svelte` updates its parameters. Keep the generated knots authoritative for playback. Manual edits discard the optional preset metadata.

Shared motion sampling and time mapping live in Runtime `animation/path.ts`. Distances use parent-space pixels.

Core `mesh/rope.ts` defines rope configuration. Runtime `components/rope.ts` owns the MeshRope geometry. Path links use scene object IDs and remap during prefab placement.

Studio creates ropes from ToolBar and edits them in `components/inspector/RopeProperties.svelte`. Use the existing path toolbar for an unlinked rope.

Rope start, end and progress are normalized timeline fields. Keyed progress overrides automatic path timing. Sampling is stateless to support backward seeks.

## Project dependencies

Core `project/modules.ts` owns supported module IDs and usage inference. Project manifests store manually enabled modules separately from the resolved set across all scenes. Older projects infer requirements from assets.

Runtime `plugins.ts` caches concurrent loads and allows retries. Only `providers.ts` selects package imports. Never resolve code from user-supplied module IDs or URLs.

Studio `components/layout/PackageManager.svelte` shows the project catalog, filters and required resources. EditorSession owns manual choices across scene switches.

- `apps/studio/src/services/project/DeveloperExport.ts` generates the standalone Vite workspace and selects providers for the project.

## Camera 2D

Core owns camera validation and framing in `packages/core/src/scene/camera.ts`. Runtime applies it in `player/player.ts`. Studio edits the scene via `CameraProperties.svelte`, previews the frame via `CameraFrame.svelte` and applies camera transforms after script offsets in `EditorRenderer.ts`.

Camera components live on scene items. Studio migrates legacy scene cameras on open. Core resolves the active camera and remaps prefab references. Studio script commands travel through `scripting/runner.js` and `scripting/play.ts` and are applied after object poses. Runtime exposes per-player camera selection and zoom overrides.

## Tilemaps

Core owns tilemap data, validation and source slicing in `packages/core/src/scene/tilemap.ts`. Runtime builds a container of painted cells in `packages/runtime/src/components/tilemap.ts`. The player disposes the shared frame textures.

The left toolbar opens `components/dialogs/TilemapModal.svelte` via DialogHost. Creation and Inspector share `validTileDimensions` in Core. Studio tilemap settings and the palette live under `apps/studio/src/components/tiles/`. EditorSession keeps the selected frame local to Studio.

`tools/tileStroke.ts` computes cell coverage. `components/tiles/TileOverlay.svelte` previews a pointer stroke and commits it once on release.

EditorSession creates sibling tile layers. The player offsets their visual content after resolving the camera, leaving the authored transform intact.

Tilemap collisions are optional row-major metadata validated in Core. TilePalette and TileOverlay use `components/tiles/collision.ts` for marker colors. EditorSession routes edits to either the visual cells or the collision array.

Core owns built-in definitions, defaults and validation in `components/native.ts`. Item.nativeComponents contains declarative behaviors. Item.components remains the project script binding list.

Studio Inspector uses `ComponentList.svelte` for discovery and `NativeList.svelte` for native component actions.

Package Manager reads the built-in catalog in `components/layout/PackageManager.svelte`. Studio script access goes through `scripting/runner.js` and `scripting/play.ts`. Keep the SDK and Monaco declarations synchronized.

### Physics

Core defines physics components in `components/native.ts` and detects package usage in `project/modules.ts`. Runtime initializes Rapier through `plugins.ts`. Its `components/physics.ts` owns world creation, tile collider runs, stepping, contact events and cleanup. The player applies simulated positions before camera tracking. Studio starts physics in continuous playback through EditorSession and EditorRenderer. Verify both bundle inclusion and exclusion in `tests/packages.spec.js` and playback in `tests/editor.spec.js`.

### Gameplay

EditorEvents and Shortcuts forward keyboard changes. The worker builds grouped SDK accessors in `attachContext` for each defineComponent attachment. Keep grouped and flat calls on the same command path. The sandbox worker tracks held keys in `scripting/runner.js`. Studio validates commands in `scripting/play.ts` and exchanges snapshots and contacts through EditorRenderer after simulation. Runtime owns movement and support detection in `components/physics.ts`. Keep game rules in project scripts. See Gameplay Lab, tests/sdk.spec.js and tests/editor.spec.js.

### Particles

Core `components/particles.ts` owns limits, presets, validation and birth times. Runtime `components/particles.ts` owns the particle pool, motion sampling and interpolation. Studio `components/particles/ParticleEditor.svelte` owns the floating panel controls and preset files. Scene textures use asset IDs. Update `services/project/ProjectIO.ts` and `editor/AssetRemoval.ts` together when changing texture references. External presets use project-relative paths. Tests live in tests/core.spec.js and tests/editor.spec.js.

Core `components/behaviors.ts` describes behavior fields, groups, defaults and validation. Add runtime evaluation in `components/particleBehaviors.ts` and check fixed-time results and serialization. Studio `components/particles/BehaviorList.svelte` builds property cards from the registry. `components/viewport/EmitterMarker.svelte` handles spawn point edits. `components/layout/ToolWindow.svelte` hosts the particle and tile tools independently of the selected bottom tab.

Studio and the Platform Game build share script metadata assembly in `apps/studio/src/scripting/bindings.ts`, isolated execution in `scripting/play.ts` and pose application in `services/renderer/EditorRenderer.ts`. The example-specific standalone host and bundler live in `example-projects/platform-game/standalone/`. Only the reviewed example is compiled there. The runtime scene loader never executes project code.

Studio local play starts in `components/layout/PlaybackControls.svelte`. The editor session sends the active scene snapshot to the same-origin [Player](../apps/player/main.js) over a source-checked message channel. Both Web ZIP and preview use its script trust prompt. [BuildSettings](../apps/studio/src/components/dialogs/BuildSettings.svelte) selects the scene and presentation. [Project Builder](../packages/project-builder/src/index.ts) checks visual references and assembles the game from the generated player inventory. Run npm run build:player after changing Player code during development.

Hierarchy selection reveal is owned by `components/hierarchy/Hierarchy.svelte`. The session increments `revealRevision` for repeated canvas picks. Keep scrolling local to the list and preserve keyboard focus.

Studio resolves missing manifest media through `ProjectRepair.svelte.ts` in services/project before decoding a project. DialogHost collects replacements.
