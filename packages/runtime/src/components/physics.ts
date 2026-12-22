import { nativeProps, type Scene, type CollisionKind } from "@orbit/core";
import type { Container } from "pixi.js";
import type { RigidBody } from "@dimforge/rapier2d-compat";
import { runtimePlugins } from "../plugins";
const ppm = 100,
  hz = 60;
type Surface = { id: string; kind: CollisionKind; sensor: boolean };
export type BodyState = {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  grounded: boolean;
};
export type PhysicsContact = { a: Surface; b: Surface; started: boolean };
export function createPhysics(scene: Scene, nodes: Map<string, Container>) {
  const R = runtimePlugins.get("physics");
  const world = new R.World({ x: 0, y: 9.81 });
  world.timestep = 1 / hz;
  const events = new R.EventQueue(true);
  const surfaces = new Map<number, Surface>(),
    tops = new Map<number, number>();
  const bodies = new Map<
    string,
    { body: RigidBody; node: Container; half: number }
  >();
  const moving = new Map<number, { bottom: number; vy: number }>();
  const contacts: PhysicsContact[] = [];
  let tick = 0;
  try {
    for (const i of scene.items) {
      const rb = nativeProps(i, "orbit.rigidbody2d"),
        box = nativeProps(i, "orbit.collider2d");
      if (!rb && !box) continue;
      const dynamic = rb?.dynamic;
      const desc = dynamic
        ? R.RigidBodyDesc.dynamic()
            .lockRotations()
            .setCcdEnabled(true)
            .setGravityScale(rb.gravityScale)
            .setLinvel(rb.velocityX / ppm, rb.velocityY / ppm)
        : R.RigidBodyDesc.fixed();
      const body = world.createRigidBody(
        desc.setTranslation(i.x / ppm, i.y / ppm),
      );
      const sx = i.scale * (i.stretchX ?? 1),
        sy = i.scale * (i.stretchY ?? 1);
      if (dynamic)
        bodies.set(i.id, {
          body,
          node: nodes.get(i.id)!,
          half: ((box?.height ?? 0) * Math.abs(sy)) / 2 / ppm,
        });
      if (!box) {
        body.setAdditionalMass(1, true);
        continue;
      }
      const add = (
        kind: CollisionKind,
        x: number,
        y: number,
        w: number,
        h: number,
      ) => {
        const hw = Math.abs(w * sx) / 2 / ppm,
          hh = Math.abs(h * sy) / 2 / ppm;
        const d = R.ColliderDesc.cuboid(hw, hh)
          .setTranslation((x * sx) / ppm, (y * sy) / ppm)
          .setFriction(box.friction)
          .setRestitution(box.restitution)
          .setSensor(box.sensor || kind === "Trigger" || kind === "Hazard")
          .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS);
        if (kind === "One-way")
          d.setActiveHooks(R.ActiveHooks.FILTER_CONTACT_PAIRS);
        const c = world.createCollider(d, body);
        surfaces.set(c.handle, { id: i.id, kind, sensor: c.isSensor() });
        if (kind === "One-way") tops.set(c.handle, (i.y + y * sy) / ppm - hh);
      };
      const m = i.tilemap;
      if (!m) {
        add(box.sensor ? "Trigger" : "Solid", 0, 0, box.width, box.height);
        continue;
      }
      const h = m.height ?? m.size;
      const cells = m.collisions ?? [];
      for (let j = 0; j < cells.length;) {
        const k = cells[j],
          col = j % m.columns,
          row = Math.floor(j / m.columns);
        let n = 1;
        while (col + n < m.columns && cells[j + n] === k) n++;
        if (k)
          add(
            k,
            (col + n / 2 - i.anchorX * m.columns) * m.size - (i.pivotX ?? 0),
            (row + 0.5 - i.anchorY * m.rows) * h - (i.pivotY ?? 0),
            m.size * n,
            h,
          );
        j += n;
      }
    }
  } catch (e) {
    events.free();
    world.free();
    throw e;
  }
  // Snapshot velocities before stepping. Rapier cannot be queried from inside a filter.
  // Allow one step of travel plus solver penetration on a landing.
  const hooks = {
    filterIntersectionPair: () => true,
    filterContactPair: (a: number, b: number, ba: number, bb: number) => {
      const top = tops.get(a) ?? tops.get(b),
        v = moving.get(ba) ?? moving.get(bb);
      return top !== undefined &&
        v &&
        (v.vy < -0.05 || v.bottom > top + 0.1 + Math.max(0, v.vy) / hz)
        ? null
        : R.SolverFlags.COMPUTE_IMPULSE;
    },
  };

  function grounded(body: RigidBody) {
    if (!body.numColliders() || body.linvel().y < -0.05) return false;
    const own = body.collider(0);
    let supported = false;
    world.contactPairsWith(own, (other) =>
      world.contactPair(own, other, (m, flipped) => {
        if (
          m.normal().y * (flipped ? -1 : 1) > 0.55 &&
          m.numSolverContacts() > 0
        )
          supported = true;
      }),
    );
    return supported;
  }
  function getBody(id: string): BodyState | undefined {
    const body = bodies.get(id)?.body;
    if (!body) return;
    const p = body.translation(),
      v = body.linvel();
    return {
      x: p.x * ppm,
      y: p.y * ppm,
      velocityX: v.x * ppm,
      velocityY: v.y * ppm,
      grounded: grounded(body),
    };
  }
  function moveX(id: string, speed: number) {
    const body = bodies.get(id)?.body;
    if (!body || !Number.isFinite(speed) || Math.abs(speed) > 10000)
      return false;
    body.setLinvel({ x: speed / ppm, y: body.linvel().y }, true);
    return true;
  }
  function jump(id: string, speed: number) {
    const body = bodies.get(id)?.body;
    if (
      !body ||
      !Number.isFinite(speed) ||
      speed <= 0 ||
      speed > 10000 ||
      !grounded(body)
    )
      return false;
    body.setLinvel({ x: body.linvel().x, y: -speed / ppm }, true);
    return true;
  }
  return {
    getBody,
    teleport(id: string, x: number, y: number) {
      const entry = bodies.get(id);
      if (
        !entry ||
        ![x, y].every((v) => Number.isFinite(v) && Math.abs(v) <= 1e6)
      )
        return false;
      entry.body.setTranslation({ x: x / ppm, y: y / ppm }, true);
      entry.body.setLinvel({ x: 0, y: 0 }, true);
      entry.node.position.set(x, y);
      return true;
    },
    moveX,
    jump,
    get tick() {
      return tick;
    },
    contacts,
    advance(to: number) {
      contacts.length = 0;
      while (tick < to) {
        if (tops.size)
          for (const { body, half } of bodies.values())
            moving.set(body.handle, {
              bottom: body.translation().y + half,
              vy: body.linvel().y,
            });
        world.step(events, hooks);
        events.drainCollisionEvents((a, b, started) =>
          contacts.push({ a: surfaces.get(a)!, b: surfaces.get(b)!, started }),
        );
        tick++;
      }
      for (const { body, node } of bodies.values()) {
        const p = body.translation();
        node.position.set(p.x * ppm, p.y * ppm);
      }
    },
    dispose() {
      events.free();
      world.free();
    },
  };
}
