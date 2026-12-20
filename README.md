# RepoAtlas

Explore how files in a public JavaScript or TypeScript project fit together. Follow imports, find modules that call one another, and save a diagram of a specific commit.

![RepoAtlas showing the storefront demo, file explorer and revision timeline](preview.png)

## Quick start

Use Node.js 22 or 24 with npm. In the directory containing package.json, run

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). No API key, database, or environment file is required. Stop the server with Ctrl+C.

## Try it

1. The included storefront demo runs without GitHub access. Click **checkout.ts** to see which modules depend on it. Click the canvas to clear the selection.
2. Switch between **Imports** and **Calls**. Arrows run from the importing or calling file to its dependency. Pan by dragging the background. Zoom with the wheel or use the fit button.
3. Pick an older commit in the footer. The demo has three sample snapshots. The oldest one predates mail and caching.
4. Paste a public URL such as `https://github.com/sindresorhus/is` or enter `owner/repository`. Choose **Analyze**. Search for a path in the explorer, select a file, then follow **View source** to GitHub.
5. Choose **Export SVG** for a vector diagram of the full current graph. Commit and view are included. Add the SVG to your repository and reference it in Markdown with `![Architecture](repoatlas-imports.svg)`.

## How it works

- **app/api/map/route.ts** requests up to ten recent default branch commits from GitHub. It compares file hashes with the next older snapshot in that list. On merge histories this may differ from a first-parent diff. The oldest displayed commit has no comparison. Renames appear as a removal and an addition.
- **lib/graph.ts** parses downloaded text with Tree-sitter WebAssembly grammars. It resolves relative imports, re-exports, literal dynamic imports and common require expressions. Source files are never executed.
- **lib/layout.ts** groups files into columns based on reachability, handles cycles, and builds the SVG. **app/page.tsx** renders the interactive React Flow canvas. **lib/demo.ts** supplies illustrative data for the offline demo.

## Scope and limits

The server reads up to 80 eligible files per snapshot, prioritizing src and shallow paths. Each file must be at most 100,000 bytes. It skips common build directories, dependencies, symlinks, .d.ts and .min.js files. A partial map warning indicates omitted files or a truncated tree. Only links between loaded files appear. External dependencies, workspace package names and tsconfig aliases are outside the resolver.

Calls are static estimates at file level. RepoAtlas matches imported identifiers and simple member calls. Shadowing can produce false positives. Callbacks, JSX rendering, indirect dispatch and runtime order may be missing. Use this view to navigate code, not to measure execution.

Live analysis needs access to api.github.com and raw.githubusercontent.com. GitHub limits unauthenticated requests by IP. If limited, wait before retrying or use the demo. Large repositories may load slowly. For a public deployment, add request throttling to protect the shared GitHub quota.

## Development

Run the parser and layout tests with `npm test`. For a local production run, stop the development server and use

```sh
npm run build
npm start
```

The application uses the Next.js App Router and requires a Node.js server. A static GitHub Pages deployment cannot run the analysis endpoint.

## Contributing

Include a small example repository or source fixture for resolver changes and add a regression test in tests/graph.test.ts. Run the tests and production build before opening a pull request.

## License

[MIT](LICENSE) · RepoAtlas contributors
