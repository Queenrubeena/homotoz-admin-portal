import { Product } from '../types';

export interface NvrCatalogItemDefinition {
  productId: string;
  name: string;
  brand: 'CP Plus' | 'Prama';
  channels: '4CH' | '8CH' | '16CH' | '32CH';
  model: string;
  sku: string;
  variant: string;
  specifications: string;
  description: string;
  productCost: number;
  profitAmount: number;
  gstRate: number;
  unitType: string;
  imageUrl: string;
  active: boolean;
  legacyAliasIds?: string[];
}

export const CANONICAL_CP_PLUS_NVR_CATALOG: NvrCatalogItemDefinition[] = [
  {
    productId: 'cpplus-hd-dvr-4ch',
    name: 'CP Plus 4CH NVR',
    brand: 'CP Plus',
    channels: '4CH',
    model: 'CP-UVR-0401E1-CS',
    sku: 'CP-UVR-0401E1-CS',
    variant: '4 Channel Network Video Recorder',
    specifications: '4-Channel Video Recording, 1080p Lite / 720p Support, H.265+ Compression, 1 SATA Port up to 6TB, HDMI & VGA Output, Mobile App Live View',
    description: 'CP Plus 4-Channel High Definition Network Video Recorder with H.265+ encoding and mobile remote streaming.',
    productCost: 2300,
    profitAmount: 650,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['cpplus-hd-dvr-4ch', 'cpplus-nvr-4ch']
  },
  {
    productId: 'cpplus-hd-dvr-8ch',
    name: 'CP Plus 8CH NVR',
    brand: 'CP Plus',
    channels: '8CH',
    model: 'CP-UVR-0801E1-CS',
    sku: 'CP-UVR-0801E1-CS',
    variant: '8 Channel Network Video Recorder',
    specifications: '8-Channel Video Recording, 1080p Lite Support, H.265+ Video Compression, 1 SATA Port up to 6TB, HDMI & VGA Simultaneous Output, Mobile App Live View',
    description: 'CP Plus 8-Channel Surveillance Network Video Recorder for medium commercial and residential setups.',
    productCost: 2900,
    profitAmount: 800,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['cpplus-hd-dvr-8ch', 'cpplus-nvr-8ch']
  },
  {
    productId: 'cpplus-hd-dvr-16ch',
    name: 'CP Plus 16CH NVR',
    brand: 'CP Plus',
    channels: '16CH',
    model: 'CP-UVR-1601E1-CS',
    sku: 'CP-UVR-1601E1-CS',
    variant: '16 Channel Network Video Recorder',
    specifications: '16-Channel Video Recording, 1080p Lite Support, H.265+ Compression, 2 SATA Ports up to 16TB, HDMI & VGA Output, Mobile App Live View',
    description: 'CP Plus 16-Channel Commercial Video Recorder for enterprise, offices, and multi-camera installations.',
    productCost: 5200,
    profitAmount: 1400,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['cpplus-hd-dvr-16ch', 'cpplus-nvr-16ch']
  }
];

export const CANONICAL_PRAMA_NVR_CATALOG: NvrCatalogItemDefinition[] = [
  {
    productId: 'proteq-hd-dvr-4ch',
    name: 'Prama 4CH NVR',
    brand: 'Prama',
    channels: '4CH',
    model: 'PRA-DVR-04CH-5M',
    sku: 'PRA-DVR-04CH-5M',
    variant: '4 Channel Network Video Recorder',
    specifications: '4-Channel HD Video Recording, H.265+ Compression, 5MP Resolution Support, HDMI/VGA Output, Mobile App Live Streaming',
    description: 'Prama 4-Channel High-Definition Video Recorder with real-time remote monitoring and smart motion alert support.',
    productCost: 4000,
    profitAmount: 680,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['proteq-hd-dvr-4ch', 'prama-hd-dvr-4ch', 'prama-nvr-4ch']
  },
  {
    productId: 'proteq-hd-dvr-8ch',
    name: 'Prama 8CH NVR',
    brand: 'Prama',
    channels: '8CH',
    model: 'PRA-DVR-08CH-5M',
    sku: 'PRA-DVR-08CH-5M',
    variant: '8 Channel Network Video Recorder',
    specifications: '8-Channel HD Video Recording, H.265+ Pro Encoding, Audio over Coax Support, Cloud P2P App Sync, 1 SATA up to 8TB',
    description: 'Prama 8-Channel Surveillance NVR engineered for medium homes, retail shops, and commercial offices.',
    productCost: 4500,
    profitAmount: 765,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['proteq-hd-dvr-8ch', 'prama-hd-dvr-8ch', 'prama-nvr-8ch']
  },
  {
    productId: 'proteq-hd-dvr-16ch',
    name: 'Prama 16CH NVR',
    brand: 'Prama',
    channels: '16CH',
    model: 'PRA-DVR-16CH-5M',
    sku: 'PRA-DVR-16CH-5M',
    variant: '16 Channel Network Video Recorder',
    specifications: '16-Channel Video Recording, 2 SATA Port Support (up to 16TB), Smart AI Motion Detection, Multi-screen Live Display',
    description: 'Prama 16-Channel Commercial Video Recorder for warehouses, educational campuses, and industrial sites.',
    productCost: 7500,
    profitAmount: 1275,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['proteq-hd-dvr-16ch', 'prama-hd-dvr-16ch', 'prama-nvr-16ch']
  }
];

export const ALL_CANONICAL_NVR_CATALOG: NvrCatalogItemDefinition[] = [
  ...CANONICAL_CP_PLUS_NVR_CATALOG,
  ...CANONICAL_PRAMA_NVR_CATALOG
];

/**
 * Matches a canonical NVR definition with a live product from Firestore without creating duplicates.
 * Checks by productId or legacyAliasIds.
 */
export function findNvrInLiveProducts(
  def: NvrCatalogItemDefinition,
  liveProducts: Product[]
): Product | undefined {
  if (!liveProducts || liveProducts.length === 0) return undefined;

  // 1. Direct exact ID match
  const direct = liveProducts.find(
    (p) => p.id === def.productId || p.productId === def.productId
  );
  if (direct) return direct;

  // 2. Legacy alias match
  if (def.legacyAliasIds && def.legacyAliasIds.length > 0) {
    const aliasMatch = liveProducts.find((p) => {
      const pId = p.id || p.productId || '';
      return def.legacyAliasIds!.includes(pId);
    });
    if (aliasMatch) return aliasMatch;
  }

  // 3. Fallback match by brand + channels
  return liveProducts.find((p) => {
    const pBrand = (p.brand || '').trim().toLowerCase();
    const targetBrand = def.brand.toLowerCase();
    const isBrand =
      targetBrand === 'prama'
        ? pBrand.includes('prama') || pBrand.includes('proteq') || p.id?.includes('proteq') || p.id?.includes('prama')
        : pBrand.includes('cp') || p.id?.includes('cpplus');

    if (!isBrand) return false;

    const pChannels = (p.channels || '').toUpperCase().replace(/\s+/g, '');
    const defChannels = def.channels.toUpperCase().replace(/\s+/g, '');

    const nameOrModel = `${p.name || ''} ${p.productName || ''} ${p.model || ''}`.toUpperCase();
    const matchesChan = pChannels === defChannels || nameOrModel.includes(defChannels);

    return matchesChan;
  });
}
