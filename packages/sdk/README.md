# Orbit Component SDK

Studio discovers project-local TypeScript files under `scripts/`. Include the file in the project's manifest when adding it outside Studio. Scripts import the virtual module `"orbit"`. The workspace library `@orbit/sdk` supplies the registry, schema reader and authoring helpers used by Studio.

## Gameplay context (v0.17.x)

Each defineComponent attachment receives its own context. Grouped and flat calls share the same state and command queue. Existing scripts need no conversion. Class-based Component scripts keep their original API.

| Group | Members | Scope |
| --- | --- | --- |
| ctx.self | id, name, x, y, rotation, alpha, getComponent, setParallax | Host identity, local offsets and opacity multiplier |
| ctx.scene | find, findText, findAllByName, display, setText, instances | Commands by object ID and prefab root lookup |
| ctx.input | isKeyDown | Held keys |
| ctx.physics | body, moveX, jump, teleport | Latest body snapshot and movement requests |
| ctx.camera | setActive, setZoom | Camera owner ID defaults to the host |
| ctx.events | emit, send | Broadcast or target one object |
| ctx.time | elapsed, delta, frame | Seconds and worker updates since Run |
| ctx.audio | play | Inspector clip or sound ID and region |

Keep Inspector bindings under ctx.props and transient values under ctx.state. The scene group does not expose Pixi objects. Calls cross the same validated worker bridge in Studio and Player. For example, ctx.scene.setText replaces ctx.setText and ctx.camera.setActive replaces ctx.activateCamera.

## Time, audio and signals

The clock starts at zero on Run. Before input and update callbacks for each script step, delta receives the same seconds as onUpdate, elapsed accumulates those seconds and frame increments once. The host may combine render frames into one worker update. Event-only messages leave the clock unchanged. Camera Lab uses elapsed for camera cuts.

Use `ctx.audio.play(ctx.props.jumpSound)` or `ctx.audio.play("soundId/regionName")`. A true result means the known cue was queued. Actual playback remains subject to the host audio player. Unknown or unassigned cues return false.

Use `ctx.events.emit("start")` to broadcast. Use `ctx.events.send(ctx.props.target, "start")` to queue a signal for one scene object by reference or ID. Invalid targets and empty signals return false. A queued signal does not guarantee a listener. See Component Lab for both reference types.

## Scene queries

Use `ctx.scene.find(id)` for a stable ID and `ctx.scene.findText(id)` for Text or Bitmap Text. Both return undefined on a missing or incompatible target. Use `ctx.scene.findAllByName(name)` for exact, case-sensitive names. Duplicate names return all matches in scene order. Coordinates are authored local values at startup. Call display each update for temporary offsets.

```ts
const label = ctx.scene.findText("ScoreText");
if (label) label.text = "00042";
ctx.scene.find("Prompt")?.display(0, 0, 0.5);
```

## A single component

```ts
import { defineComponent, number, event } from "orbit";

export default defineComponent({
  name: "Spinner",
  category: "Motion",
  properties: {
    speed: number(90, { min: -360, max: 360, step: 5 }),
    clicked: event("spinner.clicked"),
  },
  onUpdate(ctx, dt) {
    ctx.self.rotation += ctx.props.speed * dt;
  },
  onClick(ctx) {
    ctx.props.clicked();
  },
  actions: {
    "Reset angle"(ctx) {
      ctx.self.rotation = 0;
    },
  },
});
```

Use **Scripts** to create a file, then **Inspector → Add Component** to attach it. The category controls its menu group. Each attachment has independent overrides and `ctx.state`. The default template uses this API. Existing `Component` subclasses and `@property` fields still work.

## Plugins and discovery

Export `definePlugin({ name: "Controls", components: [defineComponent({...}), defineComponent({...})] })` to register multiple definitions from one file. See [FlightKit.ts](../../example-projects/component-lab/scripts/FlightKit.ts) for a working plugin. Component names must be unique identifiers within their file. The binding stores the script filename and component name. Update saved bindings when renaming either.

The TypeScript worker reads literal metadata from the syntax tree. Use inline declarations, literal property names, literal defaults and direct builder calls. Keep expressions and function calls inside handlers. The loader supports the built-in Orbit module only. It does not fetch external packages or execute plugins in Studio's UI thread.

## Inspector builders

| Builder | Runtime value |
| --- | --- |
| `number(1, { min: 0, max: 10, step: 0.1 })` | Number with bounded input |
| `string("Play")`, `boolean(true)` | Text or checkbox value |
| `group({ speed: number(2) })` | Nested object with typed fields |
| `array(group({ x: number(), y: number() }))` | Editable list, initially empty |
| `textObject()` | Drag a Text or Bitmap Text object into the Inspector. Guard missing references before assigning `ctx.props.scoreText.text`. Uses SceneObject IDs for prefab remapping. |
| `sceneObject()` | Optional target with `id`, `name` and `emit(signal)` |
| `asset()` | Optional visual asset metadata with `id`, `name` and `path` |
| `audio()` | Optional clip with `play()` |
| `spine()` | Optional target with `play(name, { speed, loop })` |
| `event("ready")` | Function that broadcasts the configured signal |

The scene stores JSON overrides. Typed references use `{ "$ref": "SceneObject", "id": "Scout" }`. Studio updates IDs during resource hydration and subtree duplication. Avoid using ordinary strings as object references.

## Execution

Run initializes enabled bindings in an isolated worker after the project trust check. Inspector action buttons start or resume Run and invoke only the selected binding's action. All enabled components in the scene still receive normal lifecycle callbacks.

1. Initialization calls `onAwake`, `onEnable`, then `onStart`.
2. `onUpdate(ctx, dt)` receives seconds. Use `ctx.state` for per-instance transient values. Position and rotation are local offsets in pixels and degrees. Alpha multiplies the authored opacity.
3. Pointer and keyboard handlers receive input in Run. Use `ctx.events.emit(name)` for a broadcast or `ctx.props.target?.emit(name)` for a specific object. SDK listeners receive `onEvent(ctx, name)`. Signal delivery is queued and limited to 256 messages per worker step to stop cycles.
4. Pause retains instances. Stop requests `onDisable` and `onDestroy`, releases the sandbox and restores the editor pose. Cleanup is synchronous and time-limited.

See the [typed API](src/api.d.ts) and [example walkthrough](../../example-projects/component-lab/README.md). The standalone scene player does not execute project scripts.

## Camera control

Call `ctx.camera.setActive()` to switch to the camera on this object or pass a camera owner's ID. Use `ctx.camera.setZoom(zoom, id?)` for values from 0.1 to 10. Without an ID both calls target the script host. A component on a different object can pass a scene reference's ID. Use `ctx.self.x` and `ctx.self.y` to offset a camera's local timeline or path pose in Object transform mode. Follow mode uses its target instead. Commands affect the running preview only.

See [Camera Cuts](../../example-projects/camera-lab/scripts/CameraCuts.ts).


### Native components

In Studio Play, `ctx.self.getComponent("orbit.parallax")` and `ctx.self.getComponent("orbit.camera")` return snapshots of enabled components on the same object, or undefined. Use `ctx.self.setParallax({ factorX: 0.3 })` (factors 0–4, offsets in pixels) or `ctx.camera.setZoom(2)` to override playback. Stop discards overrides.

## Gameplay SDK · v0.12.0

Use continuous playback with a trusted script. See [Walker.ts](../../example-projects/gameplay-lab/scripts/Walker.ts) for an editable example.

- `ctx.input.isKeyDown("ArrowLeft")` reads held keys using case-insensitive KeyboardEvent.key values. Use a single space for Space. The held set clears on pause and window blur. For single presses use onKeyDown.
- `ctx.physics.body` is the latest dynamic body snapshot. It is undefined until simulation starts or when no dynamic body exists. Positions are world pixels, velocities are pixels per second and positive Y points down.
- `ctx.physics.moveX(speed)` sets horizontal velocity. Send zero on release. `ctx.physics.jump(speed)` requests an upward jump. The physics step checks for ground support and rejects air jumps. Use a positive jump speed. Both commands require an enabled dynamic Rigidbody2D and accept speeds up to 10,000 px/s in magnitude.
- `onCollisionEnter(ctx, hit)` and `onCollisionExit(ctx, hit)` receive the other object's ID, its collision kind and whether either side is a sensor. Each collider pair can produce its own events, including separate runs in the same tilemap. The worker processes events before onUpdate.
- Commands travel asynchronously. The latest command per kind and body is applied after simulation for the next step. Use body.grounded for feedback. Do not assume a command changed the current snapshot.

Standalone hosts can call `view.getBody(id)`, `view.moveX(id, speed)`, `view.jump(id, speed)` and `view.getContacts()` after simulation begins. Movement calls return whether the request was accepted. Bind input in the host. Stop and backward seeks rebuild simulation without replaying historical user input.

Use `ctx.scene.setText(id, value)` to update a Text or Bitmap Text object during play. The string (up to 4096 UTF-16 code units) persists until replaced or stopped. The saved scene stays unchanged.

Use ctx.scene.display(id, dx, dy, alpha, flipX) each update to pose a scene object relative to its authored position, multiply opacity (0–1) and mirror its X axis. Physics controls dynamic body positions. Use one display writer per target.

ctx.scene.instances(prefabId) lists top-level prefab roots with their IDs and authored X/Y positions at startup.

ctx.physics.teleport(x, y) repositions the bound dynamic body in world pixels and clears velocity. Standalone hosts can use view.teleport(id, x, y).
