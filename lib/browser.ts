import type Parser from "web-tree-sitter";
import { createAnalyzer } from "./parse";
import { snapshot } from "./github";
const base = "/RepoAtlas/parser/";
async function start() {
  await new Promise<void>((ok, fail) => {
    const script = document.createElement("script");
    script.src = base + "tree-sitter.js";
    script.onload = () => ok();
    script.onerror = () =>
      fail(Error("Parser failed to load. Reload to retry."));
    document.head.appendChild(script);
  });
  const TreeSitter = (window as unknown as { TreeSitter: typeof Parser })
    .TreeSitter;
  await TreeSitter.init({ locateFile: (file: string) => base + file });
  return createAnalyzer(TreeSitter, (name) =>
    TreeSitter.Language.load(base + "tree-sitter-" + name + ".wasm"),
  );
}
let ready: ReturnType<typeof start> | undefined;
export async function loadMap(params: URLSearchParams) {
  const analyze = await (ready ??= start());
  return snapshot(new Request(location.origin + "/?" + params), analyze);
}
