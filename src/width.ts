import type { Unit, Width } from './types';

export interface UnitConfig {
  min: number;
  max: number;
  step: number;
  presets: number[];
}

export const UNIT_CONFIG: Record<Unit, UnitConfig> = {
  px: { min: 200, max: 3000, step: 10, presets: [640, 760, 900] },
  '%': { min: 20, max: 100, step: 1, presets: [60, 80, 100] },
  rem: { min: 10, max: 200, step: 1, presets: [40, 48, 56] },
};

export const DEFAULT_WIDTH: Width = { value: 760, unit: 'px' };

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function round(value: number, digits = 0): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function isUnit(value: unknown): value is Unit {
  return value === 'px' || value === '%' || value === 'rem';
}

/**
 * Parse a width coming from a note property or settings.
 * Accepts numbers (px), "760", "760px", "60%" and "45rem".
 */
export function parseWidth(raw: unknown): Width | null {
  if (raw === null || raw === undefined) return null;

  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) return null;
    return { value: clamp(raw, UNIT_CONFIG.px.min, UNIT_CONFIG.px.max), unit: 'px' };
  }

  if (typeof raw === 'string') {
    const match = /^(\d+(?:\.\d+)?)\s*(px|%|rem)?$/i.exec(raw.trim());
    if (!match) return null;
    const value = Number.parseFloat(match[1]);
    if (!Number.isFinite(value) || value <= 0) return null;
    const unit = (match[2] ?? 'px').toLowerCase();
    if (!isUnit(unit)) return null;
    const config = UNIT_CONFIG[unit];
    return { value: clamp(value, config.min, config.max), unit };
  }

  return null;
}

/** Normalize a stored width object as well as raw note values. */
export function normalizeWidth(raw: unknown): Width | null {
  if (
    raw !== null &&
    typeof raw === 'object' &&
    typeof (raw as Width).value === 'number' &&
    isUnit((raw as Width).unit)
  ) {
    const width = raw as Width;
    if (!Number.isFinite(width.value) || width.value <= 0) return null;
    const config = UNIT_CONFIG[width.unit];
    return {
      value: clamp(round(width.value, 1), config.min, config.max),
      unit: width.unit,
    };
  }
  return parseWidth(raw);
}

/** Serialize for YAML: px is written as a plain number, other units keep their suffix. */
export function serializeWidth(width: Width): number | string {
  if (width.unit === 'px') return Math.round(width.value);
  return round(width.value, 1) + width.unit;
}

/**
 * Convert to a CSS length. Percentages are resolved against the pane width,
 * which avoids nested percentage shrinking inside the editor DOM.
 */
export function widthToCss(width: Width, paneWidth: number): string {
  if (width.unit === '%') {
    const px = Math.round((Math.max(1, paneWidth || 900) * width.value) / 100);
    return Math.max(120, px) + 'px';
  }
  return round(width.value, 2) + width.unit;
}

/** Apply the device scale to a base width. Percentages are already relative. */
export function applyScale(width: Width, scale: number): Width {
  if (!Number.isFinite(scale) || scale === 1) return width;
  if (width.unit === '%') return width;
  const config = UNIT_CONFIG[width.unit];
  return {
    value: clamp(round(width.value * scale, 1), config.min, config.max),
    unit: width.unit,
  };
}

/** True for the `{ default: 800, phone: 520 }` form of the note property. */
export function isWidthMap(raw: unknown): raw is Record<string, unknown> {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return false;
  return normalizeWidth(raw) === null;
}
