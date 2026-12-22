# Gameplay Lab

This standalone copy of Physics Lab replaces the four test boxes with one playable Hero. Its native Rigidbody2D and Collider2D handle motion. The Walker component handles input and logs contacts. Pan follows Hero within the level bounds.

## Try it in Studio

1. Open this folder using demo.project.orbit. Select Hero, open Components and inspect Walker.ts.
2. Open Scripts to see the console. Choose **Play continuously** and review the trust prompt. Choose **Trust and run** if you trust the project.
3. Use **A / D** or the **left / right arrows** to move. Press **Space** or **Up** to jump. Wait for the first landing before jumping.
4. Run right and jump before the water. Try going up through the floating platform. Watch Enter and Exit messages for Solid, One-way, Trigger and Hazard.
5. If you fall, press Escape or Stop and play again. Hazard is a sensor. It does not respawn the player.

## Experiment

Change speed or jumpSpeed in the Inspector while stopped and replay. A negative horizontal speed moves left. Jump takes a positive upward speed. All speeds are pixels per second.

In a standalone app, use the runtime methods documented in the [SDK guide](../../packages/sdk/README.md). The standalone loader does not execute this project's TypeScript automatically.
