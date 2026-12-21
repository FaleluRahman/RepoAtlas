import type { Parser, Language, Node } from "web-tree-sitter";
import type { Module } from "./model";
import { language, dependencies, relative, indexPaths } from "./languages";
export function createAnalyzer(
  ParserClass: typeof Parser,
  load: (name: string) => Promise<Language>,
) {
  const grammars = new Map<string, Promise<Language>>();
  return async function analyze(
    files: Record<string, string>,
  ): Promise<Module[]> {
    const paths = Object.keys(files);
    const index = indexPaths(paths);
    const languages = new Map<string, Language>();
    for (const name of new Set(paths.map(language))) {
      if (!grammars.has(name)) grammars.set(name, load(name));
      languages.set(name, await grammars.get(name)!);
    }
    const parser = new ParserClass();
    try {
      return Object.entries(files).map(([file, source]) => {
        parser.setLanguage(languages.get(language(file))!);
        const tree = parser.parse(source);
        if (!tree) throw Error("Unable to parse " + file);
        try {
          const imports = new Set<string>(),
            calls = new Set<string>();
          const bindings = new Map<string, string>();
          function resolve(spec?: Node | null) {
            if (spec?.type !== "string") return;
            const name = spec.text.slice(1, -1);
            const alias = name.startsWith("@/");
            if (!alias && !name.startsWith(".")) return;
            const base = alias ? name.slice(2) : relative(file, name);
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
            const rootMatch = candidates.find((p) => Object.hasOwn(files, p));
            const srcMatch = alias
              ? candidates
                  .map((p) => "src/" + p)
                  .find((p) => Object.hasOwn(files, p))
              : undefined;
            if (rootMatch && srcMatch) return;
            const target = rootMatch ?? srcMatch;
            if (target && target !== file) {
              imports.add(target);
              return target;
            }
          }
          const root = tree.rootNode;
          if (!/\.[cm]?[jt]sx?$/i.test(file))
            dependencies(file, root, index, imports, bindings);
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
          for (const node of root.descendantsOfType([
            "call_expression",
            "call",
            "method_invocation",
          ])) {
            const fn =
              node.childForFieldName("function") ??
              node.childForFieldName("object") ??
              node.childForFieldName("name");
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
              fn.childForFieldName("object")?.text ??
                fn.childForFieldName("operand")?.text ??
                fn.text,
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
  };
}
