export type Strength = 'strong-ai' | 'strong-real' | 'weak-real' | 'neutral' | 'model';

/** One piece of evidence. `key` is an i18n key (see src/i18n.ts). */
export interface Evidence {
  strength: Strength;
  key: string;
  params?: Record<string, string | number>;
}

export type Band = 'ai' | 'unsure' | 'real';

export interface Verdict {
  band: Band;
  /** Chance of AI, 0–100. null when a strong metadata signal decided the band, or no model score. */
  percent: number | null;
  reasonKey: string;
  reasonParams?: Record<string, string | number>;
  evidence: Evidence[];
  experimental: boolean;
}
