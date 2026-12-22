import { defineComponent, number } from "orbit";

export default defineComponent({
  name: "CloudDrift",
  category: "Scenery",
  properties: { speed: number(12, { min: 0, max: 60 }) },
  onStart(ctx) {
    const layer = ctx.getComponent("orbit.parallax");
    if (layer) console.log("Cloud drift ready", layer.factorX);
  },
  onUpdate(ctx, dt) {
    const layer = ctx.getComponent("orbit.parallax");
    if (layer)
      ctx.setParallax({ offsetX: layer.offsetX - ctx.props.speed * dt });
  },
});
