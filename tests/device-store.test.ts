import { describe, expect, it } from 'vitest';
import {
  DEVICE_SCALE_MAX,
  DEVICE_SCALE_MIN,
  DeviceStore,
  normalizeDevice,
} from '../src/device-store';
import type { DeviceStorage } from '../src/types';

function memoryStorage(initial: Record<string, unknown> = {}): DeviceStorage {
  const data = new Map(Object.entries(initial));
  return {
    load: (key) => data.get(key) ?? null,
    save: (key, value) => {
      data.set(key, value);
    },
  };
}

describe('normalizeDevice', () => {
  it('creates defaults for empty data', () => {
    const device = normalizeDevice(null, false);
    expect(device.label).toBe('Desktop');
    expect(device.width).toBeNull();
    expect(device.scale).toBe(1);
    expect(device.id).toMatch(/^[a-z0-9]{6}$/);
  });

  it('keeps valid values and clamps the scale', () => {
    const device = normalizeDevice(
      { id: 'abc123', label: 'Phone', width: { value: 500, unit: 'px' }, scale: 9 },
      true
    );
    expect(device.id).toBe('abc123');
    expect(device.label).toBe('Phone');
    expect(device.width).toEqual({ value: 500, unit: 'px' });
    expect(device.scale).toBe(DEVICE_SCALE_MAX);
  });

  it('rejects an invalid scale', () => {
    expect(normalizeDevice({ scale: -1 }, false).scale).toBe(1);
    expect(normalizeDevice({ scale: Number.NaN }, false).scale).toBe(1);
    expect(normalizeDevice({ scale: 0.1 }, false).scale).toBe(DEVICE_SCALE_MIN);
  });
});

describe('DeviceStore', () => {
  it('uses the vault-scoped Obsidian storage and round-trips values', () => {
    const storage = memoryStorage();
    const store = new DeviceStore(storage);
    expect(store.key()).toBe('flexible-line-width:device');

    const device = store.load(false);
    expect(device.label).toBe('Desktop');

    store.save({ ...device, label: 'Laptop', scale: 0.8 });
    const reloaded = new DeviceStore(storage).load(false);
    expect(reloaded.label).toBe('Laptop');
    expect(reloaded.scale).toBe(0.8);
  });

  it('survives broken data and storage errors', () => {
    const broken = memoryStorage({ 'flexible-line-width:device': '{not json' });
    expect(new DeviceStore(broken).load(true).label).toBe('Mobile');

    const failing: DeviceStorage = {
      load: () => {
        throw new Error('blocked');
      },
      save: () => {
        throw new Error('blocked');
      },
    };
    expect(() => new DeviceStore(failing).load(false)).not.toThrow();
  });
});
