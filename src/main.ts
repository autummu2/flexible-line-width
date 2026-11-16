import { MarkdownView, Notice, Platform, Plugin } from 'obsidian';
import type { TFile, WorkspaceLeaf } from 'obsidian';
import { DeviceStore } from './device-store';
import { applyWidthVars, clearWidthVars, themeUsesLineWidth } from './css';
import { t } from './i18n';
import { WidthPanel } from './panel';
import {
  findDefaultKey,
  findDeviceKey,
  resolveWidth as resolveWidthFromEntry,
} from './resolution';
import { FlexibleLineWidthSettingTab } from './settings-tab';
import {
  DEFAULT_WIDTH,
  UNIT_CONFIG,
  clamp,
  isUnit,
  isWidthMap,
  normalizeWidth,
  round,
  serializeWidth,
  widthToCss,
} from './width';
import type {
  DeviceProfile,
  KeyValueStorage,
  PluginSettings,
  ResolvedWidth,
  Scope,
  Width,
} from './types';

export const DEFAULT_SETTINGS: PluginSettings = {
  globalWidth: null,
  lastUnit: 'px',
  frontmatterKey: 'line-width',
  enableNoteOverride: true,
  enableDeviceWidth: true,
  showStatusBar: true,
};

function browserStorage(): KeyValueStorage {
  return {
    getItem(key) {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    setItem(key, value) {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        // localStorage can be unavailable; only per-device values are affected.
      }
    },
  };
}

export default class FlexibleLineWidth extends Plugin {
  settings: PluginSettings = { ...DEFAULT_SETTINGS };
  device: DeviceProfile = { id: '', label: '', width: null, scale: 1 };

  private store!: DeviceStore;
  private panel!: WidthPanel;
  private statusEl: HTMLElement | null = null;
  private statusValueEl: HTMLElement | null = null;
  private themeVars: boolean | null = null;
  private refreshTimer: number | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.store = new DeviceStore(browserStorage(), this.vaultName());
    this.device = this.store.load(Platform.isMobile);

    this.panel = new WidthPanel(this);
    this.addSettingTab(new FlexibleLineWidthSettingTab(this.app, this));

    this.buildStatusBar();
    this.addRibbonIcon('sliders-horizontal', t('command.openPanel'), () => this.panel.toggle());
    this.registerCommands();

    this.app.workspace.onLayoutReady(() => this.refresh());

    this.registerEvent(this.app.workspace.on('file-open', () => this.refresh()));
    this.registerEvent(this.app.workspace.on('active-leaf-change', () => this.refresh()));
    this.registerEvent(this.app.workspace.on('layout-change', () => this.refresh()));
    this.registerEvent(this.app.metadataCache.on('changed', () => this.refresh()));
    this.registerEvent(
      this.app.workspace.on('css-change', () => {
        this.themeVars = null;
        this.refresh();
      })
    );
    this.registerDomEvent(window, 'resize', () => {
      if (this.refreshTimer !== null) window.clearTimeout(this.refreshTimer);
      this.refreshTimer = window.setTimeout(() => {
        this.refreshTimer = null;
        this.refresh();
      }, 120);
    });
  }

  onunload(): void {
    this.panel.close();
    for (const leaf of this.app.workspace.getLeavesOfType('markdown')) {
      clearWidthVars(leaf.view.containerEl);
    }
    if (this.refreshTimer !== null) window.clearTimeout(this.refreshTimer);
    this.store.save(this.device);
  }

  /* ------------------------------- settings ------------------------------- */

  async loadSettings(): Promise<void> {
    const raw = ((await this.loadData()) ?? {}) as Record<string, unknown>;
    const settings: PluginSettings = { ...DEFAULT_SETTINGS };
    settings.globalWidth = normalizeWidth(raw.globalWidth);
    if (isUnit(raw.lastUnit)) settings.lastUnit = raw.lastUnit;
    if (typeof raw.frontmatterKey === 'string' && raw.frontmatterKey.trim()) {
      settings.frontmatterKey = raw.frontmatterKey.trim();
    }
    if (typeof raw.enableNoteOverride === 'boolean') {
      settings.enableNoteOverride = raw.enableNoteOverride;
    }
    if (typeof raw.enableDeviceWidth === 'boolean') {
      settings.enableDeviceWidth = raw.enableDeviceWidth;
    }
    if (typeof raw.showStatusBar === 'boolean') settings.showStatusBar = raw.showStatusBar;
    this.settings = settings;
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  saveDevice(): void {
    this.store.save(this.device);
  }

  private vaultName(): string {
    try {
      return this.app.vault.getName() || 'vault';
    } catch {
      return 'vault';
    }
  }

  /* ------------------------------- geometry ------------------------------ */

  rootFontSize(): number {
    const size = Number.parseFloat(getComputedStyle(activeDocument.body).fontSize);
    return Number.isFinite(size) && size > 0 ? size : 16;
  }

  getActiveMarkdownLeaf(): WorkspaceLeaf | null {
    return this.app.workspace.getActiveViewOfType(MarkdownView)?.leaf ?? null;
  }

  measurePaneWidth(leaf: WorkspaceLeaf | null): number {
    if (!leaf) return 900;
    const view = leaf.view;
    const target = view instanceof MarkdownView ? view.contentEl : view.containerEl;
    const width = target ? target.getBoundingClientRect().width : 0;
    return width > 1 ? Math.round(width) : 900;
  }

  /** Used as the slider start value when the note has no explicit width. */
  measureCurrentWidth(leaf: WorkspaceLeaf | null): Width {
    const el = leaf?.view.containerEl;
    if (!el) return { ...DEFAULT_WIDTH };
    const selectors = [
      '.cm-line',
      '.markdown-preview-sizer > div',
      '.cm-sizer',
      '.markdown-preview-sizer',
    ];
    for (const selector of selectors) {
      const target = el.querySelector(selector);
      const width = target ? target.getBoundingClientRect().width : 0;
      if (width > 1) {
        return { value: clamp(Math.round(width), 200, 3000), unit: 'px' };
      }
    }
    return {
      value: clamp(Math.round(this.measurePaneWidth(leaf) * 0.6), 200, 3000),
      unit: 'px',
    };
  }

  deviceScale(): number {
    return this.device.scale;
  }

  /* ------------------------------- resolution ---------------------------- */

  resolveWidth(file: TFile | null): ResolvedWidth | null {
    const cache = file ? this.app.metadataCache.getFileCache(file) : null;
    const frontmatter: Record<string, unknown> | undefined = cache?.frontmatter;
    return resolveWidthFromEntry({
      noteRaw: frontmatter?.[this.settings.frontmatterKey],
      device: this.device,
      settings: this.settings,
    });
  }

  private themeUsesLineWidthVars(): boolean {
    if (this.themeVars === null) this.themeVars = themeUsesLineWidth();
    return this.themeVars;
  }

  applyCss(el: HTMLElement, css: string): void {
    applyWidthVars(el, css, this.themeUsesLineWidthVars());
  }

  private applyToLeaf(leaf: WorkspaceLeaf): void {
    if (!(leaf.view instanceof MarkdownView)) return;
    const resolved = this.resolveWidth(leaf.view.file);
    if (!resolved) {
      clearWidthVars(leaf.view.containerEl);
      return;
    }
    this.applyCss(
      leaf.view.containerEl,
      widthToCss(resolved.width, this.measurePaneWidth(leaf))
    );
  }

  refresh(): void {
    for (const leaf of this.app.workspace.getLeavesOfType('markdown')) {
      this.applyToLeaf(leaf);
    }
    this.updateStatus();
  }

  /* ------------------------------- persistence --------------------------- */

  async persistWidth(scope: Scope, width: Width, file: TFile | null): Promise<boolean> {
    const normalized = normalizeWidth(width);
    if (!normalized) return false;

    if (scope === 'note' || scope === 'note-device') {
      if (!file) {
        new Notice(t('notice.noNote'));
        return false;
      }
      try {
        await this.app.fileManager.processFrontMatter(file, (frontmatter) => {
          const fm = frontmatter as Record<string, unknown>;
          const key = this.settings.frontmatterKey;
          const current = fm[key];
          const serialized = serializeWidth(normalized);

          if (scope === 'note') {
            if (isWidthMap(current)) {
              const map = { ...current };
              map[findDefaultKey(map) ?? 'default'] = serialized;
              fm[key] = map;
            } else {
              fm[key] = serialized;
            }
            return;
          }

          let map: Record<string, unknown>;
          if (isWidthMap(current)) {
            map = { ...current };
          } else {
            const direct = normalizeWidth(current);
            map = direct ? { default: serializeWidth(direct) } : {};
          }
          map[this.device.label] = serialized;
          fm[key] = map;
        });
      } catch (error) {
        console.error('[flexible-line-width] Could not write the note property', error);
        new Notice(
          t('notice.writeFailed', {
            error: error instanceof Error ? error.message : String(error),
          })
        );
        return false;
      }
    } else if (scope === 'device') {
      this.device.width = normalized;
      this.saveDevice();
    } else {
      this.settings.globalWidth = normalized;
      await this.saveSettings();
    }

    this.settings.lastUnit = normalized.unit;
    await this.saveSettings();
    this.refresh();
    return true;
  }

  async clearScope(scope: Scope, file: TFile | null): Promise<boolean> {
    if (scope === 'note' || scope === 'note-device') {
      if (!file) return false;
      let cleared = true;
      try {
        await this.app.fileManager.processFrontMatter(file, (frontmatter) => {
          const fm = frontmatter as Record<string, unknown>;
          const key = this.settings.frontmatterKey;
          const current = fm[key];

          if (scope === 'note') {
            delete fm[key];
            return;
          }
          if (!isWidthMap(current)) {
            cleared = false;
            return;
          }
          const deviceKey = findDeviceKey(current, this.device.label);
          if (!deviceKey) {
            cleared = false;
            return;
          }
          const map = { ...current };
          delete map[deviceKey];
          if (Object.keys(map).length === 0) delete fm[key];
          else fm[key] = map;
        });
      } catch (error) {
        console.error('[flexible-line-width] Could not clear the note property', error);
        new Notice(t('notice.clearFailed'));
        return false;
      }
      if (!cleared) new Notice(t('notice.noDeviceOverride'));
    } else if (scope === 'device') {
      this.device.width = null;
      this.saveDevice();
    } else {
      this.settings.globalWidth = null;
      await this.saveSettings();
    }

    this.refresh();
    return true;
  }

  /* ------------------------------- status bar ---------------------------- */

  private buildStatusBar(): void {
    if (!this.settings.showStatusBar || Platform.isMobile) return;
    const el = this.addStatusBarItem();
    el.classList.add('euw-status');
    el.setAttribute('aria-label', t('status.label'));
    el.createSpan({ cls: 'euw-status-icon', text: '↔' });
    this.statusValueEl = el.createSpan({ cls: 'euw-status-value', text: '—' });
    this.statusEl = el;
    this.registerDomEvent(el, 'click', () => this.panel.toggle(el));
    this.updateStatus();
  }

  rebuildStatusBar(): void {
    this.statusEl?.remove();
    this.statusEl = null;
    this.statusValueEl = null;
    this.buildStatusBar();
  }

  updateStatus(): void {
    if (!this.statusValueEl || !this.statusEl) return;
    const leaf = this.getActiveMarkdownLeaf();
    const view = leaf?.view;
    const file = view instanceof MarkdownView ? view.file : null;
    const resolved = file ? this.resolveWidth(file) : null;

    if (!resolved) {
      this.statusValueEl.setText(t('status.default'));
      this.statusEl.title = t('status.none');
      return;
    }

    const css = widthToCss(resolved.width, this.measurePaneWidth(leaf));
    const extra =
      resolved.scale !== 1
        ? ` (${resolved.base.value}${resolved.base.unit} × ${resolved.scale})`
        : '';
    this.statusValueEl.setText(css);
    this.statusEl.title = t('status.tooltip', {
      value: css,
      extra,
      source: t(
        resolved.source === 'note-device'
          ? 'source.noteDevice'
          : resolved.source === 'note'
          ? 'source.note'
          : resolved.source === 'device'
          ? 'source.device'
          : 'source.global'
      ),
    });
  }

  /* ------------------------------- commands ------------------------------ */

  private registerCommands(): void {
    this.addCommand({
      id: 'open-panel',
      name: t('command.openPanel'),
      callback: () => this.panel.toggle(),
    });

    this.addCommand({
      id: 'note-width-increase',
      name: t('command.increase'),
      callback: () => {
        void this.nudgeWidth(1);
      },
    });

    this.addCommand({
      id: 'note-width-decrease',
      name: t('command.decrease'),
      callback: () => {
        void this.nudgeWidth(-1);
      },
    });

    this.addCommand({
      id: 'clear-note-width',
      name: t('command.clearNote'),
      callback: () => {
        void this.clearActive('note', 'notice.noteCleared');
      },
    });

    this.addCommand({
      id: 'clear-note-device-width',
      name: t('command.clearNoteDevice'),
      callback: () => {
        void this.clearActive('note-device', 'notice.noteDeviceCleared');
      },
    });

    this.addCommand({
      id: 'clear-device-width',
      name: t('command.clearDevice'),
      callback: () => {
        void this.clearActive('device', 'notice.deviceCleared');
      },
    });

    this.addCommand({
      id: 'clear-global-width',
      name: t('command.clearGlobal'),
      callback: () => {
        void this.clearActive('global', 'notice.globalCleared');
      },
    });
  }

  private activeFile(): TFile | null {
    const leaf = this.getActiveMarkdownLeaf();
    const view = leaf?.view;
    return view instanceof MarkdownView ? view.file : null;
  }

  private async clearActive(
    scope: Scope,
    message: 'notice.noteCleared' | 'notice.noteDeviceCleared' | 'notice.deviceCleared' | 'notice.globalCleared'
  ): Promise<void> {
    const file = this.activeFile();
    if ((scope === 'note' || scope === 'note-device') && !file) {
      new Notice(t('notice.noNote'));
      return;
    }
    await this.clearScope(scope, file);
    new Notice(t(message));
  }

  private async nudgeWidth(direction: number): Promise<void> {
    const leaf = this.getActiveMarkdownLeaf();
    const file = this.activeFile();
    if (!file) {
      new Notice(t('notice.noNote'));
      return;
    }

    const resolved = this.resolveWidth(file);
    const scope: Scope = resolved?.source ?? 'device';
    const base = resolved?.base ?? this.measureCurrentWidth(leaf);
    const config = UNIT_CONFIG[base.unit];
    const visualStep = base.unit === 'px' ? 20 : base.unit === '%' ? 2 : 1;
    const factor = resolved?.scale ?? 1;
    const step = round(visualStep / factor, 1);
    const next: Width = {
      value: clamp(round(base.value + direction * step, 1), config.min, config.max),
      unit: base.unit,
    };
    await this.persistWidth(scope, next, file);
  }
}
