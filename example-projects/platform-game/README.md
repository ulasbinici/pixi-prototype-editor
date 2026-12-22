# Skybridge Creek

Open this folder in Studio with demo.project.orbit. Choose Play continuously and review the script trust prompt before running.

Move with A/D or the arrow keys. Jump with Space or Up. The 80-column course has three water crossings. Take the high route over the last channel. Stop and play again after a fall.

Terrain owns solid ground, one-way ledges and water sensors. Clouds, Summits, Foothills, Woodland and Foreground have independent parallax factors. The camera follows Hero across a 2560 × 352 world. Each screen is 640 × 352.

The project contains its own copies of the Meadow atlas and gameplay assets. Game rules belong in scripts. The standalone scene loader does not run TypeScript automatically.

Hero uses the Spine Boy rig copied from Space Example. Walker selects idle, run or jump from horizontal input and grounded state. The actor property references Hero. The collider is authored in rig units before scaling.
