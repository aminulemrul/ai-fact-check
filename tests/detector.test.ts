import { describe, it, expect } from 'vitest';
import { aiProbFromOutput, fixProcessor } from '../src/model/labels';

const CF = 'onnx-community/CommunityForensics-DeepfakeDet-ViT-ONNX';
const AMRITA = 'amrita-detectly/detect-ai-image-v1';

describe('aiProbFromOutput', () => {
  it('detect-ai-image-v1: "artificial" is the AI score', () => {
    expect(aiProbFromOutput([{ label: 'human', score: 0.1 }, { label: 'artificial', score: 0.9 }], AMRITA)).toBe(0.9);
  });

  it('CommunityForensics: LABEL_1 is the AI score', () => {
    expect(aiProbFromOutput([{ label: 'LABEL_0', score: 0.3 }, { label: 'LABEL_1', score: 0.7 }], CF)).toBe(0.7);
  });

  it('unknown model → throws', () => {
    expect(() => aiProbFromOutput([{ label: 'fake', score: 1 }], 'someone/else')).toThrow();
  });

  it('expected label missing from the output → throws', () => {
    expect(() => aiProbFromOutput([{ label: 'LABEL_0', score: 1 }], CF)).toThrow();
  });
});

describe('fixProcessor', () => {
  it('turns on center crop when a crop size is configured but cropping is off', () => {
    const ip: { crop_size?: number; do_center_crop?: boolean } = { crop_size: 384 };
    fixProcessor(ip);
    expect(ip.do_center_crop).toBe(true);
  });

  it('leaves processors without a crop size alone', () => {
    const ip: { crop_size?: number; do_center_crop?: boolean } = {};
    fixProcessor(ip);
    expect(ip.do_center_crop).toBeUndefined();
  });
});
