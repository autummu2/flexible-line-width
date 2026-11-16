import { describe, expect, it } from 'vitest';
import {
  findDefaultKey,
  findDeviceKey,
  readNoteEntry,
  resolveWidth,
  storedWidthFor,
} from '../src/resolution';
import type { DeviceProfile, PluginSettings } from '../src/types';

const baseSettings: PluginSettings = {
  globalWidth: null,
  lastUnit: 'px',
  frontmatterKey: 'line-width',
  enableNoteOverride: true,
  enableDeviceWidth: true,
  showStatusBar: true,
};

function device(overrides: Partial<DeviceProfile> = {}): DeviceProfile {
  return { id: 'dev1', label: 'desktop', width: null, scale: 1, ...overrides };
}

describe('findDeviceKey / findDefaultKey', () => {
  it('matches device names case-insensitively and trims them', () => {
    const map = { default: 800, ' Phone ': 480 };
    expect(findDeviceKey(map, 'phone')).toBe(' Phone ');
    expect(findDeviceKey(map, 'tablet')).toBeNull();
    expect(findDefaultKey({ Default: 700 })).toBe('Default');
  });
});

describe('readNoteEntry', () => {
  it('reads scalar widths as a base for every device', () => {
    expect(readNoteEntry(800, 'phone')).toEqual({
      width: { value: 800, unit: 'px' },
      absolute: false,
      source: 'note',
    });
  });

  it('prefers the current device entry in a map', () => {
    const entry = readNoteEntry({ default: 800, phone: 520 }, 'phone');
    expect(entry).toEqual({
      width: { value: 520, unit: 'px' },
      absolute: true,
      source: 'note-device',
    });
  });

  it('falls back to the default entry of a map', () => {
    const entry = readNoteEntry({ default: '80%', phone: 520 }, 'desktop');
    expect(entry?.width).toEqual({ value: 80, unit: '%' });
    expect(entry?.absolute).toBe(false);
  });

  it('ignores invalid values', () => {
    expect(readNoteEntry('wide', 'phone')).toBeNull();
    expect(readNoteEntry({ phone: 'wide' }, 'phone')).toBeNull();
    expect(readNoteEntry({ laptop: 700 }, 'phone')).toBeNull();
  });
});

describe('resolveWidth', () => {
  it('applies the device scale to note base widths', () => {
    const result = resolveWidth({
      noteRaw: 800,
      device: device({ scale: 0.45 }),
      settings: baseSettings,
    });
    expect(result).toEqual({
      width: { value: 360, unit: 'px' },
      base: { value: 800, unit: 'px' },
      scale: 0.45,
      source: 'note',
    });
  });

  it('does not scale per-device overrides', () => {
    const result = resolveWidth({
      noteRaw: { default: 800, desktop: 500 },
      device: device({ scale: 0.45 }),
      settings: baseSettings,
    });
    expect(result?.width).toEqual({ value: 500, unit: 'px' });
    expect(result?.scale).toBe(1);
    expect(result?.source).toBe('note-device');
  });

  it('does not scale percentages', () => {
    const result = resolveWidth({
      noteRaw: '80%',
      device: device({ scale: 0.5 }),
      settings: baseSettings,
    });
    expect(result?.width).toEqual({ value: 80, unit: '%' });
    expect(result?.scale).toBe(1);
  });

  it('falls back to device default, then global default', () => {
    const withDevice = resolveWidth({
      noteRaw: null,
      device: device({ width: { value: 700, unit: 'px' } }),
      settings: { ...baseSettings, globalWidth: { value: 900, unit: 'px' } },
    });
    expect(withDevice?.source).toBe('device');
    expect(withDevice?.width).toEqual({ value: 700, unit: 'px' });

    const globalOnly = resolveWidth({
      noteRaw: null,
      device: device({ scale: 0.5 }),
      settings: { ...baseSettings, globalWidth: { value: 800, unit: 'px' } },
    });
    expect(globalOnly?.source).toBe('global');
    expect(globalOnly?.width).toEqual({ value: 400, unit: 'px' });
  });

  it('honors the enable flags', () => {
    const result = resolveWidth({
      noteRaw: 800,
      device: device({ width: { value: 700, unit: 'px' } }),
      settings: { ...baseSettings, enableNoteOverride: false, enableDeviceWidth: false },
    });
    expect(result).toBeNull();
  });

  it('returns null when nothing is configured', () => {
    expect(
      resolveWidth({ noteRaw: null, device: device(), settings: baseSettings })
    ).toBeNull();
  });
});

describe('storedWidthFor', () => {
  it('divides the visible width by the scale for base scopes', () => {
    expect(storedWidthFor('note', { value: 360, unit: 'px' }, 0.45)).toEqual({
      value: 800,
      unit: 'px',
    });
    expect(storedWidthFor('global', { value: 360, unit: 'px' }, 0.45)).toEqual({
      value: 800,
      unit: 'px',
    });
  });

  it('keeps absolute scopes untouched', () => {
    expect(storedWidthFor('device', { value: 360, unit: 'px' }, 0.45)).toEqual({
      value: 360,
      unit: 'px',
    });
    expect(storedWidthFor('note-device', { value: 360, unit: 'px' }, 0.45)).toEqual({
      value: 360,
      unit: 'px',
    });
  });
});
