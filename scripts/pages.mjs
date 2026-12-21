import { mkdirSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const dest = "public/parser/";
mkdirSync(dest, { recursive: true });
for (const file of ["web-tree-sitter.js", "web-tree-sitter.wasm"])
  copyFileSync("node_modules/web-tree-sitter/" + file, dest + file);
for (const name of [
  "typescript",
  "tsx",
  "javascript",
  "python",
  "go",
  "rust",
  "java",
  "cpp",
]) {
  const file = "tree-sitter-" + name + ".wasm";
  copyFileSync("node_modules/tree-sitter-wasms/out/" + file, dest + file);
}
execFileSync(
  process.execPath,
  ["node_modules/next/dist/bin/next", "build", "--webpack"],
  { stdio: "inherit", env: { ...process.env, NEXT_PUBLIC_PAGES: "1" } },
);
