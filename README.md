# RepoAtlas

[**Open the live explorer**](https://falelurahman.github.io/RepoAtlas/) · [Download the CLI](https://github.com/FaleluRahman/RepoAtlas/releases/latest) · [Contribute](CONTRIBUTING.md)

[![Build and deploy](https://github.com/FaleluRahman/RepoAtlas/actions/workflows/ci.yml/badge.svg)](https://github.com/FaleluRahman/RepoAtlas/actions/workflows/ci.yml)
[![Architecture](https://github.com/FaleluRahman/RepoAtlas/actions/workflows/atlas.yml/badge.svg)](https://github.com/FaleluRahman/RepoAtlas/actions/workflows/atlas.yml)
[![MIT](https://img.shields.io/badge/license-MIT-6544db)](LICENSE)

Explore dependencies in **JavaScript, TypeScript, Python, Go, Rust, Java and C++**. Generate diagrams in GitHub Actions, inspect a local checkout offline, or compare snapshots of a public repository in your browser.

![The storefront demo with file explorer, architecture graph and revision history](preview.png)

## Explore a public repository

Open the [demo](https://falelurahman.github.io/RepoAtlas/), paste `FaleluRahman/RepoAtlas` and choose **Analyze**. Select a file to see incoming and outgoing links. The **Change impact** section lists every module that depends on it, directly or through other files, with the shortest number of steps. Arrows point toward dependencies. Choose a commit in the footer to see what changed, then export an SVG for your README.

The Pages site downloads source directly from GitHub and parses it in your browser. It needs no sign-in or API key. The bundled storefront demo works without contacting GitHub.

## Generate a diagram on every push

Save this as `.github/workflows/architecture.yml` in your project.

```yaml
name: Map my project
on: [push, pull_request, workflow_dispatch]
permissions:
  contents: read
jobs:
  map:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: FaleluRahman/RepoAtlas@v1.2.0
        id: atlas
        with:
          mode: imports
          artifact: repoatlas
```

Open the workflow run and download **repoatlas** from Artifacts. Each run creates a fresh SVG without committing to your branch. Subsequent steps can read `${{ steps.atlas.outputs.diagram }}`. Use `mode: calls` for inferred call edges. Give each invocation a unique artifact name if using the action multiple times in one run.

## Run the CLI locally

With Node.js 22 and npm, install the release tarball once. Run these commands from the project you want to inspect.

```sh
npm install -g https://github.com/FaleluRahman/RepoAtlas/releases/download/v1.2.0/repoatlas-map-1.2.0.tgz
repoatlas . --output architecture.svg
repoatlas src --mode calls --output calls.svg
repoatlas . --json > modules.json
```

The CLI reads local source without running it or uploading it. Choose a fresh output path each time. JSON contains file paths, line counts, imports and calls.

## What the map covers

| Language | Local dependencies |
| --- | --- |
| JavaScript and TypeScript | Relative imports, re-exports, literal require, dynamic import and unambiguous `@/` paths under the root or src |
| Python | Dotted and relative imports, aliases and package initializers |
| Go | Imported packages matched by directory suffix, excluding test targets |
| Rust | Simple mod and use declarations |
| Java | Explicit class imports and basic wildcard imports |
| C++ | Local include paths and unique header suffixes |

Tree-sitter parses source syntax. Edges are estimates. Complex aliases, generated files, build flags, indirect calls and ambiguous names may lead to missing or inaccurate links. Calls work best for directly imported identifiers. C++ headers contribute include edges only. Diagrams do not capture runtime order.

- The browser and Next.js API have no fixed file count limit. Each snapshot can include up to 8 MB of source, with a maximum of 1 MB per file. The explorer shows up to ten recent commits. The CLI and Action have no fixed file count limit and process up to 32 MB total, 1 MB per file. Only loaded files can be linked.
- History compares neighboring snapshots in GitHub's commit list. Merges can differ from first-parent diffs. Renames appear as additions and removals. The oldest snapshot has no comparison.
- GitHub rate limits may temporarily interrupt imports. Use the CLI for larger projects, private checkouts or offline analysis.

## Develop and deploy

### Daily cloud maintenance

The [daily workflow](.github/workflows/daily.yml) runs at 03:30 UTC (9:00 AM India time) on GitHub hosted runners, even when a laptop is off. It checks the dependency audit, tests, production and Pages builds, the CLI on 120 files, and the live demo. GitHub may delay scheduled workflows during busy periods.

To enable a daily Codex feature proposal, add an OpenAI API key as the repository Actions secret `OPENAI_API_KEY`, then add the repository Actions variable `DAILY_CODEX_ENABLED` with value `true`. The Codex job starts only after maintenance passes. It pushes any changes to a review branch named `codex/daily-...` and uploads an artifact. The branch name appears in the workflow summary. API usage is billed to the key's OpenAI project. The local Codex desktop schedule is separate and requires the laptop to be on.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The standard Next.js app uses its own Node.js route to retrieve and parse public source. Run `npm test` for fixtures, `npm run build` then `npm start` for production, and `npm run build:cli` to generate the npm package under cli/package.

For GitHub Pages, `npm run build:pages` exports the browser version to out/ using /RepoAtlas as its base path. The deployment workflow runs after tests and builds succeed on main. For a different repository name, update the base path in next.config.mjs and lib/browser.ts.

See [contribution guidelines](CONTRIBUTING.md) and the [changelog](CHANGELOG.md).

## License

[MIT](LICENSE) · RepoAtlas contributors
