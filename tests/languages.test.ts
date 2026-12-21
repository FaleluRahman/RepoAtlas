import test from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../lib/graph";
for (const [file, source, target] of [
  ["app.py", "from pkg.util import run as start\nstart()", "pkg/util.py"],
  [
    "main.go",
    'package main\nimport "example.org/m/util"\nfunc main(){util.Run()}',
    "util/run.go",
  ],
  ["src/main.rs", "mod util; fn main() { util::run(); }", "src/util.rs"],
  [
    "app/Main.java",
    "import org.demo.Util; class Main {}",
    "src/org/demo/Util.java",
  ],
  ["main.cpp", '#include "include/util.hpp"\n', "include/util.hpp"],
]) {
  test("resolves " + file, async () => {
    const [entry] = await analyze({
      [file]: source,
      [target]: "",
      "other.ts": "",
    });
    assert.deepEqual(entry.imports, [target]);
    if (file === "app.py") assert.deepEqual(entry.calls, [target]);
  });
}
