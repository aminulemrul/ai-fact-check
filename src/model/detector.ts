import type { WorkerIn, WorkerOut } from './worker';

let worker: Worker | null = null;
let ready: Promise<void> | null = null;
let nextId = 1;
const pending = new Map<number, { resolve: (v: number) => void; reject: (e: Error) => void }>();
let loadReject: ((e: Error) => void) | null = null;
let progressCb: ((loaded: number, total: number) => void) | null = null;

function getWorker(): Worker {
  if (worker) return worker;
  const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  worker = w;
  // Worker failed to load or died: fail everything waiting on it, and start fresh next time.
  w.onerror = (e) => {
    const err = new Error('detector worker crashed: ' + ((e as ErrorEvent).message || 'unknown'));
    w.terminate();
    if (worker === w) worker = null;
    ready = null;
    loadReject?.(err);
    loadReject = null;
    for (const p of pending.values()) p.reject(err);
    pending.clear();
  };
  w.onmessageerror = w.onerror as never;
  w.onmessage = (e: MessageEvent<WorkerOut>) => {
    const m = e.data;
    if (m.type === 'progress') progressCb?.(m.loaded, m.total);
    else if (m.type === 'score' || m.type === 'error') {
      const p = pending.get(m.id);
      pending.delete(m.id);
      if (m.type === 'score') p?.resolve(m.value);
      else p?.reject(new Error(m.message));
    }
  };
  return w;
}

/** Download (first time) and start the model. Rejects on failure; calling again retries. */
export function loadDetector(onProgress: (loadedBytes: number, totalBytes: number) => void): Promise<void> {
  progressCb = onProgress;
  if (ready) return ready;
  const w = getWorker();
  ready = new Promise<void>((resolve, reject) => {
    loadReject = reject;
    const onMsg = (e: MessageEvent<WorkerOut>) => {
      if (e.data.type === 'ready') { w.removeEventListener('message', onMsg); resolve(); }
      if (e.data.type === 'load-error') { w.removeEventListener('message', onMsg); ready = null; reject(new Error(e.data.message)); }
    };
    w.addEventListener('message', onMsg);
    w.postMessage({ type: 'load' } satisfies WorkerIn);
  });
  return ready;
}

/** Chance of AI (0–1) for one image. The bitmap is transferred (unusable afterwards). */
export async function scoreImage(img: ImageBitmap | Blob): Promise<number> {
  const bitmap = img instanceof Blob ? await createImageBitmap(img) : img;
  const id = nextId++;
  return new Promise<number>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ type: 'score', id, image: bitmap } satisfies WorkerIn, [bitmap]);
  });
}
