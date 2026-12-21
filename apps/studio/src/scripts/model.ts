export type FieldSpec = {
  name: string;
  kind: string;
  value: string | boolean | number;
};
export type { Binding } from "@orbit/core";
export type Sources = Record<string, string>;
export function template(name: string) {
  return `import { Component, property } from "orbit";

export default class ${name} extends Component {
  @property(Number) speed = 90;

  onUpdate(dt: number): void {
    this.rotation += this.speed * dt;
  }
}`;
}
