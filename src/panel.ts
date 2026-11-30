import { MarkdownView, Notice } from 'obsidian';
import type { TFile, WorkspaceLeaf } from 'obsidian';
import { t } from './i18n';
import type { MessageKey } from './i18n';
import { WidthControl } from './width-control';
import { widthToCss } from './width';
import { storedWidthFor } from './resolution';
import type { DeviceProfile, PluginSettings, ResolvedWidth, Scope, Width } from './types';

export interface PanelHost {
  settings: PluginSettings;
  device: DeviceProfile;
  deviceScale(): number;
  rootFontSize(): number;
  getActiveMarkdownLeaf(): WorkspaceLeaf | null;
  measurePaneWidth(leaf: WorkspaceLeaf | null): number;
  measureCurrentWidth(leaf: WorkspaceLeaf | null): Width;
  resolveWidth(file: TFile | null): ResolvedWidth | null;
  applyCss(el: HTMLElement, css: string): void;
  persistWidth(scope: Scope, width: Width, file: TFile | null): Promise<boolean>;
  clearScope(scope: Scope, file: TFile | null): Promise<boolean>;
  refresh(): void;
}

const SCOPES: Scope[] = ['note', 'note-device', 'device', 'global'];

const SCOPE_LABELS: Record<Scope, MessageKey> = {
  note: 'panel.scope.note',
  'note-device': 'panel.scope.noteDevice',
  device: 'panel.scope.device',
  global: 'panel.scope.global',
};

const SCOPE_HINTS: Record<Scope, MessageKey> = {
  note: 'panel.hint.note',
  'note-device': 'panel.hint.noteDevice',
  device: 'panel.hint.device',
  global: 'panel.hint.global',
};

const SOURCE_LABELS: Record<Scope, MessageKey> = {
  note: 'source.note',
  'note-device': 'source.noteDevice',
  device: 'source.device',
  global: 'source.global',
};

function scopeLabel(scope: Scope): string {
  return t(SCOPE_LABELS[scope]);
}

function sourceLabel(source: Scope | 'none'): string {
  return t(source === 'none' ? 'source.none' : SOURCE_LABELS[source]);
}

/** Popover with the slider, scope selector and apply/clear actions. */
export class WidthPanel {
  private root: HTMLElement | null = null;
  private overlay: HTMLElement | null = null;
  private summaryEl: HTMLElement | null = null;
  private scopeButtons: Map<Scope, HTMLButtonElement> | null = null;
  private file: TFile | null = null;
  private dirty = false;
  private paneWidth = 900;
  private state: { scope: Scope; width: Width } = {
    scope: 'note',
    width: { value: 760, unit: 'px' },
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    this.close();
  };

  constructor(private readonly plugin: PanelHost) {}

  get isOpen(): boolean {
    return this.root !== null;
  }

  toggle(anchorEl?: HTMLElement): void {
    if (this.isOpen) this.close();
    else this.open(anchorEl);
  }

  open(anchorEl?: HTMLElement): void {
    if (this.isOpen) this.close();

    const leaf = this.plugin.getActiveMarkdownLeaf();
    const view = leaf?.view;
    const file = view instanceof MarkdownView ? view.file : null;
    if (!file) {
      new Notice(t('notice.noNote'));
      return;
    }

    const resolved = this.plugin.resolveWidth(file);
    this.file = file;
    this.paneWidth = this.plugin.measurePaneWidth(leaf);
    this.dirty = false;
    this.state = {
      scope: resolved?.source ?? 'note',
      width: resolved ? { ...resolved.width } : this.plugin.measureCurrentWidth(leaf),
    };

    const overlay = activeDocument.body.createDiv({ cls: 'euw-overlay' });
    overlay.addEventListener('click', () => this.close());

    const root = activeDocument.body.createDiv({ cls: 'euw-panel' });
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', t('panel.title'));

    const header = root.createDiv({ cls: 'euw-panel-header' });
    header.createSpan({ cls: 'euw-panel-title', text: t('panel.title') });
    header.createSpan({ cls: 'euw-panel-file', text: file.basename });

    const controlHost = root.createDiv();
    new WidthControl(controlHost, {
      value: this.state.width,
      getPaneWidth: () => this.paneWidth || this.plugin.measurePaneWidth(leaf),
      rootFontSize: () => this.plugin.rootFontSize(),
      onInput: (width) => {
        this.state.width = width;
        this.dirty = true;
        this.preview();
        this.updateSummary();
      },
    });

    const scopesRow = root.createDiv({ cls: 'euw-panel-scopes' });
    scopesRow.createSpan({ cls: 'euw-panel-scopes-label', text: t('panel.saveTo') });

    this.scopeButtons = new Map();
    for (const scope of SCOPES) {
      const button = scopesRow.createEl('button', {
        type: 'button',
        cls: 'euw-scope',
        text: scopeLabel(scope),
      });
      button.addEventListener('click', () => this.switchScope(scope));
      this.scopeButtons.set(scope, button);
    }

    const footer = root.createDiv({ cls: 'euw-panel-footer' });
    this.summaryEl = footer.createDiv({ cls: 'euw-panel-summary' });

    const clearButton = footer.createEl('button', {
      type: 'button',
      cls: 'euw-action',
      text: t('panel.clear'),
    });
    clearButton.addEventListener('click', () => {
      void this.clear();
    });

    const applyButton = footer.createEl('button', {
      type: 'button',
      cls: 'euw-action mod-cta',
      text: t('panel.apply'),
    });
    applyButton.addEventListener('click', () => {
      void this.apply();
    });

    this.overlay = overlay;
    this.root = root;
    activeDocument.addEventListener('keydown', this.onKeyDown);
    this.position(anchorEl);
    this.updateScopeButtons();
    this.updateSummary();
  }

  private switchScope(scope: Scope): void {
    if (scope === this.state.scope) return;
    this.state.scope = scope;
    this.updateScopeButtons();
    this.updateSummary();
  }

  private preview(): void {
    const leaf = this.plugin.getActiveMarkdownLeaf();
    if (!leaf) return;
    const css = widthToCss(this.state.width, this.paneWidth);
    this.plugin.applyCss(leaf.view.containerEl, css);
  }

  private async apply(): Promise<void> {
    const scale = this.plugin.deviceScale();
    const width = storedWidthFor(this.state.scope, this.state.width, scale);
    const ok = await this.plugin.persistWidth(this.state.scope, width, this.file);
    if (ok) {
      this.dirty = false;
      this.updateSummary();
    }
  }

  private async clear(): Promise<void> {
    const ok = await this.plugin.clearScope(this.state.scope, this.file);
    if (ok) {
      this.dirty = false;
      this.updateSummary();
    }
  }

  private updateScopeButtons(): void {
    if (!this.scopeButtons) return;
    for (const scope of SCOPES) {
      const button = this.scopeButtons.get(scope);
      if (!button) continue;
      button.classList.toggle('is-active', this.state.scope === scope);
      const disabled =
        ((scope === 'note' || scope === 'note-device') &&
          !this.plugin.settings.enableNoteOverride) ||
        (scope === 'device' && !this.plugin.settings.enableDeviceWidth);
      button.disabled = disabled;
      button.title = disabled ? t('panel.scope.disabled') : t(SCOPE_HINTS[scope]);
    }
  }

  private updateSummary(): void {
    if (!this.summaryEl) return;
    const leaf = this.plugin.getActiveMarkdownLeaf();
    const resolved = this.file ? this.plugin.resolveWidth(this.file) : null;
    const scale = this.plugin.deviceScale();
    const target = scopeLabel(this.state.scope);

    if (this.dirty) {
      const css = widthToCss(this.state.width, this.paneWidth);
      const stored = storedWidthFor(this.state.scope, this.state.width, scale);
      const extra =
        (this.state.scope === 'note' || this.state.scope === 'global') && scale !== 1
          ? t('panel.previewScaled', {
              base: String(stored.value) + stored.unit,
              value: css,
              scale: String(scale),
            })
          : '';
      this.summaryEl.setText(t('panel.preview', { value: css, extra, target }));
      return;
    }

    if (!resolved) {
      this.summaryEl.setText(t('panel.currentDefault', { source: sourceLabel('none'), target }));
      return;
    }

    const css = widthToCss(resolved.width, this.plugin.measurePaneWidth(leaf));
    const extra =
      resolved.scale !== 1
        ? t('panel.currentScaled', {
            base: String(resolved.base.value) + resolved.base.unit,
            scale: String(resolved.scale),
          })
        : '';
    this.summaryEl.setText(
      t('panel.current', { source: sourceLabel(resolved.source), value: css, extra, target })
    );
  }

  private position(anchorEl?: HTMLElement): void {
    if (!this.root) return;
    const width = this.root.offsetWidth || 348;
    const viewportWidth = window.innerWidth;
    this.root.setCssProps({
      '--euw-panel-max-width': Math.max(280, viewportWidth - 24) + 'px',
    });

    if (anchorEl) {
      const rect = anchorEl.getBoundingClientRect();
      const left = Math.min(
        Math.max(rect.left + rect.width / 2 - width / 2, 12),
        Math.max(12, viewportWidth - width - 12)
      );
      this.root.classList.remove('is-centered');
      this.root.setCssProps({
        left: left + 'px',
        top: '',
        bottom: Math.max(8, window.innerHeight - rect.top + 8) + 'px',
      });
      return;
    }

    this.root.classList.add('is-centered');
    this.root.setCssProps({ left: '', top: '', bottom: '' });
  }

  close(): void {
    if (!this.root) return;
    activeDocument.removeEventListener('keydown', this.onKeyDown);
    if (this.overlay) this.overlay.remove();
    if (this.root) this.root.remove();
    this.root = null;
    this.overlay = null;
    this.summaryEl = null;
    this.scopeButtons = null;
    if (this.dirty) this.plugin.refresh();
    this.dirty = false;
  }
}
