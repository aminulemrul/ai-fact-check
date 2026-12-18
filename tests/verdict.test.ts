import { describe, it, expect } from 'vitest';
import { decideVerdict } from '../src/verdict';
import type { Evidence } from '../src/types';

const firefly: Evidence = { strength: 'strong-ai', key: 'ev.c2paAi', params: { tool: 'Adobe Firefly' } };
const leica: Evidence = { strength: 'strong-real', key: 'ev.c2paCamera', params: { issuer: 'Leica' } };
const camera: Evidence = { strength: 'weak-real', key: 'ev.camera', params: { camera: 'Samsung' } };

describe('decideVerdict', () => {
  it('model score 0.87 with no strong evidence → Likely AI 87%', () => {
    const v = decideVerdict([], 0.87);
    expect(v.band).toBe('ai');
    expect(v.percent).toBe(87);
    expect(v.reasonKey).toBe('reason.model');
  });

  it('percent is always chance of AI, also for Likely real', () => {
    const v = decideVerdict([], 0.13);
    expect(v.band).toBe('real');
    expect(v.percent).toBe(13);
  });

  it('never shows 0% or 100% (no tool is certain): shown percent is kept within 2–98', () => {
    expect(decideVerdict([], 0.9999).percent).toBe(98);
    expect(decideVerdict([], 0.0001).percent).toBe(2);
    expect(decideVerdict([], 0.0001).evidence).toContainEqual({ strength: 'model', key: 'ev.model', params: { percent: 2 } });
    expect(decideVerdict([], 0.9999).band).toBe('ai');
  });

  it('threshold edges: 0.40 unsure, 0.80 ai, 0.3999 real', () => {
    expect(decideVerdict([], 0.4).band).toBe('unsure');
    expect(decideVerdict([], 0.8).band).toBe('ai');
    expect(decideVerdict([], 0.3999).band).toBe('real');
  });

  it('AI label decides even when the model says 10%, and the model line is still shown', () => {
    const v = decideVerdict([firefly], 0.1);
    expect(v.band).toBe('ai');
    expect(v.percent).toBeNull();
    expect(v.reasonKey).toBe('reason.aiLabel');
    expect(v.reasonParams).toEqual({ tool: 'Adobe Firefly' });
    expect(v.evidence).toContainEqual({ strength: 'model', key: 'ev.model', params: { percent: 10 } });
  });

  it('signed camera credential decides Likely real even when the model says 95%', () => {
    const v = decideVerdict([leica], 0.95);
    expect(v.band).toBe('real');
    expect(v.percent).toBeNull();
    expect(v.reasonKey).toBe('reason.cameraSigned');
  });

  it('strong AI evidence wins over strong real evidence', () => {
    expect(decideVerdict([leica, firefly], 0.5).band).toBe('ai');
  });

  it('no model score and no strong evidence → Unsure without a percent', () => {
    const v = decideVerdict([], null);
    expect(v.band).toBe('unsure');
    expect(v.percent).toBeNull();
    expect(v.reasonKey).toBe('reason.noModel');
    expect(v.evidence.some((e) => e.strength === 'model')).toBe(false);
  });

  it('experimental mode widens Unsure', () => {
    expect(decideVerdict([], 0.85, { experimental: true }).band).toBe('unsure');
    const v = decideVerdict([], 0.92, { experimental: true });
    expect(v.band).toBe('ai');
    expect(v.experimental).toBe(true);
    expect(decideVerdict([], 0.3, { experimental: true }).band).toBe('unsure');
  });

  it('weak camera evidence does not move the band', () => {
    const v = decideVerdict([camera], 0.85);
    expect(v.band).toBe('ai');
    expect(v.evidence).toContainEqual(camera);
  });
});
