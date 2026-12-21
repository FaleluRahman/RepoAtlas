# Changelog

## 1.2.0

- Replace fixed file counts with size budgets. The web app allows 8 MB per snapshot and the CLI and Action allow 32 MB, with 1 MB per file.
- Index paths once per snapshot, reuse graph data while searching, and resolve unambiguous `@/` imports in JavaScript and TypeScript.
- Explain skipped files, including size restrictions and download failures.
- Upgrade React Flow, Lucide, TypeScript, Node types and Web Tree-sitter. Load compatible grammars from the Repomix bundle.

## 1.1.0

- Generate SVG artifacts on GitHub Actions and export SVG or JSON from local checkouts.
- Explore public repositories in a browser using GitHub Pages and WebAssembly.
- Resolve common Python, Go, Rust, Java and C++ dependencies alongside JavaScript and TypeScript.
- Run language fixtures, CLI checks, production builds and Pages deployment in CI.
- Provide issue forms, a pull request template and contributor instructions.

## 1.0.0

- Initial interactive map for JavaScript and TypeScript, file search, commit history and SVG export.
