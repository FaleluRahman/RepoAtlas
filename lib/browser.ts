import { createAnalyzer } from "./parse";
import { snapshot } from "./github";
const base = "/RepoAtlas/parser/";
async function start() {
  const { Parser, Language }: typeof import("web-tree-sitter") = await import(
    /* webpackIgnore: true */ base + "web-tree-sitter.js"
  );
  await Parser.init({ locateFile: (file: string) => base + file });
  return createAnalyzer(Parser, (name) =>
    Language.load(base + "tree-sitter-" + name + ".wasm"),
  );
}
let ready: ReturnType<typeof start> | undefined;
export async function loadMap(params: URLSearchParams) {
  const analyze = await (ready ??= start());
  return snapshot(new Request(location.origin + "/?" + params), analyze);
}
