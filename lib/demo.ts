import type { Snapshot } from "./model";

const commits = [
  ["e93da21", "Add a cache for product lookups", "2026-04-18"],
  ["b4c98ad", "Send order confirmations", "2026-04-12"],
  ["7a02fac", "Create storefront API", "2026-04-03"],
];

export function demo(index: number): Snapshot {
  const modules = [
    ["src/server.ts", 86, 1, 2],
    ["src/routes/catalog.ts", 124, 3, 4],
    ["src/routes/orders.ts", 167, 4, 5],
    ["src/core/products.ts", 214, 6, 8],
    ["src/core/session.ts", 93, 6],
    ["src/core/checkout.ts", 181, 6, 7],
    ["src/data/store.ts", 142],
    ["src/services/mail.ts", 78],
    ["src/data/cache.ts", 61],
  ] as [string, number, ...number[]][];
  const size = 9 - index;
  return {
    repo: "atlas/storefront",
    index,
    warnings: [],
    removed: [],
    commits: commits.map(([sha, title, date]) => ({ sha, title, date })),
    modules: modules.slice(0, size).map(([path, lines, ...links], i) => {
      const imports = links.filter((n) => n < size).map((n) => modules[n][0]);
      return {
        path,
        lines,
        imports,
        calls: i === 2 ? imports.slice(1) : imports,
      };
    }),
    changes:
      index === 2
        ? {}
        : {
            [modules[size - 1][0]]: "Added",
            [modules[index ? 5 : 3][0]]: "Modified",
          },
  };
}
