# Sunrise Valley

Open this directory in Studio and press Play. The camera travels 640 pixels right in ten seconds and returns over the next ten. The scene uses six independent tilemaps. The horizontal scroll factors are 0.12 for clouds, 0.25 for mountains, 0.45 for hills, 0.7 for trees, 1 for terrain and 1.2 for foreground bushes.

Stop, select Terrain in Hierarchy and open Tile Palette. Switch layers with Paint layer or use Add tile layer in the Inspector for a matching blank layer. Edit Parallax X or Y and replay. The editor shows unshifted geometry while painting. A factor of zero cancels camera translation on that axis. Camera zoom still applies.

## Reuse the artwork

Copy [meadow.json](assets/meadow.json) and [meadow.png](assets/meadow.png) together. Import the atlas in Studio. Each frame is 32 × 32 pixels with edge padding. The sheet includes grass, soil, ledges, stone, sand, water, trees, shrubs, flowers, mushrooms, sky scenery and a coin. Larger scenery layers scale the same frames.

This is a visual level demo. Collision and gameplay are not included. The checked-in project needs no generator at runtime. To regenerate the original pixel art and reset the example scene, run python generate.py with Pillow installed. Back up edits first.
