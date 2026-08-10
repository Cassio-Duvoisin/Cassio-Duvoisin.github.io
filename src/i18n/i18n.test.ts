import { describe, it, expect } from 'vitest';
import pt from './locales/pt.json';
import en from './locales/en.json';

/** Recursively collect dotted key paths of a nested object. */
function keyPaths(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const path = prefix ? `${prefix}.${k}` : k;
    return v && typeof v === 'object' ? keyPaths(v as Record<string, unknown>, path) : [path];
  });
}

describe('i18n locale parity', () => {
  it('PT and EN have identical key sets', () => {
    const ptKeys = keyPaths(pt).sort();
    const enKeys = keyPaths(en).sort();
    expect(enKeys).toEqual(ptKeys);
  });
});
