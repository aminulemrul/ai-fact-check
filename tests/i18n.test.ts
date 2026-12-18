import { describe, it, expect, beforeEach } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { t, setLang, getLang, STRINGS } from '../src/i18n';

function srcFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? srcFiles(p) : p.endsWith('.ts') ? [p] : [];
  });
}

describe('i18n', () => {
  beforeEach(() => setLang('en'));

  it('every ev./reason./band./err. key used in src exists in Bangla and English', () => {
    const used = new Set<string>();
    for (const f of srcFiles('src')) {
      for (const m of readFileSync(f, 'utf8').matchAll(/['`]((?:ev|reason|band|err)\.[A-Za-z]+)['`]/g)) used.add(m[1]);
    }
    expect(used.size).toBeGreaterThan(15);
    for (const k of used) {
      expect(STRINGS.en[k], `en missing ${k}`).toBeTruthy();
      expect(STRINGS.bn[k], `bn missing ${k}`).toBeTruthy();
    }
  });

  it('Bangla and English have the same keys', () => {
    expect(Object.keys(STRINGS.bn).sort()).toEqual(Object.keys(STRINGS.en).sort());
  });

  it('fills params', () => {
    expect(t('ev.model', { percent: 87 })).toContain('87%');
    expect(t('ev.aiSoftware', { tool: 'Midjourney v6' })).toContain('Midjourney v6');
  });

  it('Bangla uses Bangla digits for numbers', () => {
    setLang('bn');
    expect(t('ev.model', { percent: 87 })).toContain('৮৭%');
  });

  it('Bangla does not change digits inside names', () => {
    setLang('bn');
    expect(t('ev.aiSoftware', { tool: 'Midjourney v6' })).toContain('Midjourney v6');
  });

  it('unknown key → the key itself', () => {
    expect(t('nope.nothing')).toBe('nope.nothing');
  });

  it('default language is Bangla', () => {
    expect(getLang(undefined)).toBe('bn');
  });
});
