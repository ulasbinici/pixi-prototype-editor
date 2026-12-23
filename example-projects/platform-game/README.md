# Skybridge Creek

Open this folder in Studio with demo.project.orbit. Choose Play continuously and review the script trust prompt before running.

Move with A/D or the arrow keys. Jump with Space or Up. The 80-column course has three water crossings. Take the high route over the last channel. Water and sentries cost a life. Reach the far bank to activate each checkpoint. You have three lives and 1.6 seconds of protection after respawn.

Terrain owns solid ground, one-way ledges and water sensors. Clouds, Summits, Foothills, Woodland and Foreground have independent parallax factors. The camera follows Hero across a 2560 × 352 world. Each screen is 640 × 352.

The project contains its own copies of the Meadow atlas and gameplay assets. Game rules belong in scripts. The standalone scene loader does not run TypeScript automatically.

Hero uses the Spine Boy rig copied from Space Example. Walker selects idle, run or jump from horizontal input and grounded state. The actor property references Hero. The collider is authored in rig units before scaling.

Creek Camera looks 72 pixels ahead to the right. Its bounds lock vertical movement and clamp horizontal scrolling to 0–1920 pixels. The runtime route test jumps near world X 305, 1050, 1540, 1760 and 1970 at 220 px/s.

Hold J or F to shoot in the last facing direction. Six pooled bolts are parked above the stage when idle.

Sentry prefab roots patrol 54 pixels either side of their authored position and rush nearby players. Place another instance at ground height to add a guard. Bolts destroy a guard on contact.

Each gold token is worth 100 points. The fixed HUD shows remaining lives and the score. Ten tokens are available across both routes. Collected tokens persist after a fall.

Fire, jump and pickup cues use the local Orbit audio sprite. The Flash group moves a looping spark emitter to the latest hit or pickup and fades it over 300 ms.

Reach the GOAL flag at the right edge to win. Losing all three lives ends the run. Press R to reset the level including guards, collectibles and score at any time.

## Standalone browser build

From the repository root run `npm run build:platform` after the Studio build. Serve `dist/platform-game/` over HTTP, for example with `npx vite preview --outDir dist/platform-game`. Open the served page and press Play. Deploy the complete folder, including project assets and lazy chunks. The regular Studio build cleans dist.

The host precompiles the local Walker.ts example and runs it in the same isolated worker as Studio after a click. It shares binding resolution, body commands and animation playback with Studio. The ordinary project ZIP contains editable data and scripts. It does not bundle this HTML host. Rebuild after changing scripts or scene bindings.

## Project browser

Open Project folders and expand `assets/Terrain` to inspect the Meadow atlas. Its JSON and PNG move together. Select a resource to see its files and scene references.
