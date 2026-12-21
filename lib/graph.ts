import Parser from "web-tree-sitter";
import { createAnalyzer } from "./parse";
import path from "node:path";
let init: Promise<void> | undefined;
export const analyze = createAnalyzer(Parser, async (name) => {
  await (init ??= Parser.init());
  return Parser.Language.load(
    path.join(
      path.dirname(require.resolve("tree-sitter-wasms/package.json")),
      "out",
      "tree-sitter-" + name + ".wasm",
    ),
  );
});
