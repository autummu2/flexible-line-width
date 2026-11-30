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

/**
 * Minimal storage interface for per-device values. The plugin wires this to
 * Obsidian's vault-scoped `app.loadLocalStorage` / `app.saveLocalStorage`, so
 * the device settings never sync through the vault and no DOM is required in
 * tests.
 */
export interface DeviceStorage {
  load(key: string): unknown;
  save(key: string, value: unknown): void;
}
