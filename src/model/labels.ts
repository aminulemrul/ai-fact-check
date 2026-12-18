export interface LabelScore {
  label: string;
  score: number;
}

/** Which output label means "AI-generated" for each supported model (checked with scripts/eval.mjs --raw). */
const AI_LABEL: Record<string, string> = {
  'onnx-community/CommunityForensics-DeepfakeDet-ViT-ONNX': 'LABEL_1',
  'amrita-detectly/detect-ai-image-v1': 'artificial',
};

/** Chance of AI (0–1) from an image-classification pipeline output (top_k: null). */
export function aiProbFromOutput(output: LabelScore[], modelId: string): number {
  const label = AI_LABEL[modelId];
  if (!label) throw new Error(`no AI label known for model ${modelId}`);
  const hit = output.find((o) => o.label === label);
  if (!hit) throw new Error(`model ${modelId} returned no "${label}" label`);
  return hit.score;
}

/**
 * CommunityForensics resizes to 440 and expects a 384 center crop, but its config leaves
 * do_center_crop unset, so Transformers.js would feed 440×440 and the model crashes.
 */
export function fixProcessor(ip: { crop_size?: unknown; do_center_crop?: boolean }): void {
  if (ip.crop_size && !ip.do_center_crop) ip.do_center_crop = true;
}
