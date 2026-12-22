# Component Lab · Launch Control

Launch a rocket, play an audio cue and make a planet react to a signal. This example shows how one TypeScript plugin can provide two components and how a separate script can listen to their events. All media files are local copies from Space Example.

## First flight

1. Start Studio with `npm run dev` from the repository root. Choose **File → Open Project Folder…** and select the entire `example-projects/component-lab` directory. Studio finds [lab.project.orbit](lab.project.orbit) automatically.
2. Select **Launch** in Hierarchy. Scroll down to **Components** in the Inspector. The **LaunchButton** fields come from [FlightKit.ts](scripts/FlightKit.ts).
3. Choose **Test launch**. This starts Run mode for the scene. Review the scripts before selecting **Trust and run**. Alternatively, use the purple **▶ ∞** control and click the **LAUNCH** text on the stage.
4. Scout flies toward the ringed planet and returns. The launch sound plays and the planet tilts. Press **Space** to repeat with focus outside the script editor.
5. Open **Scripts** to see the Console. Look for `Flight started 3` and `Beacon received ignition`. Press **Stop** before editing. The scene returns to its authored pose.

Timeline Play and scrubbing preview authored animation only. This example uses Run for all movement.

## What is connected?

| Select in Hierarchy | Component | Try this |
| --- | --- | --- |
| Launch | Flight Kit / LaunchButton | Change **sound** from Launch to Coin. Turn off **controls → keyboard** to leave only pointer input and the test action. |
| Scout | Flight Kit / Flight | Set **motion → seconds** to 5, clear **returnHome** and choose **Test flight**. This action moves Scout without triggering the sound or beacon. |
| Destination | Beacon | Change **turn** to -45. Run again and launch to see the planet turn the other way. |

**Targeted messages.** LaunchButton sends its **controls → command** string to **target**. The default target is Scout. Flight responds to `fly`. Choose None to hear the sound and see the beacon without moving the rocket.

**Broadcast events.** LaunchButton calls its **broadcast** property. [Beacon.ts](scripts/Beacon.ts) receives the signal through `onEvent`. Change **broadcast** to `departure` and watch the planet stay still. Set Beacon's **listen** field to the same name to reconnect it.

**References.** The **icon** field points to the rocket image. Its name appears in the Console. Changing this reference changes the reported asset metadata. Scout's visible texture belongs to its Sprite properties. Pick references from the dropdown or drag an image from Assets, a sound region from the audio sheet, or a scene object from Hierarchy.

## Change the route

Select Scout and expand **route**. Each entry is an offset in local pixels from the original position. Positive X moves right and negative Y moves up. Choose **+ Add route**, enter `dx = 420` and `dy = -300`, then run **Test flight**. Each segment takes an equal share of the duration. Use the minus button to remove an entry. An empty route produces no movement.

To try a second instance, select **Destination**, choose **Add Component → Motion → Flight Kit / Flight**, and add a route entry. Set Launch's **target** to Destination. Both Flight instances have their own settings and playback state.

## Files and persistence

- [Scene](scenes/launch.scene.orbit) contains object transforms, script bindings and property overrides.
- [FlightKit.ts](scripts/FlightKit.ts) uses `definePlugin` with two inline `defineComponent` calls. [Beacon.ts](scripts/Beacon.ts) exports a single component.
- [Audio map](audio/orbit.json) describes regions in the bundled WAV. The three PNG images are in [assets](assets/).

Choose **File → Download ZIP** to experiment on a copy. Reopen it with **Open Project ZIP…**. Source code and Inspector overrides travel together. **Export JSON** alone does not package scripts or media. See the [SDK guide](../../packages/sdk/README.md) for the authoring API.

## Package Manager

Open Package Manager and expand Audio to see the sound resource that requires it. The developer export includes @pixi/sound and omits Spine. Compare with motion-lab.
