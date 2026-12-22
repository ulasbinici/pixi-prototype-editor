import { catalog, moduleIds, type ModuleId } from "./modules";
export type PackageData = Record<string, unknown>;
export function record(value: unknown): PackageData {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error("Invalid package.json object");
  return value as PackageData;
}
export function syncPackage(input: PackageData = {}, ids: ModuleId[] = []) {
  const dependencies = { ...record(input.dependencies ?? {}) };
  const orbit = record(input.orbit ?? {});
  const previous = record(orbit.managedDependencies ?? {});
  const managedDependencies: Record<string, string> = {};
  const desired: Record<string, string> = {
    "pixi.js": "^8.24.0",
    gsap: "^3.15.1",
  };
  for (const id of moduleIds) {
    const { package: name, version } = catalog[id];
    if (ids.includes(id)) desired[name] = version;
    else if (previous[name] === dependencies[name]) delete dependencies[name];
  }
  for (const [name, version] of Object.entries(desired)) {
    if (
      dependencies[name] !== undefined &&
      previous[name] !== dependencies[name]
    )
      continue;
    dependencies[name] = managedDependencies[name] = version;
  }
  return { ...input, dependencies, orbit: { ...orbit, managedDependencies } };
}
