import { defineComponent, number, spine } from "orbit";

export default defineComponent({
  name: "Walker",
  category: "Gameplay",
  properties: {
    actor: spine(),
    speed: number(220, { min: 0, max: 600 }),
    jumpSpeed: number(510, { min: 100, max: 800 }),
  },
  onUpdate(ctx) {
    const right = ctx.isKeyDown("d") || ctx.isKeyDown("ArrowRight");
    const left = ctx.isKeyDown("a") || ctx.isKeyDown("ArrowLeft");
    const direction = Number(right) - Number(left);
    ctx.moveX(direction * ctx.props.speed);
    if (!ctx.body) return;
    const clip = !ctx.body.grounded ? "jump" : direction ? "run" : "idle";
    if (ctx.state.clip !== clip) {
      ctx.props.actor?.play(clip, { loop: clip !== "jump" });
      ctx.state.clip = clip;
      console.log("Hero", clip);
    }
  },
  onKeyDown(ctx, key) {
    if ((key === " " || key === "ArrowUp") && ctx.body?.grounded) {
      ctx.jump(ctx.props.jumpSpeed);
    }
  },
  onCollisionEnter(ctx, hit) {
    if (hit.kind === "Hazard") console.log("Water! Stop and play again to retry.");
  },
});
