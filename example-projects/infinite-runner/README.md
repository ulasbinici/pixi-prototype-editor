# Night Relay

Open this folder in Studio, choose Play continuously and review the trust prompt. Press Space or Arrow Up to start, jump and retry. Tap the canvas in the standalone build for the same input.

The 1920 × 1080 scene recycles five 480 px road chunks, choosing among three tilemaps at each wrap. Three gates cycle with random gaps. Speed rises from 840 to 1380 px/s. Jump at the approaching gate. One metre equals 100 world pixels.

The rig and art are local copies from Space Example and Platform Game. Runner.ts uses a single Spine track and a ballistic jump without Rapier. Keep the scene IDs when editing. The counter wraps after 99999 metres.

From the repository root run npm run build:runner after building Studio. Serve dist/infinite-runner over HTTP. The two game examples share the isolated worker host under platform-game/standalone.
