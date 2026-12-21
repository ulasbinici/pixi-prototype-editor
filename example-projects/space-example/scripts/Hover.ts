import { Component, property } from "orbit";

export default class Hover extends Component {
  @property(Number) lift = 8;
  onPointerOver(): void {
    this.y = -this.lift;
  }
  onPointerOut(): void {
    this.y = 0;
  }
  onPointerDown(): void {
    this.alpha = 0.6;
  }
  onPointerUp(): void {
    this.alpha = 1;
  }
}
