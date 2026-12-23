# Night Relay

Open this folder in Studio, choose Play continuously and review the trust prompt. Press Space or Arrow Up to start, jump and retry. Tap the canvas in the standalone build for the same input.

The 1920 × 1080 scene recycles five 480 px road chunks, choosing among three tilemaps at each wrap. Three recycled slots alternate blocks, double crates, mines and laser pillars with random gaps. Clear both crates in one jump. Speed rises from 840 to 1580 px/s over 21 seconds. Toggle Fullscreen after Play or press Escape to exit. Jump at the approaching gate. One metre equals 100 world pixels.

The rig and art are local copies from Space Example and Platform Game. Runner.ts uses a single Spine track and a ballistic jump without Rapier. Keep the scene IDs when editing. The counter wraps after 99999 metres.

From the repository root run npm run build:runner after building Studio. Serve dist/infinite-runner over HTTP. The two game examples share the isolated worker host under platform-game/standalone.

## Editing Night Relay

**Interface → Distance → Score** is one text object. Drag Score from the hierarchy onto Hero’s scoreText field to rebind it. Runner.ts updates ctx.props.scoreText.text when the whole metre count changes. Every 100 pixels adds one metre. The five-digit counter wraps at 100,000 metres.

The six top-level rows follow draw order. Backdrop contains the sky and Saturn. Skyline groups the towers into three strips. Road contains the five recycling sections. Obstacles contains three slots. Hero owns Runner.ts. Interface groups the title, distance counter and prompts.

Open **Obstacles → Slot 1 → Block** and select the cap. Change its fill and use **Prefab → Apply** to update that part of all three blocks. Revert restores the selected part. Unpack disconnects that instance. The twin obstacle has separate left and right crate containers.

| Prefab | Linked instances | Purpose |
| --- | ---: | --- |
| Block, Twin, Mine, Laser | 3 each | One of each type per obstacle slot |
| Road section | 5 | Surface variants, edge and light |

Use **Frame All** to see alternate artwork. Spare surfaces and obstacles sit below the road. Runner.ts offsets them into position and switches their opacity during play. Keep the slot IDs, root placements and staging offsets synchronized with the script. Edit the artwork inside each container. Changing the art does not change collision bounds. Adjust the corresponding half and top values in the patterns table if the silhouette changes.

Dragging a prefab onto the scene creates a visual instance. The runner recycles its existing slots and does not automatically register extra obstacles.

## Project browser

Open Project folders and expand `assets/Backgrounds` to inspect the two background images. Select a resource to see its files and scene references.
