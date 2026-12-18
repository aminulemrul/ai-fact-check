import { describe, it, expect, vi, beforeEach } from 'vitest';

class FakeWorker {
  static last: FakeWorker;
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  listeners: ((e: MessageEvent) => void)[] = [];
  terminated = false;
  constructor() { FakeWorker.last = this; }
  postMessage() {}
  addEventListener(_: string, fn: (e: MessageEvent) => void) { this.listeners.push(fn); }
  removeEventListener(_: string, fn: (e: MessageEvent) => void) { this.listeners = this.listeners.filter((l) => l !== fn); }
  terminate() { this.terminated = true; }
  crash() { this.onerror?.({ message: 'worker died' } as ErrorEvent); }
}

describe('detector when the worker crashes', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal('Worker', FakeWorker);
    vi.stubGlobal('createImageBitmap', async () => ({}));
  });

  it('a crash while loading rejects loadDetector (no stuck spinner) and the next call starts a new worker', async () => {
    const { loadDetector } = await import('../src/model/detector');
    const p = loadDetector(() => {});
    const first = FakeWorker.last;
    first.crash();
    await expect(p).rejects.toThrow();
    expect(first.terminated).toBe(true);
    void loadDetector(() => {});
    expect(FakeWorker.last).not.toBe(first);
  });

  it('a crash while scoring rejects the waiting score', async () => {
    const { scoreImage } = await import('../src/model/detector');
    const p = scoreImage({} as ImageBitmap);
    await Promise.resolve();
    FakeWorker.last.crash();
    await expect(p).rejects.toThrow();
  });
});
