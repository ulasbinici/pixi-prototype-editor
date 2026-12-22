import { Application } from "pixi.js";
import { loadProjectScene } from "@orbit/runtime";
import { runScripts } from "../../../apps/studio/src/scripting/play";
import { applyScriptFrame } from "../../../apps/studio/src/services/renderer/EditorRenderer";

const start = document.querySelector("button");
const info = document.querySelector("p");
async function boot() {
  const view = await loadProjectScene("./project/demo.project.orbit");
  const { width, height, background } = view.scene;
  const app = new Application();
  await app.init({ width, height, background, autoStart: false });
  document.body.prepend(app.canvas);
  app.stage.addChild(view.container);
  app.render();
  start.disabled = false;
  start.textContent = "Play " + view.scene.name;
  start.onclick = () => {
    start.remove();
    document.documentElement.style.setProperty(
      "--ratio",
      String(width / height),
    );
    const full = document.querySelector("#full");
    full.hidden = !document.fullscreenEnabled;
    document.addEventListener("fullscreenchange", () => {
      full.textContent = document.fullscreenElement
        ? "⛶ Exit fullscreen"
        : "⛶ Fullscreen";
    });
    full.onclick = async () => {
      full.blur();
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        info.textContent = "Fullscreen unavailable in this browser.";
      }
    };
    info.textContent = __ORBIT_GAME__.code["Runner.ts"]
      ? "Space / ↑ / Tap · Jump or retry"
      : "A / D · Move   Space · Jump   J · Fire   R · Restart";
    let time = 0;
    const game = runScripts(
      view.audioBank,
      view.scene,
      __ORBIT_GAME__,
      () => time,
      (line) => console.log(line),
      (error) => {
        app.stop();
        game.dispose();
        info.textContent = error;
      },
    );
    function key(e) {
      if (e.repeat) return;
      if ([" ", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key))
        e.preventDefault();
      game.event(e.type === "keydown" ? "onKeyDown" : "onKeyUp", "", e.key);
    }
    app.canvas.addEventListener("pointerdown", () => {
      game.event("onKeyDown", "", " ");
      game.event("onKeyUp", "", " ");
    });
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    window.addEventListener("blur", () => game.pause());
    app.ticker.add((ticker) => {
      const dt = Math.min(0.05, ticker.deltaMS / 1000);
      time += dt;
      view.seek(time);
      game.syncPhysics(view);
      applyScriptFrame(view, time, game.poses, game.actions, game.texts);
      game.tick(dt);
    });
    app.start();
  };
}
boot().catch((e) => {
  start.textContent = "Unable to load";
  info.textContent = String(e);
});
