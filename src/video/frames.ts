/** Times (s) at the centre of `count` equal slices of the first `maxSeconds` of the video. */
export function frameTimes(duration: number, count: number, maxSeconds: number): number[] {
  if (!Number.isFinite(duration) || duration <= 0 || count <= 0) return [];
  const d = Math.min(duration, maxSeconds);
  return Array.from({ length: count }, (_, i) => ((i + 0.5) * d) / count);
}

/** Size to pass to createImageBitmap so the long side is at most `max` px; null when already small. */
export function fitSize(w: number, h: number, max: number): { resizeWidth: number; resizeHeight: number } | null {
  if (Math.max(w, h) <= max) return null;
  const k = max / Math.max(w, h);
  return { resizeWidth: Math.round(w * k), resizeHeight: Math.round(h * k) };
}

/** The model looks at ~224 px; anything above this only costs memory. */
export const MAX_SIDE = 1024;

function once(el: HTMLVideoElement, event: string, signal: AbortSignal, ms = 15000): Promise<void> {
  return new Promise((resolve, reject) => {
    const done = (fn: () => void) => () => {
      clearTimeout(timer);
      el.removeEventListener(event, ok);
      el.removeEventListener('error', bad);
      signal.removeEventListener('abort', abort);
      fn();
    };
    const ok = done(resolve);
    const bad = done(() => reject(new Error('video-unreadable')));
    const abort = done(() => reject(new DOMException('aborted', 'AbortError')));
    const timer = setTimeout(bad, ms);
    el.addEventListener(event, ok, { once: true });
    el.addEventListener('error', bad, { once: true });
    signal.addEventListener('abort', abort, { once: true });
  });
}

/** Browser: grab frames at frameTimes() positions. Rejects with Error('video-unreadable'). */
export async function extractFrames(
  file: File,
  signal: AbortSignal,
  count: number,
  maxSeconds: number,
): Promise<{ time: number; bitmap: ImageBitmap }[]> {
  const url = URL.createObjectURL(file);
  const frames: { time: number; bitmap: ImageBitmap }[] = [];
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  try {
    const meta = once(video, 'loadeddata', signal);
    video.src = url;
    await meta;
    const times = frameTimes(video.duration, count, maxSeconds);
    if (!times.length || !video.videoWidth) throw new Error('video-unreadable');
    for (const time of times) {
      const seeked = once(video, 'seeked', signal);
      video.currentTime = time;
      await seeked;
      const fit = fitSize(video.videoWidth, video.videoHeight, MAX_SIDE);
      frames.push({ time, bitmap: await createImageBitmap(video, fit ? { ...fit, resizeQuality: 'high' } : {}) });
    }
    return frames;
  } catch (e) {
    frames.forEach((f) => f.bitmap.close());
    throw e;
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}
