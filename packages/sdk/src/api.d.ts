declare module "orbit" {
  export interface BodyState {
    x: number;
    y: number;
    velocityX: number;
    velocityY: number;
    grounded: boolean;
  }
  export interface Collision {
    otherId: string;
    kind: "Solid" | "One-way" | "Hazard" | "Trigger";
    sensor: boolean;
  }
  export interface SceneObject {
    readonly name: string;
    readonly id: string;
    emit(signal: string): void;
  }
  export interface TextObject extends SceneObject {
    text: string;
  }
  export interface AssetRef {
    readonly id: string;
    readonly name: string;
    readonly path: string;
  }
  export interface Property<T> {
    readonly kind: string;
    readonly __type?: T;
  }
  type Fields = Record<string, Property<unknown>>;
  type Values<P extends Fields> = {
    [K in keyof P]: P[K] extends Property<infer T> ? T : never;
  };
  export function string(value?: string): Property<string>;
  export function boolean(value?: boolean): Property<boolean>;
  export function number(
    value?: number,
    options?: { min?: number; max?: number; step?: number },
  ): Property<number>;
  export function textObject(): Property<TextObject | undefined>;
  export function sceneObject(): Property<SceneObject | undefined>;
  export function asset(): Property<AssetRef | undefined>;
  export function spine(): Property<
    | { play(name: string, options?: { speed?: number; loop?: boolean }): void }
    | undefined
  >;
  export interface AudioRef {
    readonly id: string;
    play(): void;
  }
  export function audio(): Property<AudioRef | undefined>;
  export function event(name?: string): Property<() => void>;
  export function group<P extends Fields>(fields: P): Property<Values<P>>;
  export function array<T>(element: Property<T>): Property<T[]>;
  export interface SelfContext {
    rotation: number;
    alpha: number;
    readonly name: string;
    readonly id: string;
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
  }
  export interface PhysicsContext {
    teleport(x: number, y: number): void;
    moveX(speed: number): void;
    jump(speed: number): void;
    readonly body: Readonly<BodyState> | undefined;
  }
  export interface InputContext {
    isKeyDown(key: string): boolean;
  }
  export interface SceneCommands {
    instances(prefabId: string): { id: string; x: number; y: number }[];
    setText(id: string, value: string): void;
    display(
      id: string,
      x: number,
      y: number,
      alpha?: number,
      flipX?: boolean,
    ): void;
  }
  export interface SceneTarget extends SceneObject {
    readonly x: number;
    readonly y: number;
    readonly parentId?: string;
    display(dx: number, dy: number, alpha?: number, flipX?: boolean): void;
  }
  export interface SceneContext extends SceneCommands {
    find(id: string): SceneTarget | undefined;
    findText(id: string): TextObject | undefined;
    findAllByName(name: string): SceneTarget[];
  }
  export interface CameraContext {
    setActive(id?: string): void;
    setZoom(zoom: number, id?: string): void;
  }
  export interface BroadcastContext {
    emit(signal: string): void;
  }
  export interface EventContext extends BroadcastContext {
    send(target: string | SceneObject | undefined, signal: string): boolean;
  }
  export interface TimeContext {
    readonly elapsed: number;
    readonly delta: number;
    readonly frame: number;
  }
  export interface AudioContext {
    play(cue: string | AudioRef | undefined): boolean;
  }
  export interface Context<P extends Fields>
    extends
      SelfContext,
      PhysicsContext,
      InputContext,
      SceneCommands,
      BroadcastContext {
    readonly self: SelfContext;
    readonly scene: SceneContext;
    readonly physics: PhysicsContext;
    readonly input: InputContext;
    readonly camera: CameraContext;
    readonly events: EventContext;
    readonly time: TimeContext;
    readonly audio: AudioContext;
    activateCamera(id?: string): void;
    setCameraZoom(zoom: number, id?: string): void;
    readonly props: Values<P>;
    readonly state: Record<string, unknown>;
  }
  export interface Definition<P extends Fields> {
    name: string;
    category?: string;
    properties: P;
    actions?: Record<string, (ctx: Context<P>) => void>;
    onAwake?(ctx: Context<P>): void;
    onEnable?(ctx: Context<P>): void;
    onStart?(ctx: Context<P>): void;
    onClick?(ctx: Context<P>): void;
    onPointerDown?(ctx: Context<P>): void;
    onPointerUp?(ctx: Context<P>): void;
    onPointerOver?(ctx: Context<P>): void;
    onPointerOut?(ctx: Context<P>): void;
    onCollisionEnter?(ctx: Context<P>, hit: Collision): void;
    onCollisionExit?(ctx: Context<P>, hit: Collision): void;
    onKeyDown?(ctx: Context<P>, key: string): void;
    onKeyUp?(ctx: Context<P>, key: string): void;
    onUpdate?(ctx: Context<P>, dt: number): void;
    onEvent?(ctx: Context<P>, signal: string): void;
    onDisable?(ctx: Context<P>): void;
    onDestroy?(ctx: Context<P>): void;
  }
  export function defineComponent<P extends Fields>(
    definition: Definition<P>,
  ): Definition<P>;
  export function definePlugin<
    T extends { name: string; components: readonly { name: string }[] },
  >(definition: T): T;
}
