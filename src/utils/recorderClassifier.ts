import { Product } from '../types';

export type RecorderClassification = 'DVR' | 'NVR' | 'AMBIGUOUS';
export type RecorderBrand = 'CP Plus' | 'Prama' | 'Hikvision';

/**
 * Checks if a catalog item is a video recorder (DVR or NVR).
 */
export function isRecorderProduct(p: Partial<Product>): boolean {
  if (!p) return false;

  const itemType = String(p.itemType || '').toUpperCase().trim();
  const prodType = String(p.productType || '').toUpperCase().trim();
  const recType = String(p.recorderType || p.recordingType || (p as any).deviceType || '').toUpperCase().trim();
  const name = String(p.name || p.productName || '').toUpperCase();
  const model = String(p.model || '').toUpperCase();
  const variant = String(p.variant || '').toUpperCase();
  const sc = String(p.subCategory || '').toUpperCase();

  if (itemType === 'DVR_NVR' || itemType === 'DVR' || itemType === 'NVR' || itemType === 'RECORDER') return true;
  if (prodType === 'DVR_NVR' || prodType === 'DVR' || prodType === 'NVR' || prodType === 'RECORDER') return true;
  if (recType === 'DVR' || recType === 'NVR') return true;
  if (sc === 'DVR' || sc === 'NVR' || sc === 'DVR_NVR') return true;

  // Exclude racks, cables, power supplies, or accessories that happen to mention DVR/NVR in description
  if (itemType === 'RACK' || itemType === 'CABLE' || itemType === 'WIRE' || itemType === 'STORAGE' || itemType === 'POWER_SUPPLY' || itemType === 'CONNECTOR') {
    return false;
  }

  // Model & title matches for standalone recorders
  if (name.includes('DVR') || name.includes('NVR') || name.includes('RECORDER')) return true;
  if (model.includes('UVR') || model.includes('DVR') || model.includes('NVR') || model.includes('HGHI') || model.includes('HQHI')) return true;
  if (variant.includes('DVR') || variant.includes('NVR')) return true;

  return false;
}

/**
 * Normalizes recorder brand strictly to canonical CP Plus, Prama, or Hikvision.
 * Normalizes legacy Proteq brand/ids to Prama (zero Proteq exposed in UI).
 */
export function getRecorderBrand(p: Partial<Product>): RecorderBrand {
  const b = String(p.brand || '').trim().toLowerCase();
  const bId = String(p.brandId || '').trim().toLowerCase();
  const pId = String(p.id || p.productId || '').trim().toLowerCase();
  const name = String(p.name || p.productName || '').toLowerCase();

  if (b.includes('cp') || bId.includes('cp') || pId.includes('cpplus') || name.includes('cp plus')) {
    return 'CP Plus';
  }

  if (b.includes('hik') || bId.includes('hik') || pId.includes('hikvision') || name.includes('hikvision')) {
    return 'Hikvision';
  }

  // Prama (including legacy proteq documents)
  if (b.includes('prama') || b.includes('proteq') || bId.includes('prama') || bId.includes('proteq') || pId.includes('proteq') || pId.includes('prama') || name.includes('prama')) {
    return 'Prama';
  }

  return 'CP Plus';
}

/**
 * Canonical classification rule:
 * Evaluates recorderType, recordingType, deviceType, productType, itemType, name, model, variant.
 * DOES NOT rely on productId name alone!
 * Returns 'DVR', 'NVR', or 'AMBIGUOUS' (flagged for review without guessing).
 */
export function classifyRecorderType(p: Partial<Product>): RecorderClassification {
  // 1. Explicit admin-assigned canonical fields take top priority
  const explicitRec = String(p.recorderType || p.recordingType || (p as any).deviceType || '').toUpperCase().trim();
  if (explicitRec === 'NVR') return 'NVR';
  if (explicitRec === 'DVR') return 'DVR';

  const explicitProd = String(p.productType || '').toUpperCase().trim();
  if (explicitProd === 'NVR') return 'NVR';
  if (explicitProd === 'DVR') return 'DVR';

  // 2. Inspect text metadata (Name, Variant, Model, Specifications)
  const name = String(p.name || p.productName || '').toUpperCase();
  const variant = String(p.variant || '').toUpperCase();
  const model = String(p.model || '').toUpperCase();
  const specs = String(p.specifications || p.specification || p.description || '').toUpperCase();

  const isNvrByNameOrVariant = 
    name.includes('NVR') || 
    name.includes('NETWORK VIDEO RECORDER') || 
    variant.includes('NVR') || 
    variant.includes('NETWORK VIDEO RECORDER');

  const isDvrByNameOrVariant = 
    name.includes('DVR') || 
    name.includes('DIGITAL VIDEO RECORDER') || 
    name.includes('TURBO HD') || 
    name.includes('HD DVR') ||
    variant.includes('DVR') || 
    variant.includes('DIGITAL VIDEO RECORDER') ||
    variant.includes('HD DVR');

  // Check hardware model conventions:
  // CP Plus: CP-UVR-* = DVR (Universal Video Recorder for Coaxial/HD), CP-NVR-* = NVR
  // Hikvision: DS-72**HGHI/HQHI/HUHI = Turbo HD DVR, DS-76**/DS-77**/DS-71**NI = Network NVR
  // Prama: PRA-DVR-* = DVR, PRA-NVR-* = NVR
  const isDvrByModel = 
    model.includes('UVR') || 
    model.includes('DVR') || 
    model.includes('HGHI') || 
    model.includes('HQHI') || 
    model.includes('HUHI');

  const isNvrByModel = 
    model.includes('NVR') || 
    (model.startsWith('DS-76') && model.includes('NI')) || 
    (model.startsWith('DS-77') && model.includes('NI')) || 
    (model.startsWith('DS-71') && model.includes('NI'));

  // Synthesis
  const hasNvrIndicator = isNvrByNameOrVariant || isNvrByModel;
  const hasDvrIndicator = isDvrByNameOrVariant || isDvrByModel;

  if (hasNvrIndicator && !hasDvrIndicator) {
    return 'NVR';
  }

  if (hasDvrIndicator && !hasNvrIndicator) {
    return 'DVR';
  }

  // If both are indicated (e.g. combined "DVR / NVR" title) or neither, evaluate specs
  if (specs.includes('IP CAMERA') && specs.includes('POE') && !specs.includes('BNC') && !specs.includes('COAXIAL')) {
    return 'NVR';
  }
  if (specs.includes('BNC') || specs.includes('COAXIAL') || specs.includes('AUDIO OVER COAX')) {
    return 'DVR';
  }

  // Ambiguous: DO NOT guess. Flag for admin review.
  return 'AMBIGUOUS';
}

/**
 * Extracts normalized channels from product (e.g. '4CH', '8CH', '16CH', '32CH')
 */
export function extractRecorderChannels(p: Partial<Product>): string {
  if (p.channels) return String(p.channels).toUpperCase().replace(/\s+/g, '');
  const str = `${p.name || ''} ${p.productName || ''} ${p.model || ''} ${p.variant || ''}`.toUpperCase();
  if (/32\s*(CH|CHANNEL)/i.test(str) || /3201/i.test(str)) return '32CH';
  if (/16\s*(CH|CHANNEL)/i.test(str) || /1601/i.test(str) || /7216/i.test(str)) return '16CH';
  if (/8\s*(CH|CHANNEL)/i.test(str) || /0801/i.test(str) || /7208/i.test(str)) return '8CH';
  if (/4\s*(CH|CHANNEL)/i.test(str) || /0401/i.test(str) || /7204/i.test(str)) return '4CH';
  return '4CH';
}
