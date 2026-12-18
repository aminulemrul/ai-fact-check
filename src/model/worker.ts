/// <reference lib="webworker" />
import { pipeline, env, RawImage, type ImageClassificationPipeline } from '@huggingface/transformers';
import { MODELS } from '../config';
import { aiProbFromOutput, fixProcessor, type LabelScore } from './labels';

// Serve ONNX Runtime from this site, not from cdn.jsdelivr.net (Transformers.js' default).
import ortWasm from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url';
import ortMjs from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url';

env.allowLocalModels = false;
env.backends.onnx.wasm!.wasmPaths = { wasm: new URL(ortWasm, self.location.href).href, mjs: new URL(ortMjs, self.location.href).href };

export type WorkerIn = { type: 'load' } | { type: 'score'; id: number; image: ImageBitmap };
export type WorkerOut =
  | { type: 'progress'; loaded: number; total: number }
  | { type: 'ready'; device: 'wasm' }
  | { type: 'load-error'; message: string }
  | { type: 'score'; id: number; value: number }
  | { type: 'error'; id: number; message: string };

const post = (m: WorkerOut) => (self as DedicatedWorkerGlobalScope).postMessage(m);
let models: Promise<{ id: string; clf: ImageClassificationPipeline }[]> | null = null;

function load() {
  const files = new Map<string, { loaded: number; total: number }>();
  return Promise.all(
    MODELS.map(async (m) => {
      // q8 models run on WASM in every browser; WebGPU has patchy int8 support.
      const clf = (await pipeline('image-classification', m.id, {
        dtype: m.dtype,
        device: 'wasm',
        progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
          if (p.status !== 'progress' || !p.file) return;
          files.set(m.id + p.file, { loaded: p.loaded ?? 0, total: p.total ?? 0 });
          let loaded = 0, total = 0;
          for (const f of files.values()) { loaded += f.loaded; total += f.total; }
          post({ type: 'progress', loaded, total });
        },
      })) as ImageClassificationPipeline;
      fixProcessor((clf as unknown as { processor: { image_processor: { crop_size?: unknown; do_center_crop?: boolean } } }).processor.image_processor);
      return { id: m.id, clf };
    }),
  );
}

function toRaw(bitmap: ImageBitmap): RawImage {
  const c = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const d = ctx.getImageData(0, 0, c.width, c.height);
  return new RawImage(d.data, c.width, c.height, 4).rgb();
}

self.onmessage = async (e: MessageEvent<WorkerIn>) => {
  const msg = e.data;
  if (msg.type === 'load') {
    models ??= load();
    try {
      await models;
      post({ type: 'ready', device: 'wasm' });
    } catch (err) {
      models = null; // allow Retry
      post({ type: 'load-error', message: String(err) });
    }
    return;
  }
  try {
    if (!models) throw new Error('model not loaded');
    const loaded = await models;
    const img = toRaw(msg.image);
    const scores: number[] = [];
    for (const { id, clf } of loaded) {
      const out = (await clf(img, { top_k: null })) as LabelScore[];
      scores.push(aiProbFromOutput(out, id));
    }
    post({ type: 'score', id: msg.id, value: scores.reduce((a, b) => a + b, 0) / scores.length });
  } catch (err) {
    post({ type: 'error', id: msg.id, message: String(err) });
  }
};
