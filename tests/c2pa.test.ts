import { describe, it, expect } from 'vitest';
import { classifyManifestStore } from '../src/metadata/c2pa';

const IPTC = 'http://cv.iptc.org/newscodes/digitalsourcetype/';

function store(opts: { source?: string; generator?: string; issuer?: string; state?: 'Valid' | 'Invalid' | 'Trusted'; v2?: boolean }) {
  return {
    active_manifest: 'urn:m1',
    validation_state: opts.state ?? 'Valid',
    manifests: {
      'urn:m1': {
        claim_generator_info: [{ name: opts.generator ?? 'Adobe Firefly', version: '3' }],
        signature_info: { issuer: opts.issuer ?? 'Adobe Inc.' },
        assertions: [
          { label: 'stds.schema-org.CreativeWork', data: {} },
          {
            label: opts.v2 ? 'c2pa.actions.v2' : 'c2pa.actions',
            data: { actions: [{ action: 'c2pa.created', ...(opts.source ? { digitalSourceType: opts.source } : {}) }] },
          },
        ],
      },
    },
  };
}

describe('classifyManifestStore', () => {
  it('created by trained algorithmic media → strong AI with the generator name', () => {
    expect(classifyManifestStore(store({ source: IPTC + 'trainedAlgorithmicMedia' }))).toEqual([
      { strength: 'strong-ai', key: 'ev.c2paAi', params: { tool: 'Adobe Firefly' } },
    ]);
  });

  it('also reads c2pa.actions.v2 and the c2pa trainedAlgorithmicData code', () => {
    expect(classifyManifestStore(store({ source: 'http://c2pa.org/digitalsourcetype/trainedAlgorithmicData', v2: true }))[0]).toMatchObject({
      strength: 'strong-ai', key: 'ev.c2paAi',
    });
  });

  it('composite with AI → strong AI, "edited with AI"', () => {
    expect(classifyManifestStore(store({ source: IPTC + 'compositeWithTrainedAlgorithmicMedia' }))).toEqual([
      { strength: 'strong-ai', key: 'ev.c2paAiEdit', params: { tool: 'Adobe Firefly' } },
    ]);
  });

  it('camera capture with a trusted signature → strong real with the signer', () => {
    expect(classifyManifestStore(store({ source: IPTC + 'digitalCapture', generator: 'Leica M11-P', issuer: 'Leica Camera AG', state: 'Trusted' }))).toEqual([
      { strength: 'strong-real', key: 'ev.c2paCamera', params: { issuer: 'Leica Camera AG' } },
    ]);
  });

  it('camera capture signed by an unknown (untrusted) signer → only weak real', () => {
    expect(classifyManifestStore(store({ source: IPTC + 'digitalCapture', issuer: 'Someone', state: 'Valid' }))).toEqual([
      { strength: 'weak-real', key: 'ev.c2paCameraUntrusted', params: { issuer: 'Someone' } },
    ]);
  });

  it('invalid signature → neutral, never strong', () => {
    expect(classifyManifestStore(store({ source: IPTC + 'trainedAlgorithmicMedia', state: 'Invalid' }))).toEqual([
      { strength: 'neutral', key: 'ev.c2paInvalid' },
    ]);
  });

  it('a manifest with no source type → neutral "has credentials" line with the tool', () => {
    expect(classifyManifestStore(store({ generator: 'Photoshop' }))).toEqual([
      { strength: 'neutral', key: 'ev.c2paPresent', params: { tool: 'Photoshop' } },
    ]);
  });

  it('falls back to claim_generator when claim_generator_info is missing', () => {
    const s = store({ source: IPTC + 'trainedAlgorithmicMedia' });
    const m = s.manifests['urn:m1'] as Record<string, unknown>;
    delete m.claim_generator_info;
    m.claim_generator = 'OpenAI-API c2pa-rs/0.31';
    expect(classifyManifestStore(s)[0]).toEqual({ strength: 'strong-ai', key: 'ev.c2paAi', params: { tool: 'OpenAI-API' } });
  });

  it('no store / no active manifest → nothing', () => {
    expect(classifyManifestStore(null)).toEqual([]);
    expect(classifyManifestStore({ manifests: {} })).toEqual([]);
  });
});
