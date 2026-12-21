const pages = process.env.NEXT_PUBLIC_PAGES === "1";
export default {
  ...(pages
    ? { output: "export", basePath: "/RepoAtlas", pageExtensions: ["tsx", "jsx"] }
    : {}),
  serverExternalPackages: ["web-tree-sitter", "tree-sitter-wasms"],
  outputFileTracingIncludes: {
    "/api/map": ["./node_modules/tree-sitter-wasms/out/tree-sitter-*.wasm"],
  },
};
