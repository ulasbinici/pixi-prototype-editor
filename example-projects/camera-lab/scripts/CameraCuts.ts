import { defineComponent } from "orbit";

export default defineComponent({
  name: "CameraCuts",
  properties: {},
  onStart(ctx) {
    ctx.camera.setActive("tracking");
  },
  onUpdate(ctx, dt) {
    const time = ctx.time.elapsed;
    if (time >= 2 && time - dt < 2) {
      ctx.camera.setActive();
      ctx.camera.setZoom(2.5);
      console.log("Dolly active");
    }
    if (time >= 5 && time - dt < 5) ctx.camera.setActive("tracking");
    ctx.self.y = Math.sin(time * 2) * 24;
  },
});
