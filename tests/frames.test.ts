import { describe, it, expect } from 'vitest';
import { frameTimes, fitSize } from '../src/video/frames';

describe('frameTimes', () => {
  it('10 s video → 16 increasing times inside the video', () => {
    const t = frameTimes(10, 16, 180);
    expect(t).toHaveLength(16);
    expect(t[0]).toBeGreaterThan(0);
    expect(t[15]).toBeLessThan(10);
    for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThan(t[i - 1]);
    expect(t[0]).toBeCloseTo(10 / 32); // centre of the first slice
  });

  it('long video → only the first 180 s', () => {
    const t = frameTimes(600, 16, 180);
    expect(t).toHaveLength(16);
    expect(Math.max(...t)).toBeLessThan(180);
  });

  it('2 s video still gives 16 frames inside it', () => {
    const t = frameTimes(2, 16, 180);
    expect(t).toHaveLength(16);
    expect(t.every((x) => x > 0 && x < 2)).toBe(true);
  });

  it.each([0, -1, NaN, Infinity])('unusable duration %s → no frames', (d) => {
    expect(frameTimes(d, 16, 180)).toEqual([]);
  });
});

describe('fitSize', () => {
  it('caps the long side, keeping the shape', () => {
    expect(fitSize(4000, 3000, 1024)).toEqual({ resizeWidth: 1024, resizeHeight: 768 });
    expect(fitSize(2160, 3840, 1024)).toEqual({ resizeWidth: 576, resizeHeight: 1024 });
  });
  it('small images are not resized', () => {
    expect(fitSize(800, 600, 1024)).toBeNull();
  });
});
