import { Parser, Language } from "web-tree-sitter";
import { createAnalyzer } from "./parse";
import path from "node:path";
let init: Promise<void> | undefined;
export const analyze = createAnalyzer(Parser, async (name) => {
  await (init ??= Parser.init());
  return Language.load(
    path.join(
      process.env.NEXT_RUNTIME === "nodejs"
        ? path.join(process.cwd(), "node_modules", "tree-sitter-wasms")
        : path.dirname(require.resolve("tree-sitter-wasms/package.json")),
      "out",
      "tree-sitter-" + name + ".wasm",
    ),
  );
});
