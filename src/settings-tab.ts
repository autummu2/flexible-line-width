import { PluginSettingTab } from 'obsidian';
import type { App, Setting, SettingDefinitionItem } from 'obsidian';
import type FlexibleLineWidth from './main';
import { DEVICE_SCALE_MAX, DEVICE_SCALE_MIN } from './device-store';
import { t } from './i18n';
import { WidthControl } from './width-control';
import { clamp, normalizeWidth, round } from './width';
import type { Width } from './types';

export class FlexibleLineWidthSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private readonly plugin: FlexibleLineWidth
  ) {
    super(app, plugin);
  }

  getSettingDefinitions(): SettingDefinitionItem[] {
    const plugin = this.plugin;
    return [
      {
        type: 'group',
        heading: t('settings.group.widths'),
        items: [
          {
            name: t('settings.global.name'),
            desc: t('settings.global.desc'),
            render: (setting) =>
              this.renderWidthControl(
                setting,
                plugin.settings.globalWidth ?? { value: 760, unit: 'px' },
                (width) => {
                  plugin.settings.globalWidth = width;
                  plugin.refresh();
                },
                (width) => {
                  plugin.settings.globalWidth = width;
                  void plugin.saveSettings().then(() => plugin.refresh());
                }
              ),
          },
          {
            name: t('settings.clearGlobal.name'),
            desc: t('settings.clearGlobal.desc'),
            action: () => {
              plugin.settings.globalWidth = null;
              void plugin.saveSettings().then(() => {
                plugin.refresh();
                this.update();
              });
            },
          },
        ],
      },
      {
        type: 'group',
        heading: t('settings.group.device'),
        items: [
          {
            name: t('settings.deviceName.name'),
            desc: t('settings.deviceName.desc'),
            control: { type: 'text', key: 'deviceName', placeholder: 'Desktop / Phone' },
          },
          {
            name: t('settings.scale.name'),
            desc: t('settings.scale.desc'),
            control: {
              type: 'slider',
              key: 'deviceScale',
              min: 20,
              max: 200,
              step: 5,
              defaultValue: 100,
              displayFormat: (value) =>
                t('settings.scale.display', { value: (value / 100).toFixed(2) }),
            },
          },
          {
            name: t('settings.deviceWidth.name'),
            desc: t('settings.deviceWidth.desc'),
            render: (setting) =>
              this.renderWidthControl(
                setting,
                plugin.device.width ?? plugin.settings.globalWidth ?? { value: 760, unit: 'px' },
                (width) => {
                  plugin.device.width = width;
                  plugin.refresh();
                },
                (width) => {
                  plugin.device.width = width;
                  plugin.saveDevice();
                  plugin.refresh();
                }
              ),
          },
          {
            name: t('settings.clearDevice.name'),
            desc: t('settings.clearDevice.desc'),
            action: () => {
              plugin.device.width = null;
              plugin.saveDevice();
              plugin.refresh();
              this.update();
            },
          },
        ],
      },
      {
        type: 'group',
        heading: t('settings.group.notes'),
        items: [
          {
            name: t('settings.noteOverride.name'),
            desc: t('settings.noteOverride.desc'),
            control: { type: 'toggle', key: 'enableNoteOverride' },
          },
          {
            name: t('settings.key.name'),
            desc: t('settings.key.desc'),
            control: { type: 'text', key: 'frontmatterKey', placeholder: 'line-width' },
          },
        ],
      },
      {
        type: 'group',
        heading: t('settings.group.interface'),
        items: [
          {
            name: t('settings.statusBar.name'),
            desc: t('settings.statusBar.desc'),
            control: { type: 'toggle', key: 'showStatusBar' },
          },
          {
            name: t('settings.deviceDefaultToggle.name'),
            desc: t('settings.deviceDefaultToggle.desc'),
            control: { type: 'toggle', key: 'enableDeviceWidth' },
          },
        ],
      },
      {
        type: 'group',
        heading: t('settings.group.about'),
        items: [
          {
            name: t('settings.deviceId.name'),
            desc: t('settings.deviceId.desc', { id: plugin.device.id }),
          },
          {
            name: t('settings.priority.name'),
            desc: t('settings.priority.desc'),
          },
        ],
      },
    ];
  }

  getControlValue(key: string): unknown {
    if (key === 'deviceName') return this.plugin.device.label;
    if (key === 'deviceScale') return Math.round(this.plugin.deviceScale() * 100);
    const settings = this.plugin.settings as unknown as Record<string, unknown>;
    return settings[key];
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    switch (key) {
      case 'deviceName': {
        const label = typeof value === 'string' && value.trim() ? value.trim() : 'Device';
        this.plugin.device.label = label;
        this.plugin.saveDevice();
        this.plugin.refresh();
        return;
      }
      case 'deviceScale': {
        const numeric = typeof value === 'number' ? value : Number(value);
        if (!Number.isFinite(numeric)) return;
        this.plugin.device.scale = clamp(
          round(numeric / 100, 2),
          DEVICE_SCALE_MIN,
          DEVICE_SCALE_MAX
        );
        this.plugin.saveDevice();
        this.plugin.refresh();
        return;
      }
      case 'frontmatterKey': {
        const property = typeof value === 'string' && value.trim() ? value.trim() : 'line-width';
        this.plugin.settings.frontmatterKey = property;
        break;
      }
      case 'enableNoteOverride':
        this.plugin.settings.enableNoteOverride = Boolean(value);
        break;
      case 'enableDeviceWidth':
        this.plugin.settings.enableDeviceWidth = Boolean(value);
        break;
      case 'showStatusBar':
        this.plugin.settings.showStatusBar = Boolean(value);
        break;
      default:
        return;
    }

    await this.plugin.saveSettings();
    if (key === 'showStatusBar') this.plugin.rebuildStatusBar();
    this.plugin.refresh();
  }

  private renderWidthControl(
    setting: Setting,
    value: Width,
    onInput: (width: Width) => void,
    onCommit: (width: Width) => void
  ): void {
    const normalized = normalizeWidth(value) ?? { value: 760, unit: 'px' };
    const host = setting.controlEl.createDiv({ cls: 'euw-setting-control' });
    new WidthControl(host, {
      value: normalized,
      getPaneWidth: () =>
        this.plugin.measurePaneWidth(this.plugin.getActiveMarkdownLeaf()),
      rootFontSize: () => this.plugin.rootFontSize(),
      showPresets: false,
      onInput,
      onCommit,
    });
  }
}
