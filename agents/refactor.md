# Studio and package refactor plan

Status — approved design, implementation pending. The [code map](code-map.md) tracks the actual tree. Treat each numbered step as a local commit boundary. Preserve behavior and avoid mixing feature changes into moves.

| Step | Target | Completion criteria |
| --- | --- | --- |
| 1 | Workspace setup | Move app code into `apps/studio/src/`. Set up shared and workspace TypeScript configs, Studio Vite config and matching aliases for `$editor` and `$components`. Root commands and output locations still work |
| 2 | Core | Group project, scene, assets, animation and component data by domain. Extract shared math and utilities where justified. Preserve public exports and Node-only loading |
| 3 | Runtime | Separate player, renderer, component renderers, animation, asset loading and audio. Preserve `loadScene` and `loadProjectScene` |
| 4 | Studio session | Create per-instance Svelte context with `createEditor` and `useEditor`. Separate selection, history, clipboard, playback, timeline, viewport, asset selection and shortcuts. Retain snapshot undo |
| 5 | Studio services | Split renderer, hit testing, bounds, asset import and project I/O. Move module-level Pixi state and caches into owned instances with cleanup |
| 6 | Shared UI | Extract reusable controls and modal into `packages/editor-ui` with public entry `@orbit/editor-ui`. Keep editor session dependencies out |
| 7 | Inspector and hierarchy | Extract `components/inspector/` and `components/hierarchy/`. Separate common transform and appearance fields from type-specific properties, tree rows and layers |
| 8 | Viewport | Separate canvas, overlays and gizmos under `components/viewport/`. Keep pointer behavior in `tools/`. Verify coordinates, pivot, rotation and signed scale |
| 9 | Assets and scripts | Move browser, cards and asset detail views into `components/assets/`. Separate script UI in `components/scripts/` from workers and execution in `scripting/` |
| 10 | Timeline | Extract `components/timeline/` with ruler, tracks, clips and key controls. Preserve key selection, auto-key, easing and seeking |
| 11 | Shell and styles | Compose layout, menus, dialogs and playback controls in a small App. Separate shared styles from local CSS. Publish the resulting architecture and reconcile the code map |

Within Studio, target paths in steps 4–11 are relative to `apps/studio/src/` unless a workspace path is shown. Keep feature-specific UI in Studio. Only introduce folders and package exports with actual consumers.

Before each commit, update affected paths in the guides, build Studio and Runtime and run focused regressions. Run the full suite at the end. Mark completed steps here as they land. Once migration is complete, replace this plan with a link to the maintained architecture guide.
