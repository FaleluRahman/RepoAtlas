import Parser from "web-tree-sitter";
import path from "node:path";
import type { Module } from "./model";

async function load() {
  await Parser.init();
  const grammars = new Map<string, Parser.Language>();
  for (const name of ["typescript", "tsx", "javascript"]) {
    const file = path.join(
      process.cwd(),
      "node_modules",
      "tree-sitter-wasms",
      "out",
      "tree-sitter-" + name + ".wasm",
    );
    grammars.set(name, await Parser.Language.load(file));
  }
  return grammars;
}
let ready: ReturnType<typeof load> | undefined;

export async function analyze(
  files: Record<string, string>,
): Promise<Module[]> {
  const languages = await (ready ??= load());
  const parser = new Parser();
  try {
    return Object.entries(files).map(([file, source]) => {
      parser.setLanguage(
        languages.get(
          file.endsWith(".tsx")
            ? "tsx"
            : /\.([cm]?ts)$/.test(file)
              ? "typescript"
              : "javascript",
        )!,
      );
      const tree = parser.parse(source);
      try {
        const imports = new Set<string>(),
          calls = new Set<string>();
        const bindings = new Map<string, string>();
        function resolve(spec?: Parser.SyntaxNode | null) {
          if (spec?.type !== "string") return;
          const name = spec.text.slice(1, -1);
          if (!name.startsWith(".")) return;
          const base = path.posix.join(path.posix.dirname(file), name);
          const stem = base.replace(/\.[cm]?jsx?$/, "");
          const candidates = [base];
          for (const prefix of [stem, base + "/index"]) {
            for (const ext of [
              "ts",
              "tsx",
              "js",
              "jsx",
              "mjs",
              "cjs",
              "mts",
              "cts",
            ])
              candidates.push(prefix + "." + ext);
          }
          const target = candidates.find((p) => Object.hasOwn(files, p));
          if (target && target !== file) {
            imports.add(target);
            return target;
          }
        }
        const root = tree.rootNode;
        for (const node of root.namedChildren) {
          if (
            node.type !== "import_statement" &&
            node.type !== "export_statement"
          )
            continue;
          const target = resolve(node.childForFieldName("source"));
          const clause = node.namedChildren.find(
            (n) => n.type === "import_clause",
          );
          if (!target || !clause) continue;
          for (const item of clause.namedChildren) {
            if (item.type === "named_imports") {
              for (const entry of item.namedChildren) {
                const id =
                  entry.childForFieldName("alias") ??
                  entry.childForFieldName("name");
                if (id) bindings.set(id.text, target);
              }
            } else if (item.type === "identifier")
              bindings.set(item.text, target);
            else if (item.type === "namespace_import" && item.lastNamedChild)
              bindings.set(item.lastNamedChild.text, target);
          }
        }
        for (const node of root.descendantsOfType("call_expression")) {
          const fn = node.childForFieldName("function");
          if (!fn) continue;
          if (fn.text === "require" || fn.text === "import") {
            const target = resolve(
              node.childForFieldName("arguments")?.firstNamedChild,
            );
            const id = node.parent?.childForFieldName("name");
            if (target && id?.type === "identifier")
              bindings.set(id.text, target);
          }
          const target = bindings.get(
            fn.childForFieldName("object")?.text ?? fn.text,
          );
          if (target) calls.add(target);
        }
        return {
          path: file,
          lines: source.trimEnd().split("\n").length,
          imports: [...imports],
          calls: [...calls],
        };
      } finally {
        tree.delete();
      }
    });
  } finally {
    parser.delete();
  }
}
