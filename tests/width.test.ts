import { describe, expect, it } from 'vitest';
import {
  applyScale,
  isWidthMap,
  normalizeWidth,
  parseWidth,
  serializeWidth,
  widthToCss,
} from '../src/width';

describe('parseWidth', () => {
  it('treats numbers as pixels', () => {
    expect(parseWidth(760)).toEqual({ value: 760, unit: 'px' });
  });

  it('parses numeric strings, units and whitespace', () => {
    expect(parseWidth('760')).toEqual({ value: 760, unit: 'px' });
    expect(parseWidth('760px')).toEqual({ value: 760, unit: 'px' });
    expect(parseWidth('60%')).toEqual({ value: 60, unit: '%' });
    expect(parseWidth('45rem')).toEqual({ value: 45, unit: 'rem' });
    expect(parseWidth('  60 % ')).toEqual({ value: 60, unit: '%' });
  });

  it('clamps values into the unit range', () => {
    expect(parseWidth(99999)).toEqual({ value: 3000, unit: 'px' });
    expect(parseWidth('5%')).toEqual({ value: 20, unit: '%' });
  });

  it('rejects invalid input', () => {
    expect(parseWidth('wide')).toBeNull();
    expect(parseWidth('')).toBeNull();
    expect(parseWidth(-10)).toBeNull();
    expect(parseWidth('40vw')).toBeNull();
    expect(parseWidth(null)).toBeNull();
  });
});

describe('normalizeWidth', () => {
  it('keeps width objects and normalizes raw values', () => {
    expect(normalizeWidth({ value: 800, unit: 'px' })).toEqual({ value: 800, unit: 'px' });
    expect(normalizeWidth({ value: 60, unit: '%' })).toEqual({ value: 60, unit: '%' });
    expect(normalizeWidth('55%')).toEqual({ value: 55, unit: '%' });
  });

  it('rejects broken objects', () => {
    expect(normalizeWidth({ value: Number.NaN, unit: 'px' })).toBeNull();
    expect(normalizeWidth({ value: 10, unit: 'vw' })).toBeNull();
  });
});

describe('serializeWidth', () => {
  it('writes px as numbers and keeps units', () => {
    expect(serializeWidth({ value: 800, unit: 'px' })).toBe(800);
    expect(serializeWidth({ value: 60, unit: '%' })).toBe('60%');
    expect(serializeWidth({ value: 45.5, unit: 'rem' })).toBe('45.5rem');
  });
});

describe('widthToCss', () => {
  it('passes px and rem through', () => {
    expect(widthToCss({ value: 800, unit: 'px' }, 1200)).toBe('800px');
    expect(widthToCss({ value: 45, unit: 'rem' }, 1200)).toBe('45rem');
  });

  it('resolves percentages against the pane', () => {
    expect(widthToCss({ value: 60, unit: '%' }, 1200)).toBe('720px');
    expect(widthToCss({ value: 60, unit: '%' }, 600)).toBe('360px');
  });
});

describe('applyScale', () => {
  it('scales px and rem', () => {
    expect(applyScale({ value: 800, unit: 'px' }, 0.45)).toEqual({ value: 360, unit: 'px' });
    expect(applyScale({ value: 40, unit: 'rem' }, 0.5)).toEqual({ value: 20, unit: 'rem' });
  });

  it('leaves percentages alone', () => {
    expect(applyScale({ value: 80, unit: '%' }, 0.5)).toEqual({ value: 80, unit: '%' });
  });

  it('clamps to the unit range', () => {
    expect(applyScale({ value: 800, unit: 'px' }, 0.01)).toEqual({ value: 200, unit: 'px' });
    expect(applyScale({ value: 800, unit: 'px' }, 10)).toEqual({ value: 3000, unit: 'px' });
  });
});

describe('isWidthMap', () => {
  it('distinguishes per-device maps from scalar widths', () => {
    expect(isWidthMap({ default: 800, phone: 500 })).toBe(true);
    expect(isWidthMap(800)).toBe(false);
    expect(isWidthMap('60%')).toBe(false);
    expect(isWidthMap({ value: 800, unit: 'px' })).toBe(false);
    expect(isWidthMap([800])).toBe(false);
  });
});
