# Orbit feature guide

See the [roadmap](roadmap.md) for release history and planned work. The examples below use the same project loader as your own files.

## Workspace

Use the top menus for project commands, editing, scene controls and settings. The left toolbar selects tools. Hierarchy controls parenting and draw order, while Layers controls render order. The center holds the scene and script tabs. Inspector shows properties for the selection or scene settings when nothing is selected. The bottom panel contains Project, Timeline and Console.

Create, rename and switch scenes with the scene controls. Each scene keeps its own assets, timeline and session undo history. Scripts belong to the project. Deleting a scene requires confirmation.

## Scene editing

| Shortcut | Action |
| --- | --- |
| V / W / E / R | Select and move, move along axes, rotate or scale |
| F | Frame the selection |
| Shift or Ctrl + click | Select multiple objects on the canvas or in Hierarchy |
| Ctrl+G / Ctrl+Shift+G | Group siblings or ungroup a container |
| Ctrl+C / Ctrl+V / Ctrl+D | Copy, paste or duplicate a subtree with its animation |
| Space | Play or pause |

Drop a row onto the middle of a container to reparent it. Drop between rows to reorder siblings. Hide or lock objects in Hierarchy. Assign a render layer in Inspector to draw a child above other objects while preserving its parent transform.

Drag an edge handle to scale one axis or a corner to scale both. Rotate just outside a corner. Move the pivot with its handle and use the anchor marker to check sprite alignment. Flip buttons negate Scale X or Scale Y. Use the magnet for grid snapping and hold Alt to move freely.

Try placing two instances of the same image. Rotate one, flip the other and reopen the saved project to check both transforms.

## Images, text and graphics

- Click a Project card to select it. Drag it to the canvas to create an instance. Use Remove or Delete on a focused card to remove an unused resource. Check its references in Inspector first.
- Use **Create atlas** with PNG or WebP images. For **Import atlas**, select the TexturePacker JSON and the image named by `meta.image` together. Open the atlas, filter by frame name and drag a frame onto the scene. Switch frames in Inspector. The atlas ZIP keeps the image and JSON separate.
- Choose a Graphics shape and drag to draw. Edit dimensions, fill, stroke and alignment in Inspector.
- Double-click text to edit it. Enter commits and Shift+Enter inserts a line break. Import TTF, OTF, WOFF or WOFF2 files for custom fonts. Import a bitmap font descriptor with its page image for Bitmap Text. Include fonts in the first project transfer.
- Adjust alpha, tint and blend mode in Appearance. Use the diamond beside an animatable field to key it.

## Timeline and GSAP

Select a time on the ruler and use the diamond or double-click a track to add a key. Drag a key or edit its time. Value sets the target and incoming ease controls the transition from the previous key. The interval between keys sets the duration.

Pause and select a Position X key to edit it by dragging the object. With Auto Key off, an X key alone does not create a Y key. Enable Auto Key to record changes to position, rotation and uniform scale at another time.

**Playback check.** Move a star from 0 to 0.8 seconds and fade it from 0.5 to 0.8 seconds. At 0.6 seconds both tracks should contribute. Stop should restore the original position and alpha.

### Animated sprites and Spine

Use an atlas sequence or select frames with Ctrl and Shift to create a clip. Preview it in Inspector and set FPS, speed, starting frame, direction and looping. An Animation key starts a sequence, a Frame key holds a frame and a Speed key adjusts its rate. Select a diamond to edit, duplicate or delete the key.

For Spine 4.2, import JSON or SKEL with the atlas and textures. Choose a skin and animation in Inspector. Preview the pose or key the animation, skin and speed on Timeline.

Each animation key can inherit Inspector settings, play once, loop, play forward and back once, or repeat that cycle. Leave clip speed blank to follow the Speed track. The next animation key starts at its own time. Continuous playback keeps loops running beyond the timeline duration.

### Audio sprites

Import an audio file with its optional JSON map. Browser decoding support determines which WAV, MP3, OGG, M4A, AAC, WebM and FLAC files work. This example uses seconds.

```json
{ "spritemap": { "Coin": { "start": 0.5, "end": 1 }, "Portal": { "start": 1.5, "end": 2 } } }
```

Open the waveform card and drag a cue onto the scene. Repeat for independent instances. The editor speaker shows the clip count and stays hidden during playback. Set start time, speed, volume, looping and mute, then save the clip. Drag it on Timeline to retime it. Editing and scrubbing are silent. The project stores audio and source maps under `audio/`.

## Scripts, components and prefabs

Create a TypeScript file in Project or open one in a central tab. Use `defineComponent` to declare behavior and Inspector fields. Attach one or more components with **Add Component**. The [SDK guide](packages/sdk/README.md) describes the available APIs. Opening a project, scrubbing and one-shot preview leave scripts idle. Run asks for trust before executing project code.

In [Component Lab](example-projects/component-lab/README.md), drag Launch from Hierarchy into Project to create a prefab. Drag the prefab back to instantiate its children, components and clips.

- **Apply** writes selected fields to the template. Other instances keep their overrides.
- **Revert** restores template fields while retaining root placement.
- **Unpack** detaches the entire instance.

Bind two buttons to the same script with different actions, such as jump and shoot. Save and reopen the ZIP to check that each instance retained its settings.

## Motion paths and Mesh Rope

Draw a relative path in [Motion Lab](example-projects/motion-lab/README.md). Edit Bézier handles or start from an arc, swirl or zigzag. Change the duration independently of the shape. Repeat `-1` or **Infinite** keeps the path running. Auto Rotate follows the tangent and Angle offsets that orientation. Export the path or animation as JSON.

Use **Add Mesh Rope** to create a textured ribbon. Select its texture, path source and mode in Inspector. Static, Follow Path, Trail and Reveal share path sampling. Animate progress and offset on Timeline. In [Particle Tail](example-projects/particle-tail/README.md), Trail follows a path in the same container and supports backward seeking.

## Runtime playback and effects

Export a scene with its files before distributing JSON-only updates. Use the [runtime example](README.md) to compare the star's position and alpha at 0.6 seconds outside Studio.

Open the floating Particle Editor from an emitter. Adjust texture, spread, velocity, lifetime, emission rate and burst. Use separate behaviors for color, size and opacity over time. See the particle sections below for presets and spawn controls.

## v0.8.11–v0.8.17 · Project dependencies

- v0.8.11 records inferred and explicitly enabled modules on project manifests.
- v0.8.12 registers optional runtime providers.
- v0.8.13 adds Package Manager beside File.
- v0.8.14 synchronizes managed npm dependencies on folder save.
- v0.8.15 loads Audio and Spine on demand.
- v0.8.16 exports a Vite developer ZIP with selected providers.
- v0.8.17 compares [Motion Lab](example-projects/motion-lab/README.md) and [Component Lab](example-projects/component-lab/README.md).

## v0.9.0 · Camera System

Choose Scene → Camera 2D → Add camera. Set a fixed center or follow a target pivot with offsets in world pixels. Zoom ranges from 0.1 to 10. Optional world bounds limit travel. Select the camera icon to preview its framing. Play applies it and Stop restores the editing view. Deleting a target restores fixed positioning. See [Camera Lab](example-projects/camera-lab/README.md).

## v0.9.1 · Camera components

Add camera creates a container with a Camera 2D component. Add Component → Camera 2D adds it to an existing object. Removing a component preserves its owner. Use Scene → Active camera or Make active on a camera. The selected camera and the active camera may differ. One camera renders at a time.

Select a camera by its hierarchy row or viewport icon. Drag its center to move it, or drag any corner to zoom about the center at a fixed aspect ratio. Choose Object transform for motion paths and position keys. Follow uses the target pivot and world-space offsets instead. Studio upgrades legacy scene cameras when opening projects. See [Camera Lab](example-projects/camera-lab/README.md).

## v0.10.0–3 · Tilemap drawing

1. Select **Add Tilemap** on the left toolbar. In [Space Example](example-projects/space-example/), choose Space Kit to preview its frames. In a blank project import a PNG, WebP or atlas first.
2. Name the map, set its columns, rows and cell width and height, then choose Create. Studio selects the map and opens Tile Palette. You can change these settings in Inspector. For a uniform PNG or WebP sheet, set Sheet columns and Sheet rows to the number of source tiles. Both dimensions must divide evenly. Changing a painted tileset or shrinking the map asks before discarding cells.
3. Pick a tile in Tile Palette. Use Brush for strokes, Eraser to clear, Rectangle for a filled box, or Fill for four-connected cells of the same type. One pointer gesture is one undo step.
4. Use Select and drag across cells. Choose a tile and click Paint, or clear the selection with Clear cells or Delete. Deselect releases the selection. Grid visibility is independent of cell snapping.
5. Close Tile Palette to manipulate the map as an object. Reopen Tile Palette to resume painting. Play hides the editing overlay. Save the project to retain textures and atlas metadata.

The first release accepts up to 65,536 map cells and 4,096 slices per regular image. These are data limits, not performance targets. Each occupied cell uses a PixiJS Sprite with a shared frame texture. Dense level profiling remains future work.

## v0.10.4 · Layers and parallax

Each tilemap is a separate layer. Add tile layer creates an empty sibling with matching dimensions, transform and tileset. Choose the paint target in Tile Palette. Hierarchy controls order, visibility and locks. Parallax X and Y control scrolling independently from 0 to 4. See [Tilemap Lab](example-projects/tilemap-lab/README.md).

## v0.10.5 · Collision metadata

Use Edit collisions on a tilemap to mark Solid, One-way, Hazard or Trigger cells. The editor-only overlay follows the tile grid and hides during playback. Visual edits leave collision markings intact. Physics simulation is planned separately. See [Collision Lab](example-projects/tilemap-lab_collision/README.md).

## v0.10.6–14 · Native components

Select an object and open **Components → Add Component**. Search for Parallax or Camera. Each type can appear once per object. Toggle Enabled, reset defaults, copy and paste into a matching component, or remove it. These actions support Undo. Camera settings and the active camera controls remain in Camera 2D.

Parallax affects an object and its children during camera playback. Set X and Y independently from 0 (screen fixed during pan) to 1 (world speed) or up to 4 (faster foreground). Offsets use world pixels. Package Manager lists built-in components and their scene users. Try [Native Lab](example-projects/native-lab/README.md) for a scripted example.

Older tilemap factors and item cameras convert when opening a project. Save a copy to retain the original format for older versions of Studio. The collision example remains available for testing level exports.

## v0.11.0 · Optional 2D physics

Use Components → Add Component on a scene root. Add Collider2D alone for a fixed obstacle. Add Rigidbody2D to simulate gravity and set an initial velocity in pixels per second. Positive Y points down. Switch Dynamic off to make a body fixed. A rigid body without a collider moves without contacts.

Collider2D uses a box centered on the pivot with local width and height, friction, restitution and an optional sensor flag. On a tilemap it reads the collision grid. Solid blocks movement, One-way permits upward passage, and Hazard and Trigger report contacts without blocking motion. Painted metadata alone does not activate physics.

Use Play continuously in Studio. Timeline preview leaves physics off. Stop restores the authored pose. In the standalone player, use play or seek and inspect getContacts() after each advance. Try [Physics Lab](example-projects/physics-lab/README.md).

The first version uses root objects, axis-aligned boxes, locked rotation and fixed terrain. Keep collider layers at world parallax and avoid animating physics positions. Put animated artwork under a root body. Gameplay input and script callbacks are planned for the Gameplay SDK.

## v0.12.0 · Gameplay SDK

The v0.17.x script context groups host transforms, scene queries, input, physics, cameras, simulation time, audio and events. Inspector text references accept text and bitmap text and follow internal prefab copies. Existing flat calls still work. [Night Relay](example-projects/infinite-runner/scripts/Runner.ts) demonstrates grouped commands.

[Gameplay Lab](example-projects/gameplay-lab/README.md) combines keyboard movement, grounded jumps, a tracking camera and contact callbacks. Select Hero to edit speed and jumpSpeed. Use Play continuously for scripts. The [SDK guide](packages/sdk/README.md) covers both script and standalone APIs.

## v0.13.0 · Particle Editor

Open **Particles** from the left toolbar. Create a standalone emitter or add Particle Emitter to a selected object from Components. Each object can carry one emitter. Combine multiple objects for layered effects. Select Rocket or Starburst in [Particle Lab](example-projects/particle-lab/README.md) to compare trails and bursts.

Choose a white square, an image or an atlas frame. Rate sets particles per second and Burst adds a group at the start of each cycle. Set Rate to zero for bursts alone. Positive Y points down, zero degrees points right, and positive angles turn clockwise. Speed is the nominal velocity with seeded variation. Size, alpha and color interpolate between editable lifetime points. Choose normal or additive blending.

Use the particle time slider to scrub the scene. Presets keep the current texture when chosen from the menu. Exported presets save the texture path and frame name. Import the same image or atlas before loading the preset into another scene. A preset contains the effect settings only. Use a prefab for the object and its animation.

## v0.13.1 · Behavior cards and floating tools

Particle Editor and Tile Palette share a movable, collapsible window. Open Particles from the toolbar or the Inspector. Open Tile Palette from a selected tilemap. The bottom tabs remain available. Drag the purple marker to move a standalone emitter or edit the local offset of an attached effect. Play hides the handles.

The behavior picker offers 16 variants across spawning, movement, rotation, color, opacity, size and blending. Combine categories freely. Only one variant per category is allowed. Switch variants in the card, disable a card to preserve its values or remove it. Lifetime curves support 2–32 points with fixed times at 0 and 1 and editable intermediate times. Random color picks from a palette per birth.

### v0.14 · Skybridge Creek

[Platform Game](example-projects/platform-game/README.md) combines Spine locomotion and shooting, bounded camera follow, Rapier collisions, linked patrols, checkpoints, HUD, audio, particles, victory and restart. Studio and the standalone host share the same game script.

## v0.16 · Build and distribution

File → Build Web Game… previews or exports one selected scene. Project ZIP retains editable source. Web ZIP packages only playback data and compiled bindings with the standalone player. Hosting and storage are user-managed.

## v0.16.11–15 · Studio workspace

- Use View → Frame All (Shift+F) to see long levels. Space-drag or middle-drag pans. Wheel zoom keeps the point under the cursor in place. Focus the selection with F or double-click its hierarchy name. Fit returns to the game frame.
- Drag empty space to select visible unlocked objects. Shift adds to the selection. Ctrl or Cmd toggles individual items. Playback returns to the game frame and Stop restores the editing view.
- Settings → Grid & Snapping configures cell dimensions, aspect lock, offset, subdivisions, major lines, colors, opacity and angle increments. Match selected tilemap uses axis-aligned tile dimensions. Alt bypasses movement snapping. View toggles grid, snapping and rulers independently.
- Use Project for package management, Web builds and developer exports. New and Close Project return to a blank workspace after confirmation when there are unsaved edits.

The hierarchy reveals a selected object through collapsed ancestors and scrolls only the list. Scenes with at least 100 items start with groups collapsed. The group control beside the scene name expands or collapses the tree.

## Studio workspace · v0.16.16–20

- View → Show Rulers. Drag a guide out of either ruler, double-click to set a world coordinate or delete it, or drag it back to the ruler. Guides belong to an open scene and expire when the project closes. Snap to Guides targets the moving pivot. Smart Guides align edges and centers. Hold Alt while dragging to bypass snapping.
- Settings → Select Parent Groups picks the outermost group. Alt-click reaches a child. Ignore Tile Layers passes through tilemaps. Marquee Fully Inside selects only enclosed bounds.
- The Inspector selection section edits alpha, tint and blend across unlocked roots. Distribute X/Y spaces three or more centers evenly between the two outer centers. The active object keeps its own controls below.
- Right-click the scene for selection commands. View filters camera, emitter and sound markers independently.
- Ctrl/Cmd K opens command search. Settings → Keyboard Shortcuts adds Alt + Shift + letter bindings alongside defaults. Window → Saved Layouts stores panel dimensions and the active footer tab locally. Reset Layout leaves named layouts intact.

## v0.18 Project browser

Toggle Project folders to navigate nested paths. Search within a folder or use the type filter. Right-click entries for available actions. Drag within the same resource root to move files or folders. The Inspector shows usage in the current scene. Empty folders are stored as editor metadata. Save the project to persist changes. Removing a resource from the project leaves its original source file on disk.

When opening a folder or ZIP with a file manifest, choose replacements for missing media. Keep the original extensions. Cancel to keep the current project, or save after relinking to write replacements at their expected paths. Missing scripts and scene files require restoring the originals.
