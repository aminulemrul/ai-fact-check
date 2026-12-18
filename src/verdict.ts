import { THRESHOLDS, EXPERIMENTAL_THRESHOLDS } from './config';
import type { Band, Evidence, Verdict } from './types';

/** Percent shown to people: never 0 or 100, because no check is certain. */
export const shownPercent = (score: number): number => Math.min(98, Math.max(2, Math.round(score * 100)));

/**
 * Combine metadata evidence and the model's chance-of-AI score (0–1, or null) into a verdict.
 * Strong metadata decides the band on its own (AI label beats camera signature);
 * weak evidence is listed but never moves the band.
 */
export function decideVerdict(
  evidence: Evidence[],
  aiScore: number | null,
  opts: { experimental?: boolean } = {},
): Verdict {
  const experimental = opts.experimental ?? false;
  const all = [...evidence];
  const percent = aiScore === null ? null : shownPercent(aiScore);
  if (percent !== null) all.push({ strength: 'model', key: 'ev.model', params: { percent } });

  const strongAi = evidence.find((e) => e.strength === 'strong-ai');
  if (strongAi) {
    return { band: 'ai', percent: null, reasonKey: 'reason.aiLabel', reasonParams: strongAi.params, evidence: all, experimental };
  }
  const strongReal = evidence.find((e) => e.strength === 'strong-real');
  if (strongReal) {
    return { band: 'real', percent: null, reasonKey: 'reason.cameraSigned', reasonParams: strongReal.params, evidence: all, experimental };
  }
  if (aiScore === null) {
    return { band: 'unsure', percent: null, reasonKey: 'reason.noModel', evidence: all, experimental };
  }

  const t = experimental ? EXPERIMENTAL_THRESHOLDS : THRESHOLDS;
  const band: Band = aiScore >= t.ai ? 'ai' : aiScore < t.real ? 'real' : 'unsure';
  return { band, percent, reasonKey: 'reason.model', evidence: all, experimental };
}
