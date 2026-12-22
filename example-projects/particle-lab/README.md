# Particle Lab

Open this folder through Studio using demo.project.orbit. The example reuses the Space Example artwork and Particle Tail textures. All assets are local. No scripts or optional packages are required.

1. Select Rocket in Hierarchy and click the **Particles** sparkle icon on the left toolbar. Drag the time slider to 1.4 s. The rocket follows a motion path. Each star keeps the position where it was emitted, then drifts under gravity. Move forward and back to compare the same moment.
2. Select Starburst for a separate emitter. It releases 96 sparks starting at 0.6 s, then repeats every 2.5 s. Set Rate to 0 for burst-only effects. Turn off Loop for a single cycle.
3. Select a preset to change the motion and lifetime settings while keeping the current texture. Try Fountain, Snow, Fireworks and Star trail. In Color over life, add a point and set its lifetime between its neighbors. Scrub again.
4. Save preset downloads effect.particle.json. To use it elsewhere, import the matching texture under the same relative asset path and choose Load preset. The preset does not contain the image or the owner's motion.
5. Stop and select a different object to add another emitter. For a standalone effect, clear the selection and use New Particle Emitter.

## Origins and behaviors

Use Select (V) while stopped. Drag Rocket's purple sparkle to place the nozzle relative to the sprite. The offset follows the sprite's rotation and scale. Drag Starburst's marker to move the independent emitter. Double-click a marker to open the floating panel. Drag its title bar to move it or double-click the title bar to reset its position.

Try **New Particle Emitter** on a blank selection. A new emitter has no behaviors. Add Acceleration, Rotation and Color over life using **Add behavior**. The checkbox disables a behavior without losing its settings. The trash icon removes it. Change the dropdown on a card to switch variants within the same category. Switching variants restores defaults for that behavior. Use Undo to recover the previous settings.

In this example Rocket uses interpolated color, size and opacity. Starburst also uses a ring spawn shape. Settings live in each object's native particle component under behaviors in scenes/star-trail.scene.orbit.

Use **Play continuously** to keep looping effects running. The regular Play control previews one scene timeline. Undo reverses an edit or a preset change.
