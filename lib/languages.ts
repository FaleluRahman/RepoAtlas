import type Parser from "web-tree-sitter";
const extensions: Record<string, string> = {
  ts: "typescript",
  mts: "typescript",
  cts: "typescript",
  tsx: "tsx",
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  jsx: "javascript",
  py: "python",
  go: "go",
  rs: "rust",
  java: "java",
  cpp: "cpp",
  cc: "cpp",
  cxx: "cpp",
  hpp: "cpp",
  h: "cpp",
  hh: "cpp",
};
export function language(file: string) {
  return extensions[file.split(".").pop()!.toLowerCase()];
}
export function supported(file: string) {
  return (
    /\./.test(file) &&
    typeof language(file) === "string" &&
    !/\.d\.ts$|\.min\.js$/.test(file)
  );
}
export function relative(file: string, name: string) {
  const parts = file.split("/").slice(0, -1);
  for (const part of name.split("/")) {
    if (part === "..") {
      if (!parts.length) return "";
      parts.pop();
    } else if (part && part !== ".") parts.push(part);
  }
  return parts.join("/");
}

// Match only source declarations, ignoring comments and string literals.
export function dependencies(
  file: string,
  root: Parser.SyntaxNode,
  paths: string[],
  imports: Set<string>,
  bindings: Map<string, string>,
) {
  function add(name: string, alias?: string) {
    if (!name) return;
    const matches = paths.includes(name)
      ? [name]
      : paths.filter((p) => p.endsWith("/" + name));
    if (matches.length !== 1 || matches[0] === file) return;
    imports.add(matches[0]);
    if (alias) bindings.set(alias, matches[0]);
    return matches[0];
  }
  function py(name: string, alias: string) {
    const dots = name.match(/^\.+/)?.[0].length || 0;
    let mod = name.slice(dots).replaceAll(".", "/");
    if (dots) mod = relative(file, "../".repeat(dots - 1) + mod);
    return add(mod + ".py", alias) || add(mod + "/__init__.py", alias);
  }
  for (const n of root.descendantsOfType([
    "import_statement",
    "import_from_statement",
    "import_spec",
    "import_declaration",
    "preproc_include",
    "mod_item",
    "use_declaration",
  ])) {
    const text = n.text.trim();
    if (language(file) === "python") {
      const parts = text.match(/^(?:from\s+([\w.]+)\s+)?import\s+([\s\S]+)/);
      if (!parts) continue;
      for (const entry of parts[2].replace(/[()]/g, "").split(",")) {
        const [symbol, as] = entry.trim().split(/\s+as\s+/);
        if (!symbol) continue;
        const prefix = parts[1] || "";
        const alias = as || symbol.split(".")[0];
        if (
          !py(
            prefix + (prefix && !prefix.endsWith(".") ? "." : "") + symbol,
            alias,
          ) &&
          prefix
        )
          py(prefix, alias);
      }
    } else if (n.type === "import_spec") {
      const mod = text.match(/["']([^"']+)["']/)?.[1];
      if (!mod) continue;
      const alias = text.split('"')[0].trim() || mod.split("/").pop()!;
      for (const p of paths)
        if (
          p.endsWith(".go") &&
          !p.endsWith("_test.go") &&
          p.includes("/") &&
          ("/" + mod).endsWith("/" + p.slice(0, p.lastIndexOf("/")))
        )
          add(p, alias);
    } else if (n.type === "import_declaration") {
      const mod = text
        .replace(/^import\s+(static\s+)?/, "")
        .replace(/;$/, "")
        .replaceAll(".", "/");
      if (mod.endsWith("/*")) {
        for (const p of paths)
          if (
            p.endsWith(".java") &&
            p.slice(0, p.lastIndexOf("/")).endsWith(mod.slice(0, -2))
          )
            add(p, p.split("/").pop()!.slice(0, -5));
      } else if (!add(mod + ".java", mod.split("/").pop()))
        add(mod.slice(0, mod.lastIndexOf("/")) + ".java", mod.split("/").pop());
    } else if (n.type === "preproc_include") {
      const header = text.match(/["<]([^">]+)[">]/)?.[1];
      if (header) add(relative(file, header)) || add(header);
    } else if (n.type === "mod_item" || n.type === "use_declaration") {
      const match = text.match(/\b(?:mod|use)\s+((?:\w+::)*\w+)/);
      if (!match) continue;
      const names = match[1]
        .split("::")
        .filter((s) => !["self", "crate", "super"].includes(s));
      for (let i = names.length; i > 0; i--) {
        const mod = names.slice(0, i).join("/");
        const alias = names[names.length - 1];
        if (add(mod + ".rs", alias) || add(mod + "/mod.rs", alias)) break;
      }
    }
  }
}
