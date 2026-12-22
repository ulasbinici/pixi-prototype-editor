# Orbit architecture

Orbit has one web application and four workspace libraries. The project folder is the exchange format between the editor and other tools. Start with the [code map](agents/code-map.md) to locate a particular feature.

## Dependency boundaries

```text
@orbit/studio
  ├── @orbit/sdk        → project component registry and schema readers
  ├── Studio UI  → Svelte controls
  ├── @orbit/runtime    → PixiJS, GSAP, Spine, sound
  │     └── @orbit/core
  └── @orbit/core       → portable data and rules
```

| Public entry | Owns | Keep outside |
| --- | --- | --- |
| [Core](packages/core/src/index.ts) | Scene and asset types, validation, timing, manifest and file conversion | Browser handles, Pixi nodes and UI state |
| [Core utilities](packages/core/src/utils/index.ts) | Shared identifier generation and numeric rounding | Domain-specific rules |
| [Runtime](packages/runtime/src/index.ts) | Loading, rendering, audio, player lifecycle | Studio selection, Monaco and project script execution |
| [Editor UI](apps/studio/src/components/ui/index.ts) | Accordion, modal and waveform controls with typed props | Scene mutation, Studio context and filesystem access |
| [SDK](packages/sdk/src/index.ts) | Project plugins, component registration, static schemas, authoring helpers | DOM controls, scene mutation and script execution |
| [Studio](apps/studio/src/App.svelte) | Session, editor tools, project workflows, rendering adapters and script previews | Sample content and game-specific frameworks |

Use package exports across workspaces. Inside Studio, `$components` resolves to `src/components` and `$editor` resolves to `src/editor`. Keep [Studio TypeScript paths](apps/studio/tsconfig.json) and [Vite aliases](apps/studio/vite.config.ts) aligned.

## Editor lifecycle

1. App calls `createEditor()` during initialization. It provides one [session](apps/studio/src/editor/EditorSession.svelte.ts) to descendants through [Svelte context](apps/studio/src/editor/EditorContext.svelte.ts).
2. The session creates [services](apps/studio/src/services/createServices.ts) for its Pixi application, asset maps, atlas operations, renderer and project I/O. The viewport supplies the canvas host. The initial project has a single empty scene.
3. Panels call `useEditor()` during initialization. Read reactive properties on the session inside a template or derived expression. Destructuring a changing value at initialization captures only its initial value. Stable methods and service objects can be destructured.
4. The session coordinates playback and teardown. Stop the mixer, cancel animation frames, close the script runner and dispose owned resources on unmount. An async renderer initialization that finishes after unmount must release its resources.

### Remaining coupling

[EditorSession](apps/studio/src/editor/EditorSession.svelte.ts) still coordinates imports, script preparation, gestures and timeline mutations in one large closure. Its return object exposes many reactive accessors. When extending a domain, move its related operations behind a small typed interface and test them separately. Keep the session as the owner of cross-panel state.

## Workspace preferences

[WorkspaceLayout](apps/studio/src/components/layout/WorkspaceLayout.svelte) keeps panel sizes in browser storage and constrains them to the available space. Script tabs and Monaco view states are local to the session. Switching to code hides the mounted viewport. Run reveals the scene and keeps the Console available. Scene history and project exports exclude layout preferences.

The edit canvas covers the visible viewport. `sceneFrame` places the Pixi stage at the DOM game's origin using the same zoom as the overlays. Pointer hits use scene coordinates. Keep the runtime camera independent of editor pan and zoom. Playback uses the project resolution. The editor grid lives in the optional manifest field `editor.grid` when customized. Runtime scene JSON and Web ZIP omit this field.

## Component discovery and execution

Studio scans project TypeScript sources with Monaco's worker. The [schema reader](packages/sdk/src/inspect.js) evaluates only supported literal metadata. A registry maps each script filename and component name to a schema. The recursive Inspector writes overrides into Core bindings and delegates edits to session history. The registry for an open project includes unattached components.

On Run, Studio compiles enabled bindings, resolves defaults and sends resources and code to the isolated worker. Each attachment gets private state. The bridge returns validated commands for poses, audio, Spine and logs. Test actions use the same trust check as Run. See the [SDK guide](packages/sdk/README.md) and [Component Lab](example-projects/component-lab/README.md).

## Following a change

**Edit a property.** A control in [Inspector](apps/studio/src/components/inspector/Inspector.svelte) invokes a session operation. For a scene edit, `update` clones the current scene and `commitScene` validates it before recording history. Keep one snapshot per gesture. Each scene retains its own undo and redo lists. For animated values follow [keyframe operations](apps/studio/src/editor/keyframes.ts) so a change at the playhead affects the correct key.

**Preview a scene.** The editor renderer uses the Runtime player. Core handles deterministic timing. Timeline rows and key controls are Studio views of that data. Editor overlays live in the viewport. Run mode can start project scripts after the trust check. Opening or scrubbing a project must never imply permission to execute its scripts.

**Save and consume a project.** The [Studio adapter](apps/studio/src/services/project/ProjectIO.ts) gathers resource bytes and passes them to [Core](packages/core/src/project/project.ts). The manifest references scene files and project-relative resources. Keep sheet metadata paired with its image. The standalone player accepts a scene URL through `loadScene(url)` or a manifest URL through `loadProjectScene(url, index?)`. Omit the index to use the active scene. Call `destroy()` when finished.

## Adding a feature

Follow the [feature workflow](agents/features.md) and [coding standards](agents/standards.md). Put a new inspector field beside its object type. Extract reusable calculations into the owning domain and keep the session responsible for coordination. Use component styles for local selectors and [shared styles](apps/studio/src/styles/index.css) for cross-panel rules. Keep examples under [example-projects](example-projects/).

Run the [verification commands](AGENTS.md) from the root. Browser tests read the last production build. Update these boundaries and the code map when a responsibility moves.

## Project packages

Core synchronizes the catalog into project package.json on save. Only unchanged entries tracked under orbit.managedDependencies may be upgraded or removed. Studio never installs packages or executes npm scripts. The manifest records manual choices separately from requirements inferred from all scenes.
