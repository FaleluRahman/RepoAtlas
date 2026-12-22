import type { Module } from "./model";
import type { Mode } from "./layout";

/** Return the shortest dependency distance from every affected module. */
export function affectedModules(modules: Module[], selected: string, mode: Mode) {
  const reverse = new Map<string, string[]>();
  for (const module of modules) {
    for (const dependency of module[mode]) {
      if (!reverse.has(dependency)) reverse.set(dependency, []);
      reverse.get(dependency)!.push(module.path);
    }
  }
  const distance = new Map<string, number>([[selected, 0]]);
  const queue = [selected];
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i];
    for (const path of reverse.get(current) ?? []) {
      if (distance.has(path)) continue;
      distance.set(path, distance.get(current)! + 1);
      queue.push(path);
    }
  }
  distance.delete(selected);
  return [...distance].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));
}
