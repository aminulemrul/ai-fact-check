import '@fontsource/noto-sans-bengali/bengali-400.css';
import '@fontsource/noto-sans-bengali/bengali-700.css';
import './style.css';
import { t, setLang, currentLang, type Lang } from './i18n';
import { render, type View } from './ui/render';
import { analyzeFile, type AnalyzeDeps } from './analyze';
import { metadataEvidence } from './metadata/exif';
import { c2paEvidence } from './metadata/c2pa';
import { extractFrames, fitSize, MAX_SIDE } from './video/frames';
import { loadDetector, scoreImage } from './model/detector';
import { MODEL_DOWNLOAD_MB } from './config';

const app = document.getElementById('app')!;
let view: View = { s: 'idle' };
let current: AbortController | null = null;

function show(v: View) {
  // Progress updates: only redraw the status line, so the preview doesn't reload.
  const status = app.querySelector('.status');
  if (v.s === 'working' && view.s === 'working' && view.previewUrl === v.previewUrl && status) {
    view = v;
    const tmp = document.createElement('div');
    tmp.innerHTML = render(v);
    status.replaceWith(tmp.querySelector('.status')!);
    return;
  }
  view = v;
  document.getElementById('title')!.textContent = t('ui.title');
  document.getElementById('foot')!.textContent = t('ui.privacy');
  document.title = `${t('ui.title')} — AI Fact Check`;
  document.querySelectorAll<HTMLButtonElement>('.lang button').forEach((b) => b.classList.toggle('on', b.dataset.lang === currentLang()));
  app.innerHTML = render(v);
  wire();
}

function frameThumb(bitmap: ImageBitmap): string {
  const c = document.createElement('canvas');
  const scale = 120 / Math.max(bitmap.width, bitmap.height);
  c.width = Math.round(bitmap.width * scale);
  c.height = Math.round(bitmap.height * scale);
  c.getContext('2d')!.drawImage(bitmap, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.7);
}

async function check(file: File) {
  current?.abort(); // a newer file replaces any run in progress
  const ac = new AbortController();
  current = ac;
  const oldUrl = view.s !== 'idle' ? view.previewUrl : null;
  const previewUrl = URL.createObjectURL(file);
  const working = (step: string, params?: Record<string, string | number>, download?: number) => {
    if (!ac.signal.aborted) show({ s: 'working', file, previewUrl, step, params, download });
  };
  working('ui.reading');
  if (oldUrl && oldUrl !== previewUrl) URL.revokeObjectURL(oldUrl); // only after the old preview left the page

  let framesTotal = 0, framesDone = 0;
  const thumbs: string[] = [];
  const deps: AnalyzeDeps = {
    metadataEvidence,
    c2paEvidence,
    decodeImage: async (f) => {
      // Shrink big photos right away: the model looks at ~224 px, full size only costs memory.
      const full = await createImageBitmap(f);
      const fit = fitSize(full.width, full.height, MAX_SIDE);
      if (!fit) return full;
      const small = await createImageBitmap(full, { ...fit, resizeQuality: 'high' });
      full.close();
      return small;
    },
    extractFrames: async (f, signal, count, max) => {
      const frames = await extractFrames(f, signal, count, max);
      framesTotal = frames.length;
      frames.forEach((fr) => thumbs.push(frameThumb(fr.bitmap)));
      return frames;
    },
    scoreImage: async (img) => {
      await loadDetector((loaded, total) => {
        if (total > 0) working('ui.downloading', { mb: MODEL_DOWNLOAD_MB, pct: Math.floor((100 * loaded) / total) }, (100 * loaded) / total);
      });
      if (framesTotal) working('ui.frames', { done: framesDone + 1, total: framesTotal });
      else working('ui.checking');
      const s = await scoreImage(img);
      framesDone++;
      return s;
    },
  };

  try {
    const result = await analyzeFile(file, deps, ac.signal);
    if (ac.signal.aborted) return; // a newer file took over
    show({ s: 'result', file, previewUrl, result, frameThumbs: thumbs });
  } catch (e) {
    if (ac.signal.aborted || (e as Error).name === 'AbortError') return;
    console.error(e);
    show({ s: 'result', file, previewUrl, result: { error: 'err.unreadable' } });
  }
}

function wire() {
  const input = document.getElementById('file') as HTMLInputElement | null;
  input?.addEventListener('change', () => input.files?.[0] && check(input.files[0]));
  const drop = document.getElementById('drop');
  drop?.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input?.click(); } });
  document.getElementById('again')?.addEventListener('click', () => {
    current?.abort();
    const old = view.s !== 'idle' ? view.previewUrl : null;
    show({ s: 'idle' });
    if (old) URL.revokeObjectURL(old);
  });
  document.getElementById('retry')?.addEventListener('click', () => view.s === 'result' && check(view.file));
}

// Drag & drop anywhere on the page, so a second file can replace the first at any time.
document.addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('dragging'); });
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dragging'); });
document.addEventListener('drop', (e) => {
  e.preventDefault();
  document.body.classList.remove('dragging');
  const f = e.dataTransfer?.files?.[0];
  if (f) check(f);
});
document.querySelectorAll<HTMLButtonElement>('.lang button').forEach((b) =>
  b.addEventListener('click', () => { setLang(b.dataset.lang as Lang); show(view); }),
);

setLang(currentLang());
show(view);
