import { describe, it, expect } from 'vitest';
import { classifyTags } from '../src/metadata/exif';

describe('classifyTags', () => {
  it('IPTC DigitalSourceType trainedAlgorithmicMedia → strong AI', () => {
    const ev = classifyTags({ DigitalSourceType: 'http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia' });
    expect(ev).toContainEqual({ strength: 'strong-ai', key: 'ev.iptcAi' });
  });

  it('compositeWithTrainedAlgorithmicMedia (phone AI eraser / Magic Editor) → "parts edited with AI", not "made by AI"', () => {
    const ev = classifyTags({ DigitalSourceType: 'http://cv.iptc.org/newscodes/digitalsourcetype/compositeWithTrainedAlgorithmicMedia' });
    expect(ev).toContainEqual({ strength: 'strong-ai', key: 'ev.iptcAiEdit' });
    expect(ev.some((e) => e.key === 'ev.iptcAi')).toBe(false);
  });

  it('Software naming an AI tool → strong AI with the tool name', () => {
    expect(classifyTags({ Software: 'Midjourney v6' })).toContainEqual({ strength: 'strong-ai', key: 'ev.aiSoftware', params: { tool: 'Midjourney v6' } });
  });

  it.each(['Stable Diffusion', 'DALL-E 3', 'DALL·E', 'Adobe Firefly', 'Imagen 3', 'ComfyUI', 'automatic1111', 'NovelAI', 'Leonardo.Ai', 'Ideogram', 'FLUX.1', 'Google Gemini', 'ChatGPT'])(
    'CreatorTool "%s" is recognised (case-insensitive)',
    (tool) => {
      expect(classifyTags({ CreatorTool: tool })).toContainEqual({ strength: 'strong-ai', key: 'ev.aiSoftware', params: { tool } });
    },
  );

  it.each(['Imagenomic Portraiture 3', 'Fluxus Editor', 'Geminiani Photo'])('"%s" (not an AI tool) is not matched by a substring', (tool) => {
    expect(classifyTags({ Software: tool }).some((e) => e.key === 'ev.aiSoftware')).toBe(false);
  });

  it('camera make/model → weak real evidence', () => {
    expect(classifyTags({ Make: 'Samsung', Model: 'SM-S918B', ExposureTime: 0.01 })).toEqual([
      { strength: 'weak-real', key: 'ev.camera', params: { camera: 'Samsung SM-S918B' } },
    ]);
  });

  it('model name that already starts with the make is not doubled', () => {
    expect(classifyTags({ Make: 'Canon', Model: 'Canon EOS R5' })).toEqual([
      { strength: 'weak-real', key: 'ev.camera', params: { camera: 'Canon EOS R5' } },
    ]);
  });

  it('ordinary editing software is not evidence', () => {
    expect(classifyTags({ Software: 'GIMP 2.10', Make: 'Apple', Model: 'iPhone 15' })).toEqual([
      { strength: 'weak-real', key: 'ev.camera', params: { camera: 'Apple iPhone 15' } },
    ]);
  });

  it('no metadata at all → neutral "no file information"', () => {
    expect(classifyTags(null)).toEqual([{ strength: 'neutral', key: 'ev.noMetadata' }]);
    expect(classifyTags({})).toEqual([{ strength: 'neutral', key: 'ev.noMetadata' }]);
  });

  it('metadata present but nothing telling → no evidence', () => {
    expect(classifyTags({ ImageWidth: 800, ImageHeight: 600 })).toEqual([]);
  });
});
