// Run the detector models on samples/real and samples/ai and report accuracy.
// Usage: node scripts/eval.mjs [--raw]   (needs the git-ignored samples/ folder)
import { pipeline } from '@huggingface/transformers';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { aiProbFromOutput, fixProcessor } from '../src/model/labels.ts';

const CANDIDATES = [
  { id: 'onnx-community/CommunityForensics-DeepfakeDet-ViT-ONNX', dtype: 'fp16' },
  { id: 'amrita-detectly/detect-ai-image-v1', dtype: 'q8' },
];
const raw = process.argv.includes('--raw');
const dirs = { real: 'samples/real', ai: 'samples/ai' };

const files = Object.entries(dirs).flatMap(([truth, d]) =>
  readdirSync(d).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).map((f) => ({ truth, path: join(d, f), name: f })),
);
const pick = raw ? [files.find((f) => f.truth === 'ai'), files.find((f) => f.truth === 'real')] : files;

for (const c of CANDIDATES) {
  const clf = await pipeline('image-classification', c.id, { dtype: c.dtype });
  fixProcessor(clf.processor.image_processor);
  console.log(`\n== ${c.id} (${c.dtype})`);
  for (const f of pick) {
    const out = await clf(f.path, { top_k: null });
    if (raw) console.log(f.truth, f.name, JSON.stringify(out));
    else f[c.id] = out;
  }
}
if (!raw) {
  const rows = [];
  for (const f of files) {
    const scores = CANDIDATES.map((c) => aiProbFromOutput(f[c.id], c.id));
    rows.push({ ...f, scores, mean: scores.reduce((a, b) => a + b, 0) / scores.length });
  }
  const acc = (sel, get, subset = rows) => {
    const s = subset.map((r) => ({ r, p: get(r) }));
    const correct = s.filter(({ r, p }) => (r.truth === 'ai' ? p >= 0.5 : p < 0.5)).length;
    const banded = s.map(({ r, p }) => (p >= 0.8 ? 'ai' : p < 0.4 ? 'real' : 'unsure'));
    const wrong = s.filter(({ r }, i) => banded[i] !== 'unsure' && banded[i] !== r.truth).length;
    const unsure = banded.filter((b) => b === 'unsure').length;
    return `${sel.padEnd(28)} acc@0.5 ${((100 * correct) / s.length).toFixed(0)}%  | bands: wrong ${wrong}, unsure ${unsure} of ${s.length}`;
  };
  const isComp = (r) => /^(cmp|shot)_/.test(r.name);
  CANDIDATES.forEach((c, i) => {
    console.log(acc(c.id.split('/')[1], (r) => r.scores[i]));
    if (rows.some(isComp)) console.log(acc('  compressed only', (r) => r.scores[i], rows.filter(isComp)));
  });
  console.log(acc('mean of both', (r) => r.mean));
  if (rows.some(isComp)) console.log(acc('  compressed only', (r) => r.mean, rows.filter(isComp)));
  for (const r of rows) console.log(r.truth.padEnd(5), r.scores.map((s) => s.toFixed(2)).join(' '), r.name.slice(0, 60));
}
