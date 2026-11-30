/**
 * Theme variables that have to be recomputed on the pane.
 *
 * Themes such as Minimal derive table/image widths from `--line-width` on
 * `body`, e.g. `--container-table-width: calc(--line-width + 32px)`. Setting
 * only `--line-width` on the pane leaves those derived values at their
 * body-computed size, which is why tables and images keep their old width.
 */
export const THEME_VARS = [
  '--max-width',
  '--content-margin-start',
  '--container-table-width',
  '--container-dataview-table-width',
  '--container-table-max-width',
  '--container-table-margin',
  '--container-img-width',
  '--container-img-max-width',
  '--img-line-width',
  '--img-margin-start',
  '--container-chart-width',
  '--container-chart-max-width',
  '--container-map-width',
  '--container-map-max-width',
  '--container-iframe-width',
  '--container-iframe-max-width',
  // Minimal reserves horizontal drag-handle space around tables; drop it so the
  // table box matches the text column exactly (no !important / :has needed).
  '--table-drag-space',
  '--table-drag-padding',
] as const;

export const CSS_PROPS = [
  '--euw-width',
  '--file-line-width',
  '--line-width',
  '--content-line-width',
  ...THEME_VARS,
] as const;

/** Whether the active theme uses `--line-width` (Minimal and friends). */
export function themeUsesLineWidth(): boolean {
  try {
    return getComputedStyle(activeDocument.body).getPropertyValue('--line-width').trim() !== '';
  } catch {
    return false;
  }
}

export function applyWidthVars(el: HTMLElement, css: string, useThemeVars: boolean): void {
  const style = el.style;
  style.setProperty('--euw-width', css);
  style.setProperty('--file-line-width', css);
  style.setProperty('--line-width', css);
  style.setProperty('--content-line-width', css);

  if (!useThemeVars) {
    for (const prop of THEME_VARS) style.removeProperty(prop);
    el.setAttribute('data-euw-width', '');
    return;
  }

  const half = `calc(50% - ${css} * 0.5)`;
  const vars: Record<string, string> = {
    '--max-width': '100%',
    '--content-margin-start': half,
    // Tables match the text column exactly (the drag padding above is zeroed).
    '--container-table-width': css,
    '--container-dataview-table-width': css,
    '--container-table-max-width': '100%',
    '--container-table-margin': 'auto',
    '--container-img-width': css,
    '--container-img-max-width': '100%',
    '--img-line-width': css,
    '--img-margin-start': half,
    '--container-chart-width': css,
    '--container-chart-max-width': '100%',
    '--container-map-width': css,
    '--container-map-max-width': '100%',
    '--container-iframe-width': css,
    '--container-iframe-max-width': '100%',
    '--table-drag-space': '0px',
    '--table-drag-padding': '0px',
  };
  for (const [prop, value] of Object.entries(vars)) style.setProperty(prop, value);
  el.setAttribute('data-euw-width', '');
}

export function clearWidthVars(el: HTMLElement): void {
  for (const prop of CSS_PROPS) el.style.removeProperty(prop);
  el.removeAttribute('data-euw-width');
}
