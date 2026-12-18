import { LIMITS, MODEL_EXPERIMENTAL } from './config';
import { decideVerdict, shownPercent } from './verdict';
import type { Evidence, Verdict } from './types';

export interface AnalyzeDeps {
  metadataEvidence: (f: File) => Promise<Evidence[]>;
  c2paEvidence: (f: File) => Promise<Evidence[]>;
  /** Chance of AI 0–1; takes ownership of the bitmap. */
  scoreImage: (img: ImageBitmap) => Promise<number>;
  decodeImage: (f: File) => Promise<ImageBitmap>;
  extractFrames: (f: File, signal: AbortSignal, count: number, maxSeconds: number) => Promise<{ time: number; bitmap: ImageBitmap }[]>;
}

export type AnalyzeResult =
  | (Verdict & { kind: 'image' | 'video'; frames?: { time: number; percent: number }[]; modelFailed: boolean })
  | { error: 'err.unreadable' | 'err.tooBig' | 'err.unsupported' };

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|avif|bmp|heic|heif)$/i;
const VIDEO_EXT = /\.(mp4|m4v|webm|mov|mkv|ogv)$/i;

function kindOf(f: File): 'image' | 'video' | null {
  if (f.type.startsWith('image/')) return 'image';
  if (f.type.startsWith('video/')) return 'video';
  if (!f.type && IMAGE_EXT.test(f.name)) return 'image';
  if (!f.type && VIDEO_EXT.test(f.name)) return 'video';
  return null;
}

export async function analyzeFile(file: File, deps: AnalyzeDeps, signal: AbortSignal): Promise<AnalyzeResult> {
  signal.throwIfAborted();
  const kind = kindOf(file);
  if (!kind) return { error: 'err.unsupported' };
  if (file.size > (kind === 'image' ? LIMITS.imageMaxBytes : LIMITS.videoMaxBytes)) return { error: 'err.tooBig' };

  const evidence: Evidence[] = [];
  let aiScore: number | null = null;
  let modelFailed = false;
  let frames: { time: number; percent: number }[] | undefined;

  if (kind === 'image') {
    let bitmap: ImageBitmap;
    try {
      bitmap = await deps.decodeImage(file);
    } catch {
      return { error: 'err.unreadable' };
    }
    signal.throwIfAborted();
    const [c2pa, meta] = await Promise.all([deps.c2paEvidence(file), deps.metadataEvidence(file)]);
    evidence.push(...c2pa, ...meta);
    signal.throwIfAborted();
    try {
      aiScore = await deps.scoreImage(bitmap);
    } catch (e) {
      console.warn('model failed', e);
      modelFailed = true;
    }
  } else {
    const c2paP = deps.c2paEvidence(file);
    let grabbed: { time: number; bitmap: ImageBitmap }[];
    try {
      grabbed = await deps.extractFrames(file, signal, LIMITS.frames, LIMITS.videoMaxSeconds);
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e;
      return { error: 'err.unreadable' };
    }
    evidence.push(...(await c2paP));
    frames = [];
    const raw: number[] = [];
    for (const { time, bitmap } of grabbed) {
      signal.throwIfAborted();
      try {
        const score = await deps.scoreImage(bitmap);
        raw.push(score);
        frames.push({ time, percent: shownPercent(score) });
      } catch (e) {
        console.warn('model failed', e);
        modelFailed = true;
        grabbed.forEach((g) => g.bitmap.close?.());
        break;
      }
    }
    if (!modelFailed && frames.length) {
      aiScore = raw.reduce((a, b) => a + b, 0) / raw.length;
      evidence.push({ strength: 'neutral', key: 'ev.videoMax', params: { percent: Math.max(...frames.map((f) => f.percent)), frames: frames.length } });
    }
  }
  signal.throwIfAborted();
  if (modelFailed) evidence.push({ strength: 'neutral', key: 'ev.modelFailed' });
  const verdict = decideVerdict(evidence, aiScore, { experimental: MODEL_EXPERIMENTAL });
  return { ...verdict, kind, frames: modelFailed ? undefined : frames, modelFailed };
}
