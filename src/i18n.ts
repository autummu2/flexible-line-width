import { getLanguage } from 'obsidian';

const en = {
  'panel.title': 'Line width',
  'panel.saveTo': 'Save to',
  'panel.apply': 'Apply',
  'panel.clear': 'Clear',
  'panel.scope.note': 'Note · all devices',
  'panel.scope.noteDevice': 'Note · this device',
  'panel.scope.device': 'Device default',
  'panel.scope.global': 'Global default',
  'panel.scope.disabled': 'Disabled in settings',
  'panel.hint.note': 'Writes line-width for every device (scaled here).',
  'panel.hint.noteDevice': 'Writes only this device’s entry.',
  'panel.hint.device': 'Default width for all notes on this device.',
  'panel.hint.global': 'Default width for all devices (scaled here).',
  'panel.preview': 'Preview {value}{extra} · saving to {target}',
  'panel.previewScaled': ' (base {base} = {value} ÷ {scale})',
  'panel.current': 'Current: {source} {value}{extra} · saving to {target}',
  'panel.currentDefault': 'Current: {source} · saving to {target}',
  'panel.currentScaled': ' ({base} × {scale})',

  'source.note': 'note property',
  'source.noteDevice': 'note property (this device)',
  'source.device': 'device default',
  'source.global': 'global default',
  'source.none': 'Obsidian default',

  'notice.noNote': 'Open a note first.',
  'notice.writeFailed': 'Could not write the note property: {error}',
  'notice.clearFailed': 'Could not clear the note property.',
  'notice.noteCleared': 'Note line width cleared.',
  'notice.noteDeviceCleared': 'Per-device line width cleared.',
  'notice.deviceCleared': 'Device default cleared.',
  'notice.globalCleared': 'Global default cleared.',
  'notice.noDeviceOverride': 'This note has no per-device line width.',

  'command.openPanel': 'Open line width panel',
  'command.increase': 'Increase line width by one step',
  'command.decrease': 'Decrease line width by one step',
  'command.clearNote': 'Clear note line width (all devices)',
  'command.clearNoteDevice': 'Clear note line width for this device',
  'command.clearDevice': 'Clear device default line width',
  'command.clearGlobal': 'Clear global default line width',

  'status.label': 'Line width',
  'status.tooltip': 'Line width: {value}{extra} · {source} (click to adjust)',
  'status.none': 'Line width: Obsidian default (click to adjust)',
  'status.default': 'Default',

  'settings.group.widths': 'Widths',
  'settings.group.device': 'This device',
  'settings.group.notes': 'Notes',
  'settings.group.interface': 'Interface',
  'settings.group.about': 'About',
  'settings.global.name': 'Global default line width',
  'settings.global.desc': 'Fallback for notes without their own value. Synced with the vault.',
  'settings.clearGlobal.name': 'Clear global default',
  'settings.clearGlobal.desc': 'Notes without their own value fall back to Obsidian’s width.',
  'settings.deviceWidth.name': 'Device default line width',
  'settings.deviceWidth.desc': 'Stored on this device only (localStorage); not synced through the vault.',
  'settings.deviceName.name': 'Device name',
  'settings.deviceName.desc': 'Used as the key for per-device note overrides. Renaming does not migrate existing overrides.',
  'settings.scale.name': 'Device width scale',
  'settings.scale.desc': 'Multiplies base widths in px or rem; percentages are not scaled. Phones are usually 0.4–0.5.',
  'settings.scale.display': '×{value}',
  'settings.clearDevice.name': 'Clear device default',
  'settings.clearDevice.desc': 'This device falls back to the global default.',
  'settings.noteOverride.name': 'Enable note property',
  'settings.noteOverride.desc': 'Read line width from each note’s frontmatter. Takes priority over device and global values.',
  'settings.key.name': 'Property name',
  'settings.key.desc': 'Default: line-width. Accepts 760, 60%, 45rem, or a map such as {default: 800, phone: 520}.',
  'settings.statusBar.name': 'Show status bar item',
  'settings.statusBar.desc': 'Desktop only. Click the item to open the width panel.',
  'settings.deviceDefaultToggle.name': 'Enable device default',
  'settings.deviceDefaultToggle.desc': 'When off, only note properties and the global default are used.',
  'settings.deviceId.name': 'Device ID',
  'settings.deviceId.desc': '{id}',
  'settings.priority.name': 'Resolution order',
  'settings.priority.desc': 'Note (this device) › note default or scalar › device default › global default › Obsidian default.',
};

export type MessageKey = keyof typeof en;

const zh: Partial<Record<MessageKey, string>> = {
  'panel.title': '行宽',
  'panel.saveTo': '保存到',
  'panel.apply': '应用',
  'panel.clear': '清除',
  'panel.scope.note': '笔记·全部',
  'panel.scope.noteDevice': '笔记·本机',
  'panel.scope.device': '本机默认',
  'panel.scope.global': '全局默认',
  'panel.scope.disabled': '该范围已在设置中停用',
  'panel.hint.note': '写入 line-width，所有设备生效（本机会乘系数）',
  'panel.hint.noteDevice': '只写本机的 line-width.<设备名>，不影响其它设备',
  'panel.hint.device': '本机所有笔记的默认宽度（绝对宽度）',
  'panel.hint.global': '所有设备的默认宽度（会乘本机系数）',
  'panel.preview': '预览 {value}{extra} · 写入{target}',
  'panel.previewScaled': '（基准 {base} = {value} ÷ {scale}）',
  'panel.current': '当前：{source} {value}{extra} · 写入{target}',
  'panel.currentDefault': '当前：{source} · 写入{target}',
  'panel.currentScaled': '（{base} × {scale}）',

  'source.note': '笔记属性',
  'source.noteDevice': '笔记属性（本机）',
  'source.device': '本机默认',
  'source.global': '全局默认',
  'source.none': 'Obsidian 默认',

  'notice.noNote': '请先打开一篇笔记',
  'notice.writeFailed': '写入笔记属性失败：{error}',
  'notice.clearFailed': '清除笔记属性失败',
  'notice.noteCleared': '已清除本笔记行宽',
  'notice.noteDeviceCleared': '已清除本笔记在本设备的行宽',
  'notice.deviceCleared': '已清除本设备默认行宽',
  'notice.globalCleared': '已清除全局默认行宽',
  'notice.noDeviceOverride': '这篇笔记没有仅本机的行宽设置',

  'command.openPanel': '打开行宽调节面板',
  'command.increase': '本笔记行宽 +1 档',
  'command.decrease': '本笔记行宽 −1 档',
  'command.clearNote': '清除本笔记行宽（所有设备）',
  'command.clearNoteDevice': '清除本笔记在本设备的行宽',
  'command.clearDevice': '清除本设备默认行宽',
  'command.clearGlobal': '清除全局默认行宽',

  'status.label': '行宽',
  'status.tooltip': '行宽：{value}{extra} · {source}（点击调节）',
  'status.none': '行宽：Obsidian 默认（点击调节）',
  'status.default': '默认',

  'settings.group.widths': '行宽',
  'settings.group.device': '本设备',
  'settings.group.notes': '笔记',
  'settings.group.interface': '界面',
  'settings.group.about': '关于',
  'settings.global.name': '全局默认行宽',
  'settings.global.desc': '所有笔记的兜底宽度，保存在插件数据里，会随库同步。',
  'settings.clearGlobal.name': '清除全局默认',
  'settings.clearGlobal.desc': '清除后，未单独设置的笔记回到 Obsidian 自带的宽度。',
  'settings.deviceWidth.name': '本设备默认行宽',
  'settings.deviceWidth.desc': '只保存在本机（localStorage），不会随库同步。',
  'settings.deviceName.name': '设备名称',
  'settings.deviceName.desc': '会作为“按设备覆盖”的属性键名；改名后旧笔记里的键不会自动迁移。',
  'settings.scale.name': '本机行宽系数',
  'settings.scale.desc': '基准宽度（px / rem）会乘以这个系数，百分比不乘。手机通常 0.4–0.5，桌面保持 1。',
  'settings.scale.display': '×{value}',
  'settings.clearDevice.name': '清除本设备默认',
  'settings.clearDevice.desc': '清除后，本设备会退回使用全局默认。',
  'settings.noteOverride.name': '启用笔记属性覆盖',
  'settings.noteOverride.desc': '读取每篇笔记 frontmatter 里的行宽，优先级最高。',
  'settings.key.name': '属性名',
  'settings.key.desc': '默认 line-width。支持 760、60%、45rem，或 {default: 800, 手机: 520} 这样的按设备写法。',
  'settings.statusBar.name': '状态栏显示',
  'settings.statusBar.desc': '仅桌面端；点击状态栏可打开调节面板。',
  'settings.deviceDefaultToggle.name': '启用本设备默认',
  'settings.deviceDefaultToggle.desc': '关闭后，只使用笔记属性与全局默认。',
  'settings.deviceId.name': '设备 ID',
  'settings.deviceId.desc': '{id}',
  'settings.priority.name': '优先级',
  'settings.priority.desc': '笔记属性（本机）› 笔记 default / 标量 › 本机默认 › 全局默认 › Obsidian 默认。',
};

let locale: 'en' | 'zh' | null = null;

function currentLocale(): 'en' | 'zh' {
  if (locale === null) {
    try {
      locale = getLanguage().toLowerCase().startsWith('zh') ? 'zh' : 'en';
    } catch {
      locale = 'en';
    }
  }
  return locale;
}

/** Translate a message key; `{name}` placeholders are replaced from `vars`. */
export function t(key: MessageKey, vars?: Record<string, string | number>): string {
  const dict = currentLocale() === 'zh' ? zh : en;
  let text = dict[key] ?? en[key];
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.split(`{${name}}`).join(String(value));
    }
  }
  return text;
}
