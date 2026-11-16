import type { DeviceProfile, KeyValueStorage } from './types';
import { clamp, normalizeWidth, round } from './width';

export const DEVICE_SCALE_MIN = 0.2;
export const DEVICE_SCALE_MAX = 2;

const STORAGE_PREFIX = 'flexible-line-width:device:';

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
 * Per-device values live in localStorage so they never sync through the vault.
 * The storage key is scoped by vault name to avoid leaking values between vaults.
 */
export class DeviceStore {
  constructor(
    private readonly storage: KeyValueStorage,
    private readonly vaultName: string
  ) {}

  key(): string {
    return STORAGE_PREFIX + (this.vaultName || 'vault');
  }

  load(isMobile: boolean): DeviceProfile {
    let raw: unknown = null;
    try {
      const text = this.storage.getItem(this.key());
      raw = text ? JSON.parse(text) : null;
    } catch {
      raw = null;
    }
    const device = normalizeDevice(raw, isMobile);
    this.save(device);
    return device;
  }

  save(device: DeviceProfile): void {
    try {
      this.storage.setItem(this.key(), JSON.stringify(device));
    } catch {
      // localStorage can be unavailable (private mode); only the per-device default is affected.
    }
  }
}
