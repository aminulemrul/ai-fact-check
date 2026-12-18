import { describe, it, expect } from 'vitest';
import { readPngText, classifyPngText } from '../src/metadata/png';

function crc32(bytes: Uint8Array): number {
  let c = ~0;
  for (const b of bytes) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  out.set(new TextEncoder().encode(type), 4);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function buildPng(text: Record<string, string>, itxt: Record<string, string> = {}): ArrayBuffer {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])];
  parts.push(chunk('IHDR', new Uint8Array(13)));
  for (const [k, v] of Object.entries(text)) parts.push(chunk('tEXt', new Uint8Array([...enc.encode(k), 0, ...enc.encode(v)])));
  // iTXt: keyword\0 compFlag(0) compMethod(0) lang\0 translated\0 text
  for (const [k, v] of Object.entries(itxt)) parts.push(chunk('iTXt', new Uint8Array([...enc.encode(k), 0, 0, 0, 0, 0, ...enc.encode(v)])));
  parts.push(chunk('IEND', new Uint8Array()));
  const total = parts.reduce((n, p) => n + p.length, 0);
  const buf = new Uint8Array(total);
  let o = 0;
  for (const p of parts) { buf.set(p, o); o += p.length; }
  return buf.buffer;
}

describe('readPngText', () => {
  it('reads tEXt chunks', () => {
    const buf = buildPng({ parameters: 'a cat, Steps: 20, Sampler: Euler' });
    expect(readPngText(buf)).toEqual({ parameters: 'a cat, Steps: 20, Sampler: Euler' });
  });

  it('reads uncompressed iTXt chunks', () => {
    const buf = buildPng({}, { prompt: '{"3":{"class_type":"KSampler"}}' });
    expect(readPngText(buf)).toEqual({ prompt: '{"3":{"class_type":"KSampler"}}' });
  });

  it('returns {} for a non-PNG buffer', () => {
    expect(readPngText(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]).buffer)).toEqual({});
  });

  it('does not throw on a truncated PNG', () => {
    const buf = buildPng({ parameters: 'x' }).slice(0, 30);
    expect(() => readPngText(buf)).not.toThrow();
  });
});

describe('classifyPngText', () => {
  it.each(['parameters', 'prompt', 'workflow'])('"%s" chunk → strong AI (Stable Diffusion settings)', (key) => {
    expect(classifyPngText({ [key]: 'x' })).toEqual([{ strength: 'strong-ai', key: 'ev.sdParams' }]);
  });

  it('ordinary text chunks → nothing', () => {
    expect(classifyPngText({ Software: 'GIMP' })).toEqual([]);
  });
});
