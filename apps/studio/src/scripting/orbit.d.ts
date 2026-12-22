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
    getComponent(type: "orbit.parallax"):
      | Readonly<{
          factorX: number;
          factorY: number;
          offsetX: number;
          offsetY: number;
        }>
      | undefined;
    getComponent(type: "orbit.camera"):
      | Readonly<{
          zoom: number;
          offsetX: number;
          offsetY: number;
          target?: string;
        }>
      | undefined;
    setParallax(
      patch: Partial<{
        factorX: number;
        factorY: number;
        offsetX: number;
        offsetY: number;
      }>,
    ): void;
    readonly body: Readonly<BodyState> | undefined;
    isKeyDown(key: string): boolean;
    instances(prefabId: string): { id: string; x: number; y: number }[];
    display(
      id: string,
      x: number,
      y: number,
      alpha?: number,
      flipX?: boolean,
    ): void;
    teleport(x: number, y: number): void;
    moveX(speed: number): void;
    jump(speed: number): void;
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
    onCollisionEnter?(hit: Collision): void;
    onCollisionExit?(hit: Collision): void;
    onKeyDown?(key: string): void;
    onKeyUp?(key: string): void;
    onDisable?(): void;
    onDestroy?(): void;
  }
}
