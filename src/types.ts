export type Unit = 'px' | '%' | 'rem';

export interface Width {
  value: number;
  unit: Unit;
}

export interface DeviceProfile {
  id: string;
  label: string;
  width: Width | null;
  scale: number;
}

export interface PluginSettings {
  globalWidth: Width | null;
  lastUnit: Unit;
  frontmatterKey: string;
  enableNoteOverride: boolean;
  enableDeviceWidth: boolean;
  showStatusBar: boolean;
}

export type Scope = 'note' | 'note-device' | 'device' | 'global';

export type Source = Scope;

export interface NoteEntry {
  width: Width;
  absolute: boolean;
  source: 'note' | 'note-device';
}

export interface ResolvedWidth {
  /** Width after applying the device scale. */
  width: Width;
  /** Width as stored before scaling. */
  base: Width;
  /** Scale actually applied (1 when the width is absolute). */
  scale: number;
  source: Source;
}

/** Minimal storage interface so the device store can be tested without a DOM. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
