/** Chance-of-AI cut-offs. >= ai → "Likely AI"; < real → "Likely real"; between → "Unsure". */
export const THRESHOLDS = { ai: 0.8, real: 0.4 };
/** Used instead of THRESHOLDS when the model is marked experimental (wider "Unsure"). */
export const EXPERIMENTAL_THRESHOLDS = { ai: 0.9, real: 0.25 };
/** true: sample test (README) showed < 75% on photo-realistic AI images, so the model score is labelled experimental. */
export const MODEL_EXPERIMENTAL = true;

export const LIMITS = {
  videoMaxBytes: 300 * 1024 * 1024,
  videoMaxSeconds: 180,
  frames: 16,
  imageMaxBytes: 50 * 1024 * 1024,
};

export interface ModelConfig {
  id: string;
  dtype: 'fp32' | 'fp16' | 'q8' | 'int8' | 'uint8' | 'q4' | 'bnb4' | 'q4f16';
}

/** Chosen with scripts/eval.mjs (see README). Download is ~163 MB, cached by the browser after the first visit. */
export const MODELS: ModelConfig[] = [{ id: 'amrita-detectly/detect-ai-image-v1', dtype: 'q8' }];
export const MODEL_DOWNLOAD_MB = 163;
