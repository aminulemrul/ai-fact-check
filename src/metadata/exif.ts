import type { Evidence } from '../types';
import { readPngText, classifyPngText } from './png';

const AI_TOOLS = [
  'midjourney', 'stable diffusion', 'dall-e', 'dall·e', 'firefly', 'imagen', 'comfyui', 'automatic1111',
  'novelai', 'leonardo', 'ideogram', 'flux', 'gemini', 'chatgpt',
];

const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Whole-word match, so "Imagenomic" doesn't count as Imagen. */
const wordMatch = (text: string, word: string) =>
  new RegExp(`(^|[^\\p{L}\\p{N}])${escRe(word)}($|[^\\p{L}])`, 'iu').test(text);

function str(v: unknown): string | undefined {
  if (typeof v === 'string') return v.trim() || undefined;
  if (v && typeof v === 'object' && 'value' in v && typeof (v as { value: unknown }).value === 'string') {
    return (v as { value: string }).value.trim() || undefined; // XMP lang-alt
  }
  return undefined;
}

/** Turn parsed EXIF/XMP/IPTC tags (exifr merged output) into evidence. */
export function classifyTags(tags: Record<string, unknown> | null): Evidence[] {
  if (!tags || Object.keys(tags).length === 0) return [{ strength: 'neutral', key: 'ev.noMetadata' }];
  const ev: Evidence[] = [];

  const source = str(tags.DigitalSourceType);
  if (source && /compositeWithTrainedAlgorithmicMedia$/i.test(source)) ev.push({ strength: 'strong-ai', key: 'ev.iptcAiEdit' });
  else if (source && /(^|\/)trainedAlgorithmicMedia$/i.test(source)) ev.push({ strength: 'strong-ai', key: 'ev.iptcAi' });

  for (const field of ['Software', 'CreatorTool']) {
    const tool = str(tags[field]);
    if (tool && AI_TOOLS.some((t) => wordMatch(tool, t))) {
      ev.push({ strength: 'strong-ai', key: 'ev.aiSoftware', params: { tool } });
      break;
    }
  }

  const make = str(tags.Make);
  const model = str(tags.Model);
  if (make || model) {
    const camera = make && model && !model.toLowerCase().startsWith(make.toLowerCase()) ? `${make} ${model}` : (model ?? make)!;
    ev.push({ strength: 'weak-real', key: 'ev.camera', params: { camera } });
  }
  return ev;
}

/** Browser: read EXIF/XMP/IPTC (and PNG text chunks) from a file. Never throws. */
export async function metadataEvidence(file: File): Promise<Evidence[]> {
  let tags: Record<string, unknown> | null = null;
  try {
    const exifr = (await import('exifr')).default;
    tags = (await exifr.parse(file, { tiff: true, exif: true, xmp: true, iptc: true, mergeOutput: true })) ?? null;
  } catch (e) {
    console.warn('exifr failed', e);
  }
  const ev = classifyTags(tags);
  if (file.type === 'image/png') {
    try {
      const png = classifyPngText(readPngText(await file.arrayBuffer()));
      if (png.length) return [...png, ...ev.filter((e) => e.key !== 'ev.noMetadata')];
    } catch (e) {
      console.warn('png text failed', e);
    }
  }
  return ev;
}
