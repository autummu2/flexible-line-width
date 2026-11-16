import { describe, expect, it, vi } from 'vitest';

vi.mock('obsidian', () => ({
  PluginSettingTab: class {
    app: unknown;
    plugin: unknown;
    constructor(app: unknown, plugin: unknown) {
      this.app = app;
      this.plugin = plugin;
    }
    update(): void {}
  },
  getLanguage: () => 'en',
}));

import { FlexibleLineWidthSettingTab } from '../src/settings-tab';
import type FlexibleLineWidth from '../src/main';
import type { SettingDefinitionGroup } from 'obsidian';
import type { DeviceProfile, PluginSettings } from '../src/types';

interface Spies {
  saveSettings: ReturnType<typeof vi.fn>;
  saveDevice: ReturnType<typeof vi.fn>;
  refresh: ReturnType<typeof vi.fn>;
  rebuildStatusBar: ReturnType<typeof vi.fn>;
}

function makePlugin(overrides: Partial<PluginSettings> = {}): {
  plugin: FlexibleLineWidth;
  spies: Spies;
} {
  const settings: PluginSettings = {
    globalWidth: null,
    lastUnit: 'px',
    frontmatterKey: 'line-width',
    enableNoteOverride: true,
    enableDeviceWidth: true,
    showStatusBar: true,
    ...overrides,
  };
  const device: DeviceProfile = { id: 'abc123', label: 'Desktop', width: null, scale: 1 };

  const spies: Spies = {
    saveSettings: vi.fn(async () => {}),
    saveDevice: vi.fn(),
    refresh: vi.fn(),
    rebuildStatusBar: vi.fn(),
  };
  const plugin = {
    settings,
    device,
    deviceScale: () => device.scale,
    ...spies,
    measurePaneWidth: () => 900,
    getActiveMarkdownLeaf: () => null,
    rootFontSize: () => 16,
  };
  return { plugin: plugin as unknown as FlexibleLineWidth, spies };
}

function makeTab(plugin: FlexibleLineWidth): FlexibleLineWidthSettingTab {
  return new FlexibleLineWidthSettingTab({} as never, plugin);
}

describe('settings tab definitions', () => {
  it('returns groups with searchable names and stable control keys', () => {
    const tab = makeTab(makePlugin().plugin);
    const definitions = tab.getSettingDefinitions();
    expect(definitions.length).toBeGreaterThan(0);

    const keys: string[] = [];
    const groups = definitions.filter(
      (definition): definition is SettingDefinitionGroup => !('name' in definition)
    );
    expect(groups.length).toBeGreaterThan(0);

    for (const group of groups) {
      expect(group.heading).toBeTruthy();
      for (const item of group.items ?? []) {
        if (!('name' in item)) continue;
        expect(item.name.length).toBeGreaterThan(0);
        const control = 'control' in item ? item.control : undefined;
        if (control && 'key' in control) keys.push(String(control.key));
      }
    }

    expect(new Set(keys)).toEqual(
      new Set([
        'deviceName',
        'deviceScale',
        'enableNoteOverride',
        'frontmatterKey',
        'showStatusBar',
        'enableDeviceWidth',
      ])
    );
  });

  it('reads device values through getControlValue', () => {
    const { plugin } = makePlugin();
    plugin.device.scale = 0.45;
    const tab = makeTab(plugin);
    expect(tab.getControlValue('deviceName')).toBe('Desktop');
    expect(tab.getControlValue('deviceScale')).toBe(45);
    expect(tab.getControlValue('frontmatterKey')).toBe('line-width');
  });

  it('writes device values, settings toggles and keys', async () => {
    const { plugin, spies } = makePlugin();
    const tab = makeTab(plugin);

    await tab.setControlValue('deviceName', 'Laptop');
    expect(plugin.device.label).toBe('Laptop');
    expect(spies.saveDevice).toHaveBeenCalled();

    await tab.setControlValue('deviceScale', 65);
    expect(plugin.device.scale).toBeCloseTo(0.65);

    await tab.setControlValue('deviceScale', 900);
    expect(plugin.device.scale).toBe(2);

    await tab.setControlValue('frontmatterKey', '  width  ');
    expect(plugin.settings.frontmatterKey).toBe('width');

    await tab.setControlValue('frontmatterKey', '');
    expect(plugin.settings.frontmatterKey).toBe('line-width');

    await tab.setControlValue('enableNoteOverride', false);
    expect(plugin.settings.enableNoteOverride).toBe(false);

    await tab.setControlValue('showStatusBar', false);
    expect(plugin.settings.showStatusBar).toBe(false);
    expect(spies.rebuildStatusBar).toHaveBeenCalled();

    expect(spies.saveSettings).toHaveBeenCalled();
    expect(spies.refresh).toHaveBeenCalled();
  });

  it('ignores unknown control keys', async () => {
    const { plugin, spies } = makePlugin();
    const tab = makeTab(plugin);
    await tab.setControlValue('unknown', 1);
    expect(spies.saveSettings).not.toHaveBeenCalled();
  });
});
