import { defineComponent, number } from "orbit";

export default defineComponent({
  name: "Walker",
  category: "Gameplay",
  properties: {
    speed: number(220, { min: 0, max: 600 }),
    jumpSpeed: number(510, { min: 100, max: 800 }),
  },
  onUpdate(ctx) {
    const right = ctx.input.isKeyDown("d") || ctx.input.isKeyDown("ArrowRight");
    const left = ctx.input.isKeyDown("a") || ctx.input.isKeyDown("ArrowLeft");
    ctx.physics.moveX((Number(right) - Number(left)) * ctx.props.speed);
  },
  onKeyDown(ctx, key) {
    if ((key === " " || key === "ArrowUp") && ctx.physics.body?.grounded) {
      ctx.physics.jump(ctx.props.jumpSpeed);
      console.log("Jump requested");
    }
  },
  onCollisionEnter(ctx, hit) {
    console.log("Enter", hit.otherId, hit.kind);
    if (hit.kind === "Hazard") console.log("Stop and play again to retry");
  },
  onCollisionExit(ctx, hit) {
    console.log("Exit", hit.otherId, hit.kind);
  },
});
