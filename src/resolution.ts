import type {
  DeviceProfile,
  NoteEntry,
  PluginSettings,
  ResolvedWidth,
  Scope,
  Source,
  Width,
} from './types';
import { applyScale, isWidthMap, normalizeWidth } from './width';

export function findDeviceKey(
  map: Record<string, unknown>,
  deviceLabel: string
): string | null {
  const label = deviceLabel.trim();
  if (!label) return null;
  const keys = Object.keys(map);
  if (keys.includes(label)) return label;
  const lower = label.toLowerCase();
  return keys.find((key) => key.trim().toLowerCase() === lower) ?? null;
}

export function findDefaultKey(map: Record<string, unknown>): string | null {
  return Object.keys(map).find((key) => key.trim().toLowerCase() === 'default') ?? null;
}

/**
 * Read the `line-width` property of a note.
 *
 * - `line-width: 800` → base width for every device (scaled per device).
 * - `line-width: { default: 800, phone: 520 }` → `phone` wins on that device.
 */
export function readNoteEntry(raw: unknown, deviceLabel: string): NoteEntry | null {
  const direct = normalizeWidth(raw);
  if (direct) return { width: direct, absolute: false, source: 'note' };

  if (isWidthMap(raw)) {
    const deviceKey = findDeviceKey(raw, deviceLabel);
    if (deviceKey) {
      const width = normalizeWidth(raw[deviceKey]);
      if (width) return { width, absolute: true, source: 'note-device' };
    }
    const defaultKey = findDefaultKey(raw);
    if (defaultKey) {
      const width = normalizeWidth(raw[defaultKey]);
      if (width) return { width, absolute: false, source: 'note' };
    }
  }

  return null;
}

export interface ResolveInput {
  noteRaw: unknown;
  device: DeviceProfile;
  settings: PluginSettings;
}

/**
 * Resolution order:
 *   note (this device) > note (default/scalar) > device default > global default.
 */
export function resolveWidth(input: ResolveInput): ResolvedWidth | null {
  const { noteRaw, device, settings } = input;
  const scale = device.scale;

  let entry: { width: Width; absolute: boolean; source: Source } | null = null;
  if (settings.enableNoteOverride) {
    entry = readNoteEntry(noteRaw, device.label);
  }
  if (!entry && settings.enableDeviceWidth && device.width) {
    entry = { width: device.width, absolute: true, source: 'device' };
  }
  if (!entry && settings.globalWidth) {
    entry = { width: settings.globalWidth, absolute: false, source: 'global' };
  }
  if (!entry) return null;

  return {
    width: entry.absolute ? entry.width : applyScale(entry.width, scale),
    base: entry.width,
    // Percentages follow the pane and are never scaled.
    scale: entry.absolute || entry.width.unit === '%' ? 1 : scale,
    source: entry.source,
  };
}

/** Convert the width shown in the slider back into the value stored for a scope. */
export function storedWidthFor(scope: Scope, width: Width, scale: number): Width {
  if (scope !== 'note' && scope !== 'global') return width;
  return applyScale(width, 1 / scale);
}
