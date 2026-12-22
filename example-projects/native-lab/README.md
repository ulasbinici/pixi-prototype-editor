# Native Lab

Open this folder in Studio using demo.project.orbit. This copy uses the Meadow atlas and camera pan from Tilemap Lab.

1. Select Summits. Try Parallax X at 0, 1 and 1.2 during separate previews. The mountain stays fixed horizontally at 0, moves with the terrain at 1 and passes faster at 1.2.
2. Select Pan to inspect the active Camera. Disable Camera to preview without the pan, then enable it again.
3. Select Clouds and inspect CloudDrift.ts. Run with scripts trusted to add horizontal drift. Change Speed and run again. Stop restores the saved offsets. With scripts disabled, camera parallax still works.
4. Search Package Manager for Parallax to see which layers use it. Save and reopen to inspect nativeComponents in scenes/valley.scene.orbit.

The original tilemap-lab folder keeps the older file format for compatibility checks.
