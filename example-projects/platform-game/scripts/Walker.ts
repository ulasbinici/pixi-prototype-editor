import { defineComponent, number, spine, audio } from "orbit";

type Shot = { x: number; y: number; vx: number };
class Game {
  constructor(roots: { id: string; x: number; y: number }[]) {
    this.guards = roots.map((p) => ({ ...p, dx: 0, dir: -1, alive: true }));
  }
  guards: {
    id: string;
    x: number;
    y: number;
    dx: number;
    dir: number;
    alive: boolean;
  }[];
  coins: { id: string; x: number; y: number; taken: boolean }[] = [];
  flash = { x: 0, y: 0, time: 0 };
  score = 0;
  hit = false;
  lives = 3;
  won = false;
  restart = false;
  firePressed = false;
  invulnerable = 0;
  checkpoint = 80;
  death = 0;
  facing = 1;
  cooldown = 0;
  shots: (Shot | null)[] = Array(6).fill(null);
}

export default defineComponent({
  name: "Walker",
  category: "Gameplay",
  properties: {
    actor: spine(),
    fire: audio(),
    pickup: audio(),
    launch: audio(),
    speed: number(220, { min: 0, max: 600 }),
    jumpSpeed: number(510, { min: 100, max: 800 }),
  },
  onStart(ctx) {
    const game = new Game(ctx.scene.instances("Sentry"));
    game.coins = ctx.scene
      .instances("Gold")
      .map((p) => ({ ...p, taken: false }));
    ctx.state.game = game;
  },
  onUpdate(ctx, dt) {
    const g = ctx.state.game as Game;
    dt = Math.min(dt, 0.05);
    const right = ctx.input.isKeyDown("d") || ctx.input.isKeyDown("ArrowRight");
    const left = ctx.input.isKeyDown("a") || ctx.input.isKeyDown("ArrowLeft");
    const direction = Number(right) - Number(left);
    ctx.physics.moveX(direction * ctx.props.speed);
    if (!ctx.physics.body) return;
    if (g.restart) {
      ctx.physics.teleport(80, 226);
      ctx.physics.moveX(0);
      const next = new Game(ctx.scene.instances("Sentry"));
      next.coins = ctx.scene
        .instances("Gold")
        .map((p) => ({ ...p, taken: false }));
      ctx.state.game = next;
      ctx.state.clip = "";
      console.log("Level restarted");
      return;
    }
    if (!g.won && g.lives && !g.death && ctx.physics.body.x >= 2460) {
      g.won = true;
      ctx.props.actor?.play("idle", { loop: true });
      console.log("Creek cleared", g.score);
    }
    const finished = g.won || (!g.lives && !g.death);
    ctx.scene.display("Result", 0, 286, finished ? 0.94 : 0);
    ctx.scene.display("Won", 0, 286, g.won ? 1 : 0);
    ctx.scene.display("Lost", 0, 286, finished && !g.won ? 1 : 0);
    ctx.scene.display("Retry", 0, 286, finished ? 1 : 0);
    g.flash.time = Math.max(0, g.flash.time - dt);
    ctx.scene.display("Flash", g.flash.x, g.flash.y + 100, g.flash.time / 0.3);
    for (const coin of g.coins) {
      if (
        g.lives &&
        !g.death &&
        !coin.taken &&
        Math.abs(coin.x - ctx.physics.body.x) < 23 &&
        Math.abs(coin.y - ctx.physics.body.y) < 36
      ) {
        coin.taken = true;
        g.flash = { x: coin.x, y: coin.y, time: 0.3 };
        ctx.props.pickup?.play();
        g.score += 100;
        console.log("Score", g.score);
      }
      ctx.scene.display(coin.id, 0, 0, coin.taken ? 0 : 1);
    }
    for (let j = 0; j < 3; j++)
      ctx.scene.display("Life" + j, 0, 0, j < g.lives ? 1 : 0.18);
    for (let j = 0; j <= 10; j++)
      ctx.scene.display(
        "Points" + j,
        0,
        j ? 58 : 0,
        j * 100 === g.score ? 1 : 0,
      );
    g.invulnerable = Math.max(0, g.invulnerable - dt);
    if (g.death || finished) {
      for (const bot of g.guards)
        ctx.scene.display(bot.id, bot.dx, 0, bot.alive ? 1 : 0, bot.dir > 0);
      g.hit = false;
    }
    if (g.death > 0) {
      ctx.physics.moveX(0);
      g.death = Math.max(0, g.death - dt);
      if (!g.death && g.lives > 0) {
        ctx.physics.teleport(g.checkpoint, 226);
        g.invulnerable = 1.6;
        ctx.state.clip = "";
        console.log("Respawn", g.checkpoint);
      }
      return;
    }
    if (finished) {
      ctx.physics.moveX(0);
      return;
    }
    if (ctx.physics.body.x < 16 && direction < 0) ctx.physics.moveX(0);
    if (ctx.physics.body.grounded) {
      for (const px of [545, 1320, 2115])
        if (ctx.physics.body.x >= px) g.checkpoint = px;
    }
    if (direction) g.facing = direction;
    ctx.scene.display(
      ctx.self.id,
      0,
      0,
      g.invulnerable && Math.floor(g.invulnerable * 10) % 2 ? 0.45 : 1,
      g.facing < 0,
    );
    const { x, y } = ctx.physics.body;
    g.cooldown -= dt;
    if (
      (g.firePressed || ctx.input.isKeyDown("j") || ctx.input.isKeyDown("f")) &&
      g.cooldown <= 0
    ) {
      const slot = g.shots.indexOf(null);
      if (slot >= 0) {
        g.shots[slot] = { x: x + g.facing * 22, y: y + 6, vx: g.facing * 560 };
        g.cooldown = 0.26;
        ctx.audio.play(ctx.props.fire);
        console.log("Bolt fired");
      }
    }
    g.firePressed = false;
    g.shots.forEach((shot, i) => {
      if (shot) {
        shot.x += shot.vx * dt;
        if (Math.abs(x - shot.x) > 620 || shot.x < 0 || shot.x > 2560)
          g.shots[i] = null;
      }
      const live = g.shots[i];
      ctx.scene.display(
        "Bolt" + i,
        live?.x ?? 0,
        (live?.y ?? -60) + 60,
        live ? 1 : 0,
      );
    });
    for (const bot of g.guards) {
      if (bot.alive) {
        const distance = x - bot.x - bot.dx;
        const attack = Math.abs(distance) < 110 && Math.abs(y - bot.y) < 48;
        if (attack) bot.dir = Math.sign(distance) || bot.dir;
        bot.dx += dt * bot.dir * (attack ? 122 : 43);
        if (Math.abs(bot.dx) >= 54) {
          bot.dx = Math.sign(bot.dx) * 54;
          bot.dir = -Math.sign(bot.dx);
        }
        const shot = g.shots.findIndex(
          (b) =>
            b &&
            Math.abs(b.x - bot.x - bot.dx) < 26 &&
            Math.abs(b.y - bot.y) < 18,
        );
        if (shot >= 0) {
          bot.alive = false;
          g.flash = { x: bot.x + bot.dx, y: bot.y, time: 0.3 };
          g.shots[shot] = null;
          console.log("Sentry down", bot.id);
        } else if (Math.abs(distance) < 28 && Math.abs(y - bot.y) < 42)
          g.hit = true;
      }
      ctx.scene.display(bot.id, bot.dx, 0, bot.alive ? 1 : 0, bot.dir > 0);
    }
    const fell = y > 272;
    if (fell || (g.hit && !g.invulnerable)) {
      g.lives--;
      if (!g.lives) console.log("Game over");
      g.death = 0.85;
      g.shots.fill(null);
      ctx.physics.moveX(0);
      ctx.props.actor?.play("death", { loop: false });
      console.log("Lives", g.lives);
    }
    g.hit = false;
    if (g.death) return;
    const clip =
      g.cooldown > 0.1
        ? "shoot"
        : !ctx.physics.body.grounded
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
    const game = ctx.state.game as Game;
    if (key.toLowerCase() === "r") {
      game.restart = true;
      return;
    }
    if (!game.lives || game.death || game.won) return;
    if (["j", "f"].includes(key.toLowerCase())) game.firePressed = true;
    if ((key === " " || key === "ArrowUp") && ctx.physics.body?.grounded) {
      ctx.physics.jump(ctx.props.jumpSpeed);
      ctx.audio.play(ctx.props.launch);
    }
  },
  onCollisionEnter(ctx, hit) {
    if (hit.kind === "Hazard") (ctx.state.game as Game).hit = true;
  },
});
