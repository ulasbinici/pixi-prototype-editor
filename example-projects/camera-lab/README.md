# Camera Lab

Open this folder in Studio. Click the small video camera icon to see Camera 2D in the Inspector and four corner handles on the stage. Play the timeline to follow Scout at 2× magnification. The camera looks 60 pixels ahead on X and stops at the scene edges. Stop returns to the full editing view.

Try disabling World bounds, selecting Fixed position, or changing Zoom. World coordinates are in pixels. Bounds smaller than the view are centered. The standalone player applies the same framing on seek and play.

This project uses a local copy of Motion Lab artwork and paths. It needs only PixiJS and GSAP.

## Camera Cuts

Select the second scene. Tracking follows Scout. Dolly follows a Bézier path. Select either camera in the hierarchy or click its viewport icon. The active camera has a gold icon. Use Make active and play the timeline to try each shot. Resize a selected camera by dragging a corner. Select Dolly and use Draw camera path to edit its curve.

For a scripted cut, use continuous Play and approve trusted scripts after reviewing [CameraCuts.ts](scripts/CameraCuts.ts). The script cuts to Dolly at two seconds, sets 2.5× zoom, adds vertical movement and returns to Tracking at five seconds. Stop restores the saved camera. Standard timeline playback does not run scripts.

### Standalone player

```ts
const view = await loadProjectScene("/project/demo.project.orbit", 1)
view.setActiveCamera("dolly")
view.setCameraZoom(2.5)
view.seek(2)
console.log(view.getActiveCamera())
```

IDs refer to scene objects, not display names. Runtime changes are local to the player. Standalone exports do not automatically execute Studio component scripts. The first scene retains the original v0.9.0 format as a migration example.
