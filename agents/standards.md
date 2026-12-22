# Coding standards

## Ownership

Use the narrowest owner that covers real callers. Import across workspace boundaries through public exports such as `@orbit/core` and `@orbit/runtime`. Keep internal modules free to move. Avoid importing a package's own barrel from its implementation.

| If the code needs… | Put it with… |
| --- | --- |
| Portable data, validation or deterministic time sampling | Core's relevant domain |
| Pixi objects, Spine rigs or live playback shared with the player | Runtime |
| Selection, gestures, history or an editor-only overlay | Studio's editor logic |
| A browser picker, download, asset cache or resource lifecycle | The owning service or browser adapter |
| A reusable visual control | Its first consumer, then shared UI when a second use is clear |
| A particular game's assets or behavior | That example project or a dedicated integration |

## TypeScript and Svelte

- Use strict TypeScript, explicit types at public boundaries and type-only imports for erased symbols. Narrow external data before using it. Keep generated project data serializable.
- Match local formatting. Use two spaces, double quotes and semicolons in TypeScript. Format touched files only. Use the Prettier Svelte plugin for Svelte files.
- Use PascalCase for components, classes and types, camelCase for functions and variables. Keep established filenames during unrelated edits. Use `.svelte.ts` for extracted modules that use runes.
- Give a component one identifiable UI responsibility. Use typed `$props()` and callback props for local interactions, `$state` for owned mutable state and `$derived` for computed values. Reserve effects for synchronization with external systems.
- Keep state per editor instance. Access shared editor operations through the nearest session context. Keep reusable controls independent of the session. Clean up listeners, workers, textures and playback handles at their owner's lifecycle boundary.
- Use semantic controls, accessible names for icon buttons, keyboard focus and the shared modal. Preserve existing shortcuts while typing in text fields. Keep component styles local where possible and shared theme values centralized.
- Document exported contracts with TSDoc when units, coordinate spaces, ownership or disposal are significant. Explain decisions that a future reader cannot infer from the code.

## Helpers and changes to state

Keep a function beside its caller until reuse is clear. Put domain-specific helpers beside the domain, such as atlas frame lookup in assets. Use a small utility module for genuinely general pure functions. Check existing implementations before extracting one. Compare rounding precision, units and edge cases before merging similar functions.

Keep selection, hover, playhead and cached renderer objects outside saved scene data. In Studio today, use `update` for ordinary scene mutations. It clones a draft and routes it through `commitScene`, which validates the result and manages history. Follow the existing gesture pattern for continuous edits so a single drag takes one undo. Use the key-aware edit path for animated properties.

Preserve stable IDs and relative project paths. Keep atlas metadata in the separate JSON paired with its image. Supply defaults for older files when adding optional fields. Reject unsafe paths before reading or writing resources.

## Inspector rows

Use `.propertyRows` for stacked settings. Put label text before its control, including checkboxes. Align fields and key buttons with the responsive `--property-label` column. Let long labels wrap when the available space runs out. Keep action buttons in separate rows. Use `.props` for transform and animation values with the same alignment.

Use Studio UI PropertyRow for keyable values and ActionRow inside inline-size containers for groups of four actions. Use native typed inputs inside these rows.
