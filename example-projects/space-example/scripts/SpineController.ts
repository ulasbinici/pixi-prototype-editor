import { Component, property, Spine } from "orbit";

export default class SpineController extends Component {
  @property(Spine) target!: Spine;
  @property(Number) speed = 180;
  private direction = 0;

  onKeyDown(key: string): void {
    if (key !== "ArrowLeft" && key !== "ArrowRight") return;
    this.direction = key === "ArrowRight" ? 1 : -1;
    this.target.play("run", { loop: true });
  }
  onUpdate(dt: number): void {
    this.x += dt * this.direction * this.speed;
  }
  onKeyUp(key: string): void {
    if (key === "ArrowLeft" || key === "ArrowRight") {
      this.direction = 0;
      this.target.play("idle", { loop: true });
    }
  }
}
