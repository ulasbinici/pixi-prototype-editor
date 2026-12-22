# Sunrise Valley · Collision Lab

Open this folder in Studio. Select Terrain in Hierarchy and click Edit collisions in Inspector. The Tile Palette switches to collision editing. Use Brush, Rectangle, Fill or Select to mark cells. Eraser clears only the current mode. Toggle Collision to return to artwork.

| Marker | Intended behavior |
| --- | --- |
| Mint Solid | Block movement through grass and earth |
| Yellow One-way | Land on the top edge of a ledge |
| Red Hazard | Detect contact with water |
| Purple Trigger | Detect collection of a coin |

Try painting a hazard over empty space, then undo. Save the project to retain the independent collision array. Play hides the overlay. No physics engine or gameplay handler is active in this example.

The scene and [atlas](assets/meadow.json) with its [image](assets/meadow.png) are local copies. The original [Sunrise Valley](../tilemap-lab/README.md) is unchanged.
