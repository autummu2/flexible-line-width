# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [1.2.1] - 2026-11-30

### Changed

- Device settings now use Obsidian's vault-scoped local storage (`app.loadLocalStorage` /
  `app.saveLocalStorage`) instead of `window.localStorage`. Device defaults are re-created on the
  first launch after upgrading, so set the device name, default width and scale once more.
- Minimal's table drag padding is zeroed through `--table-drag-padding` / `--table-drag-space`
  instead of an `!important` override, so tables still match the text column exactly.

### Fixed

- Removed the `!important` and `:has` rules from `styles.css`, and moved the width panel's maximum
  width to a CSS custom property, addressing the Community review findings.

## [1.2.0] - 2026-11-16

### Added

- Declarative settings tab (`getSettingDefinitions`) for Obsidian 1.13+, so settings are searchable.
- Per-device width scale and per-device note overrides (`line-width: { default: 800, phone: 92% }`).
- English and Chinese UI, chosen from the Obsidian language.
- Vitest coverage, ESLint with `eslint-plugin-obsidianmd`, CI and release workflows, release checks.

### Changed

- TypeScript sources bundled with esbuild; `main.js` is generated and no longer committed.
- Relicensed from MIT to GPL-3.0-only.
- `minAppVersion` raised to 1.13.0.
- All DOM is built with Obsidian element helpers; timers use `window.setTimeout`.

### Fixed

- Tables, images, charts and iframes now follow the configured width (Minimal derives their width
  on `body`, which previously kept them at the old size).
- Table width matches the text column exactly instead of being 16 px wider.
- A UTF-8 BOM in `manifest.json` could make Obsidian drop the plugin from the installed list.

## [1.1.0]

### Added

- Device scale, per-device note overrides and the extra panel scopes.

## [1.0.2]

### Fixed

- Table width now equals the text column width.

## [1.0.1]

### Fixed

- Table and image widths follow the configured line width.

## [1.0.0]

### Added

- Initial release: global, per-device and per-note line width with a panel and commands.
