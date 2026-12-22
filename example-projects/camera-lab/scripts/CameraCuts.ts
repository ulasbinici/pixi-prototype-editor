import { defineComponent } from "orbit";

export default defineComponent({
  name: "CameraCuts",
  properties: {},
  onStart(ctx) {
    ctx.state.elapsed = 0;
    ctx.activateCamera("tracking");
  },
  onUpdate(ctx, dt) {
    const time = Number(ctx.state.elapsed) + dt;
    ctx.state.elapsed = time;
    if (time >= 2 && time - dt < 2) {
      ctx.activateCamera();
      ctx.setCameraZoom(2.5);
      console.log("Dolly active");
    }
    if (time >= 5 && time - dt < 5) ctx.activateCamera("tracking");
    ctx.y = Math.sin(time * 2) * 24;
  },
});
