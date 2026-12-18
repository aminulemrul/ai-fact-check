import { describe, it, expect, vi } from 'vitest';
import { analyzeFile, type AnalyzeDeps } from '../src/analyze';
import { LIMITS } from '../src/config';

const bitmap = {} as ImageBitmap;
function deps(over: Partial<AnalyzeDeps> = {}): AnalyzeDeps {
  return {
    metadataEvidence: vi.fn(async () => []),
    c2paEvidence: vi.fn(async () => []),
    scoreImage: vi.fn(async () => 0.1),
    decodeImage: vi.fn(async () => bitmap),
    extractFrames: vi.fn(async () => []),
    ...over,
  };
}
const file = (name: string, type: string, size = 1000) => {
  const f = new File(['x'], name, { type });
  Object.defineProperty(f, 'size', { value: size });
  return f;
};
const signal = new AbortController().signal;

describe('analyzeFile', () => {
  it('image the browser cannot decode (e.g. HEIC in Chrome) → err.unreadable', async () => {
    const d = deps({ decodeImage: vi.fn(async () => { throw new Error('decode'); }) });
    expect(await analyzeFile(file('a.heic', 'image/heic'), d, signal)).toEqual({ error: 'err.unreadable' });
  });

  it('not an image or video → err.unsupported', async () => {
    expect(await analyzeFile(file('a.pdf', 'application/pdf'), deps(), signal)).toEqual({ error: 'err.unsupported' });
  });

  it('too big image or video → err.tooBig', async () => {
    expect(await analyzeFile(file('a.jpg', 'image/jpeg', LIMITS.imageMaxBytes + 1), deps(), signal)).toEqual({ error: 'err.tooBig' });
    expect(await analyzeFile(file('a.mp4', 'video/mp4', LIMITS.videoMaxBytes + 1), deps(), signal)).toEqual({ error: 'err.tooBig' });
  });

  it('image: metadata + C2PA + model are combined', async () => {
    const d = deps({ metadataEvidence: vi.fn(async () => [{ strength: 'weak-real' as const, key: 'ev.camera', params: { camera: 'X' } }]), scoreImage: vi.fn(async () => 0.95) });
    const r = await analyzeFile(file('a.jpg', 'image/jpeg'), d, signal);
    if ('error' in r) throw new Error('unexpected error');
    expect(r.band).toBe('ai');
    expect(r.percent).toBe(95);
    expect(r.evidence.map((e) => e.key)).toEqual(['ev.camera', 'ev.model']);
    expect(d.c2paEvidence).toHaveBeenCalled();
  });

  it('video: mean of frame scores, highest frame listed, C2PA read from the video', async () => {
    const scores = [0.2, 0.9, 0.3];
    const d = deps({
      extractFrames: vi.fn(async () => scores.map((_, i) => ({ time: i, bitmap }))),
      scoreImage: vi.fn(async () => scores.shift()!),
    });
    const r = await analyzeFile(file('v.mp4', 'video/mp4'), d, signal);
    if ('error' in r) throw new Error('unexpected error');
    expect(r.percent).toBe(47);
    expect(r.frames).toEqual([{ time: 0, percent: 20 }, { time: 1, percent: 90 }, { time: 2, percent: 30 }]);
    expect(r.evidence).toContainEqual({ strength: 'neutral', key: 'ev.videoMax', params: { percent: 90, frames: 3 } });
    expect(d.c2paEvidence).toHaveBeenCalled();
    expect(d.metadataEvidence).not.toHaveBeenCalled();
  });

  it('video frame percents are also kept within 2–98, the mean uses the raw scores', async () => {
    const scores = [0, 1];
    const d = deps({ extractFrames: vi.fn(async () => scores.map((_, i) => ({ time: i, bitmap }))), scoreImage: vi.fn(async () => scores.shift()!) });
    const r = await analyzeFile(file('v.mp4', 'video/mp4'), d, signal);
    if ('error' in r) throw new Error('unexpected error');
    expect(r.frames!.map((f) => f.percent)).toEqual([2, 98]);
    expect(r.percent).toBe(50);
    expect(r.evidence).toContainEqual({ strength: 'neutral', key: 'ev.videoMax', params: { percent: 98, frames: 2 } });
  });

  it('video the browser cannot play → err.unreadable', async () => {
    const d = deps({ extractFrames: vi.fn(async () => { throw new Error('video-unreadable'); }) });
    expect(await analyzeFile(file('v.mov', 'video/quicktime'), d, signal)).toEqual({ error: 'err.unreadable' });
  });

  it('model fails (download/offline) → metadata-only verdict with a "model failed" line', async () => {
    const d = deps({
      scoreImage: vi.fn(async () => { throw new Error('fetch failed'); }),
      c2paEvidence: vi.fn(async () => [{ strength: 'strong-ai' as const, key: 'ev.c2paAi', params: { tool: 'Firefly' } }]),
    });
    const r = await analyzeFile(file('a.jpg', 'image/jpeg'), d, signal);
    if ('error' in r) throw new Error('unexpected error');
    expect(r.band).toBe('ai');
    expect(r.evidence).toContainEqual({ strength: 'neutral', key: 'ev.modelFailed' });
    expect(r.modelFailed).toBe(true);
  });

  it('aborted run (second file dropped) → rejects with AbortError and does not score', async () => {
    const ac = new AbortController();
    ac.abort();
    const d = deps();
    await expect(analyzeFile(file('a.jpg', 'image/jpeg'), d, ac.signal)).rejects.toMatchObject({ name: 'AbortError' });
    expect(d.scoreImage).not.toHaveBeenCalled();
  });

  it('file with no type but a known extension is still accepted', async () => {
    const r = await analyzeFile(file('photo.JPG', ''), deps(), signal);
    expect('error' in r).toBe(false);
  });
});
