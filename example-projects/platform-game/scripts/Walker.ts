import { defineComponent, number, spine } from "orbit";

type Shot = { x: number; y: number; vx: number };
class Game {
  facing = 1;
  cooldown = 0;
  shots: (Shot | null)[] = Array(6).fill(null);
}

export default defineComponent({
  name: "Walker",
  category: "Gameplay",
  properties: {
    actor: spine(),
    speed: number(220, { min: 0, max: 600 }),
    jumpSpeed: number(510, { min: 100, max: 800 }),
  },
  onStart(ctx) {
    ctx.state.game = new Game();
  },
  onUpdate(ctx, dt) {
    const g = ctx.state.game as Game;
    dt = Math.min(dt, 0.05);
    const right = ctx.isKeyDown("d") || ctx.isKeyDown("ArrowRight");
    const left = ctx.isKeyDown("a") || ctx.isKeyDown("ArrowLeft");
    const direction = Number(right) - Number(left);
    ctx.moveX(direction * ctx.props.speed);
    if (!ctx.body) return;
    if (direction) g.facing = direction;
    ctx.display(ctx.id, 0, 0, 1, g.facing < 0);
    const { x, y } = ctx.body;
    g.cooldown -= dt;
    if ((ctx.isKeyDown("j") || ctx.isKeyDown("f")) && g.cooldown <= 0) {
      const slot = g.shots.indexOf(null);
      if (slot >= 0) {
        g.shots[slot] = { x: x + g.facing * 22, y: y + 6, vx: g.facing * 560 };
        g.cooldown = 0.26;
        console.log("Bolt fired");
      }
    }
    g.shots.forEach((shot, i) => {
      if (shot) {
        shot.x += shot.vx * dt;
        if (Math.abs(x - shot.x) > 620 || shot.x < 0 || shot.x > 2560)
          g.shots[i] = null;
      }
      const live = g.shots[i];
      ctx.display(
        "Bolt" + i,
        live?.x ?? 0,
        (live?.y ?? -60) + 60,
        live ? 1 : 0,
      );
    });
    const clip =
      g.cooldown > 0.1
        ? "shoot"
        : !ctx.body.grounded
          ? "jump"
          : direction
            ? "run"
            : "idle";
    if (ctx.state.clip !== clip) {
      ctx.props.actor?.play(clip, { loop: clip === "run" || clip === "idle" });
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
    if (hit.kind === "Hazard")
      console.log("Water! Stop and play again to retry.");
  },
});
