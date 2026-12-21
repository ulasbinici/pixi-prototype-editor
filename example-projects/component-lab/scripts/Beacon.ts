import { defineComponent, string, number } from "orbit";

export default defineComponent({
  name: "Beacon",
  category: "Feedback",
  properties: {
    listen: string("ignition"),
    turn: number(24, { min: -90, max: 90 }),
  },
  onStart(ctx) {
    console.log("Beacon ready", ctx.name);
  },
  onEvent(ctx, signal) {
    if (signal !== ctx.props.listen) return;
    ctx.rotation = ctx.props.turn;
    console.log("Beacon received", signal);
  },
  onUpdate(ctx, dt) {
    ctx.rotation *= Math.exp(-3 * dt);
  },
});
