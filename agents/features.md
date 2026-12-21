# Adding a feature

Use the [code map](code-map.md) to find current owners. Apply only the steps that affect the requested behavior.

1. **Define the observable result.** Describe what the user does, what changes, what survives reload and what appears in standalone playback. Identify one failure case.
2. **Trace a sibling feature.** Find its UI event, mutation, validation, persistence and test. Reuse the existing path where behavior matches.
3. **Define data ownership.** Keep editor preferences local. For persisted fields, update Core types, creation defaults, validation and serialization as needed. Test an older file with the field absent.
4. **Implement behavior.** Share deterministic calculations through Core. Wire runtime rendering and cleanup for player-visible effects. Ensure seeking backward reproduces the same pose as seeking forward.
5. **Connect Studio.** Add controls to the owning panel. Route changes through history. Check locked objects, selection changes, undo, redo and playback stop. Preserve asset click-to-select and drag-to-create behavior.
6. **Verify and document.** Add a regression test, run the appropriate checks below and update affected guides. Keep example content in its own project. Record the milestone locally.

## Worked example — adding an animatable numeric property

Suppose a new sprite effect has a strength from zero to one. This is an illustration, not an existing field.

- Define the neutral default and valid range in Core. Decide whether an out-of-range file should be rejected or normalized. Test that decision.
- Follow an existing numeric channel such as alpha through `model.ts`, Studio's `editor/keyframes.ts` and the player. Check whether generic track handling already covers the new channel.
- Expose the field only on supported objects. Edit the base value without keys, then create start and end keys. Edit the selected end key and verify the starting pose stays unchanged.
- Sample the start, midpoint and end with linear easing. Scrub backward, undo the last change, redo it, save and reopen. Compare Studio and standalone playback at the same timestamps.

## Checks by scope

| Scope | Check |
| --- | --- |
| Pure model, manifest or validation | `npm test -- tests/core.spec.js` runs Node-side assertions |
| Component SDK | Build Studio, then run `npm test -- tests/sdk.spec.js` plus the legacy TypeScript playground test |
| Editor state and math | `npm test -- tests/studio-state.spec.js` covers extracted editing rules |
| Studio or project workflow | Run `npm run build` first, then `npm test -- tests/editor.spec.js -g "edit, preview"` or a matching test title |
| Player or public exports | Run both builds, then `npm test -- -g "standalone player"`. Check the consumer in `tests/runtime-entry.ts` |
| Cross-package change or completed refactor | Run both builds and the full `npm test` suite |

When extracting UI, also inspect sizing, keyboard navigation and drag targets. A passing type check cannot detect a broken global CSS selector.

## Project components

Start with the [SDK guide](../packages/sdk/README.md). Use literal property builders for project-specific behavior. For a new reusable property kind update the SDK declarations and schema reader, Inspector control, runtime hydration and persistence tests. Keep script execution inside the trusted Run flow.
