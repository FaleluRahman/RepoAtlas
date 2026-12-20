import test from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../lib/graph";
import { layout } from "../lib/layout";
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
