import { defineComponent, number } from "orbit";
export default defineComponent({
  name: "Twinkle",
  category: "Effects",
  properties: { phase: number(0) },
  onUpdate(ctx, dt) {
    const t = Number(ctx.state.elapsed ?? 0) + dt;
    ctx.state.elapsed = t;
    const angle = ctx.props.phase + t * 3;
    ctx.alpha = 0.55 + 0.45 * Math.sin(angle);
    ctx.rotation = t * 50;
    ctx.y = Math.cos(angle) * 12;
  },
});
