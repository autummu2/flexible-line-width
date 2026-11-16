import type { Width, Unit } from './types';
import { UNIT_CONFIG, clamp, normalizeWidth, round } from './width';

export interface WidthControlOptions {
  value: Width;
  getPaneWidth: () => number;
  rootFontSize: () => number;
  showPresets?: boolean;
  /** Called on every change (live preview). */
  onInput?: (width: Width) => void;
  /** Called when the user finishes a change (persist here). */
  onCommit?: (width: Width) => void;
}

const FALLBACK: Width = { value: 760, unit: 'px' };

/**
 * Slider + number input + unit selector.
 * All DOM is created through Obsidian's element helpers so the markup stays
 * consistent with the rest of the UI and no HTML is injected.
 */
export class WidthControl {
  private value: Width;
  private readonly showPresets: boolean;
  private disabled = false;

  private readonly rangeEl: HTMLInputElement;
  private readonly numberEl: HTMLInputElement;
  private readonly unitEl: HTMLSelectElement;
  private presetsEl: HTMLElement | null = null;

  constructor(
    container: HTMLElement,
    private readonly options: WidthControlOptions
  ) {
    this.value = normalizeWidth(options.value) ?? FALLBACK;
    this.showPresets = options.showPresets !== false;

    const wrap = container.createDiv({ cls: 'euw-control' });
    const top = wrap.createDiv({ cls: 'euw-control-top' });

    this.rangeEl = top.createEl('input', {
      type: 'range',
      cls: 'euw-range',
      attr: { 'aria-label': 'Line width' },
    });

    const valueBox = top.createDiv({ cls: 'euw-control-value' });
    this.numberEl = valueBox.createEl('input', {
      type: 'number',
      cls: 'euw-number',
      attr: { 'aria-label': 'Line width value' },
    });
    this.unitEl = valueBox.createEl('select', { cls: 'dropdown euw-unit' });
    for (const unit of Object.keys(UNIT_CONFIG) as Unit[]) {
      this.unitEl.createEl('option', { value: unit, text: unit });
    }

    if (this.showPresets) {
      this.presetsEl = wrap.createDiv({ cls: 'euw-presets' });
    }

    this.rangeEl.addEventListener('input', () => {
      const parsed = Number.parseFloat(this.rangeEl.value);
      if (!Number.isFinite(parsed)) return;
      this.value = { value: parsed, unit: this.value.unit };
      this.numberEl.value = String(parsed);
      this.emitInput();
    });
    this.rangeEl.addEventListener('change', () => this.emitCommit());

    this.numberEl.addEventListener('input', () => {
      const parsed = Number.parseFloat(this.numberEl.value);
      if (!Number.isFinite(parsed)) return;
      const config = UNIT_CONFIG[this.value.unit];
      this.value = { value: clamp(parsed, config.min, config.max), unit: this.value.unit };
      this.rangeEl.value = String(this.value.value);
      this.emitInput();
    });
    this.numberEl.addEventListener('change', () => {
      this.syncAll();
      this.emitCommit();
    });
    this.numberEl.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      this.syncAll();
      this.emitCommit();
    });

    this.unitEl.addEventListener('change', () => {
      const unit = this.unitEl.value;
      if (unit === 'px' || unit === '%' || unit === 'rem') this.changeUnit(unit);
    });

    this.syncAll();
  }

  setValue(width: Width): void {
    this.value = normalizeWidth(width) ?? this.value;
    this.syncAll();
  }

  getValue(): Width {
    return { value: this.value.value, unit: this.value.unit };
  }

  setDisabled(disabled: boolean): void {
    this.disabled = disabled;
    this.syncAll();
  }

  private syncAll(): void {
    const config = UNIT_CONFIG[this.value.unit];
    this.rangeEl.min = String(config.min);
    this.rangeEl.max = String(config.max);
    this.rangeEl.step = String(config.step);
    this.rangeEl.value = String(this.value.value);
    this.rangeEl.disabled = this.disabled;

    this.numberEl.min = String(config.min);
    this.numberEl.max = String(config.max);
    this.numberEl.step = String(config.step);
    this.numberEl.value = String(this.value.value);
    this.numberEl.disabled = this.disabled;

    this.unitEl.value = this.value.unit;
    this.unitEl.disabled = this.disabled;

    this.renderPresets();
  }

  private renderPresets(): void {
    if (!this.presetsEl) return;
    this.presetsEl.empty();
    const config = UNIT_CONFIG[this.value.unit];
    for (const preset of config.presets) {
      const button = this.presetsEl.createEl('button', {
        type: 'button',
        text: preset + this.value.unit,
      });
      button.disabled = this.disabled;
      button.addEventListener('click', () => {
        this.value = { value: preset, unit: this.value.unit };
        this.syncAll();
        this.emitInput();
        this.emitCommit();
      });
    }
  }

  /** Keep the visual width when switching units. */
  private changeUnit(unit: Unit): void {
    if (unit === this.value.unit) return;
    const pane = Math.max(200, this.options.getPaneWidth() || 900);
    const root = Math.max(8, this.options.rootFontSize() || 16);

    let px: number;
    if (this.value.unit === 'px') px = this.value.value;
    else if (this.value.unit === '%') px = (pane * this.value.value) / 100;
    else px = this.value.value * root;

    let next: number;
    if (unit === 'px') {
      next = Math.round(px);
    } else if (unit === '%') {
      next = clamp(Math.round((px / pane) * 100), UNIT_CONFIG['%'].min, UNIT_CONFIG['%'].max);
    } else {
      next = clamp(round(px / root, 1), UNIT_CONFIG.rem.min, UNIT_CONFIG.rem.max);
    }

    this.value = { value: next, unit };
    this.syncAll();
    this.emitInput();
    this.emitCommit();
  }

  private emitInput(): void {
    this.options.onInput?.(this.getValue());
  }

  private emitCommit(): void {
    this.options.onCommit?.(this.getValue());
  }
}
