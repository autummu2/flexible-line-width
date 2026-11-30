# Contributing

## Requirements

- Node.js 24 (see `engines` in `package.json`)
- npm (a committed `package-lock.json` is required for reproducible builds)

## Setup

```bash
npm ci
npm run dev        # esbuild watch, writes main.js
```

Point Obsidian at the build output by copying `main.js`, `manifest.json` and `styles.css` into
`<vault>/.obsidian/plugins/flexible-line-width/`, or use:

```bash
OBSIDIAN_VAULT=/path/to/vault npm run deploy
```

`deploy` never overwrites `data.json`.

## Checks

```bash
npm run lint        # ESLint, including eslint-plugin-obsidianmd
npm run typecheck   # tsc --noEmit
npm test            # Vitest
npm run check       # all of the above, coverage, production build and release metadata checks
```

The test suite uses the `threads` pool so it also runs in environments that forbid spawning
child processes. Coverage thresholds live in `vitest.config.ts`.

## Pull requests

- Keep changes focused; update `CHANGELOG.md` for user-visible changes.
- Add or update tests for logic changes (`src/width.ts`, `src/resolution.ts`, `src/device-store.ts`).
- Do not commit `main.js`, `data.json`, `node_modules` or local vault paths.
- Avoid `innerHTML` and `document.createElement`; use Obsidian's element helpers
  (`createEl`, `createDiv`, `createSpan`).
- Use `window.setTimeout` / `window.clearTimeout` so pop-out windows keep working.

## Release

1. Bump the version in `manifest.json`, `package.json` and `versions.json`.
2. Update `CHANGELOG.md`.
3. Run `npm run check`.
4. Commit, push to `main`, then create a tag that exactly matches the manifest version
   (for example `1.2.0`, without a `v` prefix).
5. The `release.yml` workflow builds the plugin, attests the assets and creates the GitHub release.

## License

The project is licensed under GPL-3.0-only. By contributing you agree that your contribution is
distributed under the same license.
