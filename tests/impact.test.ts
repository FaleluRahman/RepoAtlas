import test from "node:test";
import assert from "node:assert/strict";
import { affectedModules } from "../lib/impact";
import type { Module } from "../lib/model";

test("finds direct and indirect dependents without looping through cycles", () => {
  const modules: Module[] = [
    { path: "core", lines: 1, imports: ["leaf"], calls: [] },
    { path: "api", lines: 1, imports: ["core"], calls: ["leaf"] },
    { path: "ui", lines: 1, imports: ["api"], calls: [] },
    { path: "leaf", lines: 1, imports: ["core"], calls: [] },
    { path: "other", lines: 1, imports: [], calls: [] },
  ];
  assert.deepEqual(affectedModules(modules, "leaf", "imports"), [
    ["core", 1],
    ["api", 2],
    ["ui", 3],
  ]);
  assert.deepEqual(affectedModules(modules, "leaf", "calls"), [["api", 1]]);
  assert.deepEqual(affectedModules(modules, "other", "imports"), []);
});
