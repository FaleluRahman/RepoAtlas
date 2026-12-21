import { build } from "esbuild";
import { mkdir, copyFile, writeFile, readFile } from "node:fs/promises";
const root = JSON.parse(await readFile("package.json", "utf8"));
const dest = "cli/package/";
await mkdir(dest, { recursive: true });
await build({
  entryPoints: ["cli/index.ts"],
  bundle: true,
  platform: "node",
  target: "node20",
  packages: "external",
  outfile: dest + "index.cjs",
  banner: { js: "#!/usr/bin/env node" },
});
for (const file of ["LICENSE", "README.md"]) await copyFile(file, dest + file);
await writeFile(
  dest + "package.json",
  JSON.stringify(
    {
      name: "repoatlas-map",
      version: root.version,
      license: "MIT",
      description: "Generate offline architecture diagrams for seven languages",
      repository: "github:FaleluRahman/RepoAtlas",
      bin: { repoatlas: "index.cjs" },
      engines: { node: ">=20" },
      dependencies: {
        "tree-sitter-wasms": root.dependencies["tree-sitter-wasms"],
        "web-tree-sitter": root.dependencies["web-tree-sitter"],
      },
    },
    null,
    2,
  ),
);
