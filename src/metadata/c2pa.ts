/*
 * Shapes relied on (from @contentauth/c2pa-types ManifestStore / c2pa-rs JSON):
 *   store.active_manifest: string label
 *   store.manifests[label].claim_generator_info[0].name | claim_generator ("Name c2pa-rs/x.y")
 *   store.manifests[label].signature_info.issuer
 *   store.manifests[label].assertions[] { label: 'c2pa.actions' | 'c2pa.actions.v2', data.actions[].digitalSourceType }
 *   store.validation_state: 'Invalid' | 'Valid' | 'Trusted'  (Trusted needs trust anchors; we configure none,
 *   so a camera credential is only weak evidence unless the state says Trusted)
 */
import type { Evidence } from '../types';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null;

const AI_FULL = /(trainedAlgorithmicMedia|trainedAlgorithmicData)$/;
const AI_EDIT = /compositeWithTrainedAlgorithmicMedia$/;
const CAPTURE = /(digitalCapture|computationalCapture)$/;

function toolName(m: Obj): string {
  const info = m.claim_generator_info;
  if (Array.isArray(info) && isObj(info[0]) && typeof info[0].name === 'string') return info[0].name;
  if (typeof m.claim_generator === 'string') return m.claim_generator.split(' ')[0];
  return '?';
}

function sourceTypes(m: Obj): string[] {
  const out: string[] = [];
  for (const a of Array.isArray(m.assertions) ? m.assertions : []) {
    if (!isObj(a) || typeof a.label !== 'string' || !a.label.startsWith('c2pa.actions')) continue;
    const actions = isObj(a.data) && Array.isArray(a.data.actions) ? a.data.actions : [];
    for (const act of actions) if (isObj(act) && typeof act.digitalSourceType === 'string') out.push(act.digitalSourceType);
  }
  return out;
}

/** Classify a C2PA manifest store (Reader.manifestStore() result). Pure. */
export function classifyManifestStore(store: unknown): Evidence[] {
  if (!isObj(store) || typeof store.active_manifest !== 'string' || !isObj(store.manifests)) return [];
  const m = store.manifests[store.active_manifest];
  if (!isObj(m)) return [];
  if (store.validation_state === 'Invalid') return [{ strength: 'neutral', key: 'ev.c2paInvalid' }];

  const tool = toolName(m);
  const sources = sourceTypes(m);
  if (sources.some((s) => AI_EDIT.test(s))) return [{ strength: 'strong-ai', key: 'ev.c2paAiEdit', params: { tool } }];
  if (sources.some((s) => AI_FULL.test(s))) return [{ strength: 'strong-ai', key: 'ev.c2paAi', params: { tool } }];
  if (sources.some((s) => CAPTURE.test(s))) {
    const issuer = (isObj(m.signature_info) && typeof m.signature_info.issuer === 'string' && m.signature_info.issuer) || tool;
    return store.validation_state === 'Trusted'
      ? [{ strength: 'strong-real', key: 'ev.c2paCamera', params: { issuer } }]
      : [{ strength: 'weak-real', key: 'ev.c2paCameraUntrusted', params: { issuer } }];
  }
  return [{ strength: 'neutral', key: 'ev.c2paPresent', params: { tool } }];
}

let c2paPromise: Promise<unknown> | null = null;

/** Browser: read Content Credentials from a file. Any failure → [] (logged). */
export async function c2paEvidence(file: File): Promise<Evidence[]> {
  try {
    const lib = await import('@contentauth/c2pa-web');
    if (!c2paPromise) {
      const wasmSrc = (await import('@contentauth/c2pa-web/resources/c2pa.wasm?url')).default;
      c2paPromise = lib.createC2pa({ wasmSrc });
    }
    const c2pa = (await c2paPromise) as Parameters<typeof lib.Reader.fromBlob>[0];
    // Never fetch a manifest from a URL inside the file: that would tell a third party someone is checking it.
    const reader = await lib.Reader.fromBlob(c2pa, file.type || undefined, file, new lib.Context({ verify: { remoteManifestFetch: false } }));
    if (!reader) return [];
    try {
      return classifyManifestStore(await reader.manifestStore());
    } finally {
      await reader.free?.();
    }
  } catch (e) {
    console.warn('c2pa read failed', e);
    return [];
  }
}
