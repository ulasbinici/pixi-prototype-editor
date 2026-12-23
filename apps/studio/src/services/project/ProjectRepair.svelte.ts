import { manifestName, validateProjectPaths } from "@orbit/core";
type Files = Record<string, Uint8Array>;
export class ProjectRepair {
  request = $state.raw<{ paths: string[]; finish: (files?: File[]) => void }>();
  async resolve(files: Files) {
    const bytes = files[manifestName(Object.keys(files))];
    if (!bytes) return files;
    const expected = JSON.parse(new TextDecoder().decode(bytes)).files;
    if (!Array.isArray(expected)) return files;
    validateProjectPaths(expected);
    const paths: string[] = expected.filter(
      (p) =>
        !files[p] &&
        /^(?:scenes\/\d+\/)?(?:assets|audio|fonts|spine)\//.test(p),
    );
    if (!paths.length) return files;
    const replacements = await new Promise<File[] | undefined>((finish) => {
      this.request = { paths, finish };
    });
    this.request = undefined;
    if (!replacements) throw new DOMException("Cancelled", "AbortError");
    const next = { ...files };
    for (const [i, path] of paths.entries()) {
      const file = replacements[i];
      if (
        !file?.name
          .toLowerCase()
          .endsWith(path.slice(path.lastIndexOf(".")).toLowerCase())
      )
        throw Error("Wrong file type for " + path);
      next[path] = new Uint8Array(await file.arrayBuffer());
    }
    return next;
  }
}
