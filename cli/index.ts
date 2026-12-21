import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import { resolve, basename } from "node:path";
import { analyze } from "../lib/graph";
import { supported } from "../lib/languages";
import { layout, renderSVG } from "../lib/layout";

async function main(args: string[]) {
  const help =
    "repoatlas [directory] [--mode imports|calls] [--output architecture.svg] [--json]";
  if (args.includes("--help")) return console.log(help);
  let root = "",
    mode = "imports",
    output = "",
    json = false;
  while (args.length) {
    const arg = args.shift()!;
    if (arg === "--mode") mode = args.shift() ?? "";
    else if (arg === "--output" || arg === "-o") {
      output = args.shift() ?? "";
      if (!output) throw Error(help);
    } else if (arg === "--json") json = true;
    else if (!arg.startsWith("-") && !root) root = arg;
    else throw Error(help);
  }
  if (mode !== "imports" && mode !== "calls") throw Error(help);
  root = resolve(root || ".");
  const files: Record<string, string> = Object.create(null);
  let omitted = 0,
    count = 0;
  async function walk(dir: string) {
    const entries = await readdir(resolve(root, dir), { withFileTypes: true });
    for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.name.startsWith(".") || e.isSymbolicLink()) continue;
      const file = dir + e.name;
      if (e.isDirectory()) {
        if (
          ![
            "node_modules",
            "dist",
            "build",
            "out",
            "target",
            "vendor",
            "coverage",
            "__pycache__",
            "venv",
          ].includes(e.name)
        )
          await walk(file + "/");
      } else if (e.isFile() && supported(file)) {
        const path = resolve(root, file);
        if (count >= 250 || (await stat(path)).size > 100000) {
          omitted++;
          continue;
        }
        files[file] = await readFile(path, "utf8");
        count++;
      }
    }
  }
  await walk("");
  if (!count) throw Error("No supported files found.");
  const graph = await analyze(files);
  const content = json
    ? JSON.stringify(graph, null, 2)
    : renderSVG(basename(root), layout(graph, mode), mode);
  if (omitted)
    console.error("Skipped " + omitted + " files due to size or count limits.");
  if (!output && json) return console.log(content);
  const dest = output || "architecture.svg";
  await writeFile(dest, content, { flag: "wx" });
  console.log("Mapped " + count + " files to " + dest);
}
main(process.argv.slice(2)).catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
