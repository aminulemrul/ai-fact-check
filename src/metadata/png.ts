import type { Evidence } from '../types';

const SIG = [137, 80, 78, 71, 13, 10, 26, 10];
const SD_KEYS = new Set(['parameters', 'prompt', 'workflow']);

/** Read uncompressed tEXt and iTXt chunks of a PNG. Non-PNG or damaged input → what could be read. */
export function readPngText(buf: ArrayBuffer): Record<string, string> {
  const bytes = new Uint8Array(buf);
  const out: Record<string, string> = {};
  if (bytes.length < 8 || SIG.some((b, i) => bytes[i] !== b)) return out;
  const dv = new DataView(buf);
  const dec = new TextDecoder();
  let o = 8;
  while (o + 8 <= bytes.length) {
    const len = dv.getUint32(o);
    const type = dec.decode(bytes.subarray(o + 4, o + 8));
    const start = o + 8;
    const end = start + len;
    if (end > bytes.length) break;
    const data = bytes.subarray(start, end);
    if (type === 'tEXt') {
      const z = data.indexOf(0);
      if (z > 0) out[dec.decode(data.subarray(0, z))] = dec.decode(data.subarray(z + 1));
    } else if (type === 'iTXt') {
      const z = data.indexOf(0);
      // keyword \0 compressionFlag compressionMethod lang \0 translated \0 text
      if (z > 0 && data[z + 1] === 0) {
        const langEnd = data.indexOf(0, z + 3);
        const transEnd = langEnd < 0 ? -1 : data.indexOf(0, langEnd + 1);
        if (transEnd >= 0) out[dec.decode(data.subarray(0, z))] = dec.decode(data.subarray(transEnd + 1));
      }
    } else if (type === 'IEND') break;
    o = end + 4; // skip CRC
  }
  return out;
}

/** Stable Diffusion tools (A1111, ComfyUI, …) store their settings in these chunks. */
export function classifyPngText(text: Record<string, string>): Evidence[] {
  return Object.keys(text).some((k) => SD_KEYS.has(k)) ? [{ strength: 'strong-ai', key: 'ev.sdParams' }] : [];
}
