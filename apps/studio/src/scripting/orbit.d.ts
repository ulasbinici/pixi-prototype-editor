declare module "orbit" {
  export class Spine {
    play(animation: string, options?: { speed?: number; loop?: boolean }): void;
  }
  export class AudioClip {
    play(): void;
  }
  export function property(
    type:
      | typeof Spine
      | typeof AudioClip
      | StringConstructor
      | NumberConstructor
      | BooleanConstructor,
  ): PropertyDecorator;
  export class Component {
    readonly name: string;
    /** Offset from the timeline pose, in local pixels. */
    x: number;
    y: number;
    activateCamera(id?: string): void;
    setCameraZoom(zoom: number, id?: string): void;
    rotation: number;
    alpha: number;
    onAwake?(): void;
    onEnable?(): void;
    onStart?(): void;
    onUpdate?(dt: number): void;
    onClick?(): void;
    onPointerDown?(): void;
    onPointerUp?(): void;
    onPointerOver?(): void;
    onPointerOut?(): void;
    onKeyDown?(key: string): void;
    onKeyUp?(key: string): void;
    onDisable?(): void;
    onDestroy?(): void;
  }
}
