import { defineComponent, number } from "orbit";

export default defineComponent({
  name: "Spin",
  category: "Effects",
  properties: { speed: number(90) },
  onUpdate(ctx, dt) {
    ctx.rotation += ctx.props.speed * dt;
  },
});
