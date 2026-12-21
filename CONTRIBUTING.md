# Contributing to RepoAtlas

Try the [demo](https://falelurahman.github.io/RepoAtlas/), then check existing issues for the language or feature you want to improve. For a bug, include a minimal public example and the arrow you expected to see. Remove credentials and private code.

## Local development

Fork and clone the repository. Use Node 22 with npm, run `npm ci`, then `npm run dev`. Open http://localhost:3000.

- Import resolution lives in lib/languages.ts and lib/parse.ts. Add small fixtures to tests/languages.test.ts. Check ambiguous paths and false positives as well as the happy path.
- The CLI and browser use lib/layout.ts for SVG. Escape file labels and keep diagrams self-contained.
- The Pages build runs without a backend. Keep server-only modules out of lib/browser.ts.

Before opening a pull request, run `npm test`, `npm run build:cli`, `npm run build` and `npm run build:pages`. Include a screenshot for a UI change. Keep generated output out of Git. Contributions are licensed under MIT.
