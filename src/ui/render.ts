import { t, num } from '../i18n';
import { MODEL_EXPERIMENTAL, LIMITS } from '../config';
import type { AnalyzeResult } from '../analyze';

export type View =
  | { s: 'idle' }
  | { s: 'working'; file: File; previewUrl: string; step: string; params?: Record<string, string | number>; download?: number }
  | { s: 'result'; file: File; previewUrl: string; result: AnalyzeResult; frameThumbs?: string[] };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function preview(file: File, url: string): string {
  return file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv)$/i.test(file.name)
    ? `<video class="preview" src="${url}" controls muted playsinline></video>`
    : `<img class="preview" src="${url}" alt="" />`;
}

export function render(v: View): string {
  if (v.s === 'idle') {
    return `
      <p class="tagline">${esc(t('ui.tagline'))}</p>
      <label class="drop" id="drop" tabindex="0">
        <input type="file" id="file" accept="image/*,video/*" hidden />
        <div class="drop-icon">⬆</div>
        <div class="drop-main">${esc(t('ui.drop'))}</div>
        <div class="drop-or">${esc(t('ui.or'))}</div>
        <span class="btn">${esc(t('ui.pick'))}</span>
        <div class="drop-formats">${esc(t('ui.formats'))}</div>
      </label>
      <section class="how"><h2>${esc(t('ui.howTitle'))}</h2><p>${esc(t('ui.how', { frames: LIMITS.frames }))}</p></section>`;
  }

  if (v.s === 'working') {
    const bar = v.download !== undefined
      ? `<div class="bar"><div style="width:${v.download}%"></div></div>`
      : `<div class="spinner" aria-hidden="true"></div>`;
    return `
      <div class="card working">
        ${preview(v.file, v.previewUrl)}
        <div class="status">${bar}<p>${esc(t(v.step, v.params))}</p></div>
      </div>`;
  }

  const r = v.result;
  if ('error' in r) {
    return `
      <div class="card error">
        <p class="err">${esc(t(r.error))}</p>
        <button class="btn" id="again">${esc(t('ui.again'))}</button>
      </div>`;
  }

  const pct = r.percent;
  const meter = pct === null ? '' : `
      <div class="meter"><div style="width:${pct}%"></div></div>
      <div class="pct"><b>${num(pct)}%</b> ${esc(t('ui.chance'))}</div>`;
  const reason = t(r.reasonKey, r.reasonParams);
  const items = r.evidence.map((e) => {
    const exp = e.strength === 'model' && r.experimental ? ` <span class="tag">${esc(t('ui.experimental'))}</span>` : '';
    return `<li class="ev-${e.strength}">${esc(t(e.key, e.params))}${exp}</li>`;
  }).join('');
  const frames = r.frames && r.frames.length
    ? `<h3>${esc(t('ui.framesTitle'))}</h3><div class="frames">${r.frames.map((f, i) => `
        <figure>${v.frameThumbs?.[i] ? `<img src="${v.frameThumbs[i]}" alt="" />` : ''}
          <figcaption><span class="${f.percent >= 50 ? 'hi' : 'lo'}">${num(f.percent)}%</span> · ${esc(t('ui.sec', { n: Math.round(f.time) }))}</figcaption></figure>`).join('')}</div>`
    : '';
  const retry = r.modelFailed ? `<button class="btn ghost" id="retry">${esc(t('ui.retry'))}</button>` : '';
  const expNote = MODEL_EXPERIMENTAL && r.evidence.some((e) => e.strength === 'model')
    ? `<p class="note">${esc(t('ui.experimentalNote'))}</p>` : '';

  return `
    <div class="card result band-${r.band}">
      <div class="result-top">
        ${preview(v.file, v.previewUrl)}
        <div class="verdict">
          <div class="band">${esc(t('band.' + r.band))}</div>
          <div class="reason">${esc(reason)}</div>
          ${meter}
        </div>
      </div>
      ${frames}
      <h3>${esc(t('ui.why'))}</h3>
      <ul class="evidence">${items}</ul>
      ${expNote}
      <p class="warn">⚠ ${esc(t('ui.warning'))}</p>
      <div class="actions">${retry}<button class="btn" id="again">${esc(t('ui.again'))}</button></div>
    </div>`;
}
