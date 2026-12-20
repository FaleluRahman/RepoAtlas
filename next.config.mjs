export default {
  serverExternalPackages: ["web-tree-sitter"],
  outputFileTracingIncludes: {
    "/api/map": [
      "./node_modules/tree-sitter-wasms/out/tree-sitter-{typescript,tsx,javascript}.wasm",
    ],
  },
};
