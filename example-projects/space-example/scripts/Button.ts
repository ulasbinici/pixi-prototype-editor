import { Component, Spine, AudioClip, property } from "orbit";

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
}
