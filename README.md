# Flexible Line Width

Adjust the editor line width of Obsidian per note, per device and globally, in `px`, `%` or `rem`.

Obsidian ships a single "Readable line length" toggle; themes such as Minimal hard-code their own
width. This plugin adds a slider that works for the **editor and reading view**, follows the
**per-pane** width, and lets the same note use a different width on your phone than on your desktop.

## Features

- **Three scopes**: a global default, a default per device, and a width per note.
- **Per device**: same note, different width on desktop and phone (device scale + per-device overrides).
- **Units**: pixels, percentage of the pane, or `rem`.
- **Works with themes**: recomputes the variables Minimal and other themes derive from `--line-width`
  (tables, images, charts, iframes), so those follow the text column instead of staying at their old width.
- **Editor and reading view**, including split panes and PDF export.
- **Mobile supported** (`isDesktopOnly: false`).

## Requirements

- Obsidian **1.13.1** or newer (the settings tab uses the declarative settings API).
- No account, no subscription, no payment.

## Install

Until the plugin is listed in the community catalog, install it manually:

1. Download `main.js`, `manifest.json` and `styles.css` from the latest release.
2. Put them in `<your vault>/.obsidian/plugins/flexible-line-width/`.
3. Reload Obsidian and enable **Flexible Line Width** in Settings → Community plugins.

## Usage

Open the panel from the status bar item (`↔`), the ribbon icon, or the command palette
(“Open line width panel”). Pick a width, choose where to save it, then press **Apply**:

| Scope | Stored in | Syncs with the vault |
| --- | --- | --- |
| Note · all devices | `line-width` frontmatter | yes |
| Note · this device | `line-width.<device name>` in frontmatter | yes |
| Device default | Obsidian's local storage for this vault (this device) | no |
| Global default | plugin `data.json` | yes |

Resolution order: note (this device) › note default/scalar › device default › global default ›
Obsidian default.

### Note frontmatter

```yaml
---
line-width: 760
---
```

```yaml
---
line-width: 62%          # percentage of the pane
line-width: 45rem        # relative to the text size
---
```

Per-device overrides:

```yaml
---
line-width:
  default: 800           # other devices, multiplied by their device scale
  phone: 92%             # this device only, absolute
---
```

### Per-device scale

Each device has a **width scale** (0.2–2). Base widths in `px`/`rem` are multiplied by it, so a
single value in the note adapts to every screen; percentages are never scaled. Phones usually
work well around 0.4–0.5.

## Privacy and data

- **No network requests.** The plugin never contacts the internet, any server, or the author.
- **No telemetry, analytics or ads.**
- **No accounts, API keys or tokens.** Nothing to store, nothing to leak.
- **No access outside the vault.** Only the active vault is read.
- **No vault enumeration.** The plugin only touches markdown views that Obsidian already has open
  (plus the note property of the note you explicitly change).
- **Note changes are explicit.** Nothing is written to a note until you press **Apply**; only the
  `line-width` property is added or removed, via `FileManager.processFrontMatter`.
- **Where data lives**: per-note values in the note's frontmatter; the global default in the
  plugin's `data.json` inside the vault; device name, device default and scale in Obsidian's
  vault-scoped local storage on that device (`app.loadLocalStorage` / `app.saveLocalStorage`, not synced).
- **Bulk operations**: none. The plugin never rewrites all notes.

## Development

```bash
npm ci
npm run dev      # esbuild watch
npm run check    # lint + typecheck + tests with coverage + production build
```

Deploy a local build without touching user data:

```bash
OBSIDIAN_VAULT=/path/to/vault npm run build && OBSIDIAN_VAULT=/path/to/vault npm run deploy
```

`npm run deploy` copies `main.js`, `manifest.json` and `styles.css` only; it never overwrites
`data.json`.

## 中文说明

按 **笔记**、**设备**、**全局** 分层调节 Obsidian 编辑与阅读视图的行宽，支持 `px` / `%` / `rem`。

- **三个范围**：笔记（所有设备）、笔记（仅本机）、本机默认、全局默认。
- **多设备**：同一个笔记可在手机上比桌面窄；每台设备有独立的行宽系数（0.2–2），
  基准 `px` / `rem` 会乘以该系数，`%` 不缩放。
- **主题兼容**：同时重算 Minimal 等主题从 `--line-width` 派生的表格、图片、图表宽度，
  表格宽度与正文严格一致。
- **安装**：将 `main.js`、`manifest.json`、`styles.css` 放入
  `<库>/.obsidian/plugins/flexible-line-width/`，重启 Obsidian 后在第三方插件里启用。

笔记属性示例：

```yaml
line-width: 760
```

```yaml
line-width: 62%
```

```yaml
line-width:
  default: 800
  手机: 92%
```

优先级：笔记属性（本机）› 笔记 default / 标量 › 本机默认 › 全局默认 › Obsidian 默认。

隐私：插件**不联网、无遥测、无账号、无 API Key**，只读写当前库内、由你主动应用的行宽属性；
不会枚举全库笔记。

## License

GPL-3.0-only. See [LICENSE](LICENSE) for the full text.
