# Orbital Relay

Open this folder in Studio. Play the eight-second timeline or scrub backward. Scout and Wing follow copies of one relative curve at different speeds. Satellite uses a closed path with linear easing around Saturn.

Select Scout and click Edit path. Drag a knot, Shift-drag to create paired handles or Alt-click to remove a handle or knot. The green origin follows the object. Press Esc to finish. Repeat counts additional passes. Yoyo reverses alternate passes.

Export path saves a relative SVG path string in JSON. Export animation adds the target ID, duration and delay in seconds, ease, repeat, yoyo, autoRotate and offset in degrees. Apply offsets in parent space. Use a wrapper container at the starting position when playing the SVG path directly on a child at (0,0). Copy motion path creates an independent copy.

Artwork reused from Component Lab and Space Example.

## Shape tools

In Draw motion path mode, choose Arc, Swirl, Zigzag, Wave, Spiral or Sweep. This replaces the current geometry and keeps the timing. Adjust the sliders or enter values under Motion Path in the Inspector. Undo restores the previous geometry. Done keeps the preset editable. Pen converts it to independent points.

## Package Manager

Open Package Manager to see a project using only PixiJS and GSAP. Export a Developer ZIP, enable Audio and export again. Compare package.json and orbit/runtime/src/providers.ts. Disable Audio to restore the original selection.
