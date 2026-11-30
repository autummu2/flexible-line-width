import type { DeviceProfile, DeviceStorage } from './types';
import { clamp, normalizeWidth, round } from './width';

export const DEVICE_SCALE_MIN = 0.2;
export const DEVICE_SCALE_MAX = 2;

const STORAGE_KEY = 'flexible-line-width:device';

function randomId(): string {
  return Math.random().toString(36).slice(2, 8);
}

function normalizeScale(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) return 1;
  return clamp(round(raw, 2), DEVICE_SCALE_MIN, DEVICE_SCALE_MAX);
}

/** Turn whatever is in localStorage into a valid device profile. */
export function normalizeDevice(raw: unknown, isMobile: boolean): DeviceProfile {
  const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const label =
    typeof data.label === 'string' && data.label.trim() ? data.label.trim() : isMobile ? 'Mobile' : 'Desktop';
  return {
    id: typeof data.id === 'string' && data.id ? data.id : randomId(),
    label,
    width: normalizeWidth(data.width),
    scale: normalizeScale(data.scale),
  };
}

/**
 * Per-device values live in Obsidian's vault-scoped localStorage
 * (`app.loadLocalStorage` / `app.saveLocalStorage`) so they never sync through
 * the vault.
 */
export class DeviceStore {
  constructor(private readonly storage: DeviceStorage) {}

  key(): string {
    return STORAGE_KEY;
  }

  load(isMobile: boolean): DeviceProfile {
    let raw: unknown = null;
    try {
      raw = this.storage.load(this.key());
      // Obsidian normally returns the parsed value; accept a JSON string too.
      if (typeof raw === 'string') raw = JSON.parse(raw) as unknown;
    } catch {
      raw = null;
    }
    const device = normalizeDevice(raw, isMobile);
    this.save(device);
    return device;
  }

  save(device: DeviceProfile): void {
    try {
      this.storage.save(this.key(), device);
    } catch {
      // Storage can be unavailable; only the per-device default is affected.
    }
  }
}
