# Physics Lab

Open this folder in Studio with **demo.project.orbit**. Use **Play continuously** in the top bar, then Stop to restore the scene. This project uses the Meadow atlas and terrain from Tilemap Lab Collision with a stationary camera. It needs no scripts.

| Object | What to watch |
| --- | --- |
| Ground (mint) | Falls to the solid ground. Its center settles near y = 244. |
| Landing (yellow) | Passes through a trigger and rests on the one-way platform near y = 148. |
| Jump (pink) | Launches upward through that platform and lands on top. |
| Pit (red) | Falls through the hazard. A hazard reports contact without blocking motion. |

Select Jump in Hierarchy and change **Components → Rigidbody2D → Velocity Y (px/s)** from -500 to 0 to see how the starting impulse changes the outcome. Select Terrain and open the collision palette to see the painted cells. Collider2D reads those cells at simulation start. Stop and replay after editing.

Package Manager lists the objects using Rapier2D. Developer ZIP includes the dependency automatically. A standalone host can read view.getContacts() after advancing the scene. The list covers the last advance and includes both sides of each contact and a started flag. No damage or respawn rules are attached.
