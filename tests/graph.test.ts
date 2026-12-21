import test from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../lib/graph";
import { layout } from "../lib/layout";
import { snapshot } from "../lib/github";

test("a large snapshot retains dependencies beyond file 80 and reports size exclusions", async (t) => {
  const tree = Array.from({ length: 300 }, (_, i) => ({
    type: "blob",
    path: "src/unit" + i + ".ts",
    size: 32,
  }));
  tree.push({ type: "blob", path: "large.ts", size: 1_000_001 });
  t.mock.method(globalThis, "fetch", async (input: string) => {
    if (input.includes("/commits?"))
      return Response.json([{ sha: "abc", commit: { message: "fixture", committer: { date: "2026-01-01" } } }]);
    if (input.includes("/git/trees/")) return Response.json({ tree });
    return new Response(input.endsWith("/unit0.ts") ? "import './unit299';" : "export {};");
  });
  const result = await snapshot(new Request("https://example.org/?repo=test/project"), analyze);
  const data = await result.json();
  assert.equal(data.modules.length, 300);
  assert.deepEqual(data.modules[0].imports, ["src/unit299.ts"]);
  assert.deepEqual(data.warnings, ["Mapped 300 of 301 files.", "Over 1 MB per file (1): large.ts."]);
});

test("maps unambiguous @/ imports without confusing scoped packages", async () => {
  const [entry] = await analyze({
    "app/page.tsx": "import '@/data/students'; import '@/ui'; import '@/shared'; import '@org/lib';",
    "data/students.ts": "",
    "src/ui/index.tsx": "",
    "shared.ts": "",
    "src/shared.ts": "",
    "lib.ts": "",
  });
  assert.deepEqual(entry.imports, ["data/students.ts", "src/ui/index.tsx"]);
});
test("resolves aliases, TS extension substitution, directory indexes and CommonJS", async () => {
  const files = await analyze({
    "app.tsx":
      "import { run as start } from './run.js'; import './ui'; start(); const view=<div/>",
    "run.ts": "export { go as run } from './lib';",
    "ui/index.jsx": "const mod=require('../lib'); mod.go();",
    "lib.js": "import('external'); export function go(){}",
  });
  assert.deepEqual(files[0].imports, ["run.ts", "ui/index.jsx"]);
  assert.deepEqual(files[0].calls, ["run.ts"]);
  assert.deepEqual(files[1].imports, ["lib.js"]);
  assert.deepEqual(files[2].calls, ["lib.js"]);
  assert.deepEqual(files[3].imports, []);
});
test("cycles and disconnected modules remain visible exactly once", async () => {
  const files = await analyze({
    "a.ts": "import './b'",
    "b.ts": "import './a'",
    "c.js": "void 0",
  });
  assert.deepEqual(
    layout(files, "imports")
      .map((m) => m.path)
      .sort(),
    ["a.ts", "b.ts", "c.js"],
  );
});
