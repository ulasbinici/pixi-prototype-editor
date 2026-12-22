# Particle Lab

Open this folder through Studio using demo.project.orbit. The example reuses the Space Example artwork and Particle Tail textures. All assets are local. No scripts or optional packages are required.

1. Select Rocket in Hierarchy and open **Particles**. Drag the time slider to 1.4 s. The rocket follows a motion path. Each star keeps the position where it was emitted, then drifts under gravity. Move forward and back to compare the same moment.
2. Select Starburst for a separate emitter. It releases 96 sparks starting at 0.6 s, then repeats every 2.5 s. Set Rate to 0 for burst-only effects. Turn off Loop for a single cycle.
3. Select a preset to change the motion and lifetime settings while keeping the current texture. Try Fountain, Snow, Fireworks and Star trail. Edit the midpoint color, size or alpha and scrub again.
4. Save preset downloads effect.particle.json. To use it elsewhere, import the matching texture under the same relative asset path and choose Load preset. The preset does not contain the image or the owner's motion.
5. Stop and select a different object to add another emitter. For a standalone effect, clear the selection and use New Particle Emitter.

Use **Play continuously** to keep looping effects running. The regular Play control previews one scene timeline. Undo reverses an edit or a preset change.
