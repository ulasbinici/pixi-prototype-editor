import {
  definePlugin,
  defineComponent,
  string,
  boolean,
  number,
  group,
  array,
  sceneObject,
  audio,
  asset,
  event,
} from "orbit";

export default definePlugin({
  name: "Flight Kit",
  components: [
    defineComponent({
      name: "LaunchButton",
      category: "Controls",
      properties: {
        target: sceneObject(),
        sound: audio(),
        icon: asset(),
        broadcast: event("ignition"),
        controls: group({ keyboard: boolean(true), command: string("fly") }),
      },
      actions: {
        "Test launch"(ctx) {
          ctx.events.send(ctx.props.target, ctx.props.controls.command);
          ctx.audio.play(ctx.props.sound);
          ctx.props.broadcast();
          console.log("Launch", ctx.props.target?.name, ctx.props.icon?.name);
        },
      },
      onClick(ctx) {
        this.actions!["Test launch"](ctx);
      },
      onKeyDown(ctx, key) {
        if (ctx.props.controls.keyboard && key === " ")
          this.actions!["Test launch"](ctx);
      },
      onPointerOver(ctx) {
        ctx.self.alpha = 0.6;
      },
      onPointerOut(ctx) {
        ctx.self.alpha = 1;
      },
    }),
    defineComponent({
      name: "Flight",
      category: "Motion",
      properties: {
        motion: group({
          seconds: number(2.4, { min: 0.2, max: 10, step: 0.1 }),
          returnHome: boolean(true),
        }),
        route: array(group({ dx: number(180), dy: number(-90) })),
      },
      actions: {
        "Test flight"(ctx) {
          ctx.state.elapsed = 0;
        },
      },
      onEvent(ctx, signal) {
        if (signal === "fly") {
          ctx.state.elapsed = 0;
          console.log("Flight started", ctx.props.route.length);
        }
      },
      onUpdate(ctx, dt) {
        const { route, motion } = ctx.props;
        if (typeof ctx.state.elapsed !== "number" || !route.length) return;
        const t = Math.min(1, (ctx.state.elapsed += dt) / motion.seconds);
        const progress = motion.returnHome ? 1 - Math.abs(2 * t - 1) : t;
        const pos = progress * route.length;
        const i = Math.min(route.length - 1, Math.floor(pos));
        const a = route[i - 1] ?? { dx: 0, dy: 0 };
        const b = route[i];
        ctx.self.x = a.dx + (b.dx - a.dx) * (pos - i);
        ctx.self.y = a.dy + (b.dy - a.dy) * (pos - i);
        if (t === 1) delete ctx.state.elapsed;
      },
    }),
  ],
});
