export type Commit = { sha: string; title: string; date: string };
export type Module = {
  path: string;
  lines: number;
  imports: string[];
  calls: string[];
};
export type Snapshot = {
  repo: string;
  commits: Commit[];
  index: number;
  modules: Module[];
  changes: Record<string, string>;
  removed: string[];
  warnings: string[];
};
