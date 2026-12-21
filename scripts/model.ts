export type FieldSpec = {
  name: string;
  kind: string;
  value: string | boolean | number;
};
export type Binding = {
  script: string;
  enabled: boolean;
  values: Record<string, string | number | boolean>;
};
export type Sources = Record<string, string>;
export const examples: Sources = {
  "Button.ts": `import { Component, Spine, AudioClip, property } from "orbit";

export default class Button extends Component {
  @property(Spine) target!: Spine;
  @property(AudioClip) sound?: AudioClip;
  @property(String) animation = "jump";
  @property(Number) speed = 1;
  @property(String) key = " ";

  onClick(): void {
    this.target.play(this.animation, { speed: this.speed, loop: false });
    this.sound?.play();
    console.log(this.name, this.animation);
  }

  onKeyDown(key: string): void {
    if (key === this.key) this.onClick();
  }
}`,
  "Hover.ts": `import { Component, property } from "orbit";

export default class Hover extends Component {
  @property(Number) lift = 8;
  onPointerOver(): void { this.y = -this.lift; }
  onPointerOut(): void { this.y = 0; }
  onPointerDown(): void { this.alpha = 0.6; }
  onPointerUp(): void { this.alpha = 1; }
}`,
  "SpineController.ts": `import { Component, property, Spine } from "orbit";

export default class SpineController extends Component {
  @property(Spine) target!: Spine;
  @property(Number) speed = 180;
  private direction = 0;

  onKeyDown(key: string): void {
    if (key !== "ArrowLeft" && key !== "ArrowRight") return;
    this.direction = key === "ArrowRight" ? 1 : -1;
    this.target.play("run", { loop: true });
  }
  onUpdate(dt: number): void { this.x += dt * this.direction * this.speed; }
  onKeyUp(key: string): void {
    if (key === "ArrowLeft" || key === "ArrowRight") {
      this.direction = 0;
      this.target.play("idle", { loop: true });
    }
  }
}`,
};
export function template(name: string) {
  return `import { Component, property } from "orbit";

export default class ${name} extends Component {
  @property(Number) speed = 90;

  onUpdate(dt: number): void {
    this.rotation += this.speed * dt;
  }
}`;
}
