import { Product, ProductUnitType } from '../types';

export interface WireCatalogItemDefinition {
  productId: string;
  name: string;
  productName: string;
  brand: string;
  brandId: string;
  wireType: 'Branded' | 'Non-Branded';
  itemType: 'WIRE';
  category: 'CCTV';
  model: string;
  sku: string;
  variant: string;
  unitType: ProductUnitType;
  productCost: number;
  profitAmount: number;
  basePrice: number;
  gstRate: number;
  gstAmount: number;
  finalCustomerPrice: number;
  imageUrl: string;
  specifications: string;
  description: string;
  active: boolean;
  legacyAliasIds?: string[];
}

export const CANONICAL_WIRE_CATALOG: WireCatalogItemDefinition[] = [
  {
    productId: 'cpplus-cctv-wire-meter',
    name: 'CP Plus Wire',
    productName: 'CP Plus Wire',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    wireType: 'Branded',
    itemType: 'WIRE',
    category: 'CCTV',
    model: 'CP-WIR-3PLUS1',
    sku: 'CP-WIRE-3PLUS1',
    variant: '3+1 Shielded Pure Copper',
    unitType: 'Per Meter',
    productCost: 18,
    profitAmount: 6,
    basePrice: 24,
    gstRate: 18,
    gstAmount: 1.08,
    finalCustomerPrice: 25.08,
    imageUrl: 'https://images.unsplash.com/photo-1544725176-7c40e5a71c5e?w=600&auto=format&fit=crop&q=80',
    specifications: '3+1 Heavy Duty Shielded Pure Copper Coaxial Video and Power Wire for CCTV Systems. Zero signal loss, flame retardant PVC outer sheath.',
    description: 'CP Plus Premium 3+1 Shielded Coaxial CCTV Wire engineered for crisp video transmission, stable voltage delivery, and high longevity.',
    active: true,
    legacyAliasIds: ['proteq-hd-cable-3plus1-meter', 'proteq-hd-cable-3plus1']
  },
  {
    productId: 'dlink-cctv-wire-meter',
    name: 'D-Link Wire',
    productName: 'D-Link Wire',
    brand: 'D-Link',
    brandId: 'brand-dlink',
    wireType: 'Branded',
    itemType: 'WIRE',
    category: 'CCTV',
    model: 'DLINK-WIR-3PLUS1',
    sku: 'DLINK-WIRE-3PLUS1',
    variant: '3+1 Solid Oxygen-Free Copper',
    unitType: 'Per Meter',
    productCost: 20,
    profitAmount: 7,
    basePrice: 27,
    gstRate: 18,
    gstAmount: 1.26,
    finalCustomerPrice: 28.26,
    imageUrl: 'https://images.unsplash.com/photo-1544725176-7c40e5a71c5e?w=600&auto=format&fit=crop&q=80',
    specifications: 'D-Link High-Performance 3+1 CCTV Coaxial Copper Wire with flame retardant PVC jacket, 75-ohm coaxial impedance, high noise rejection.',
    description: 'D-Link Professional 3+1 CCTV Wire providing exceptional transmission quality with ultra-low signal attenuation for enterprise and home security.',
    active: true,
    legacyAliasIds: ['dlink-hd-cable-3plus1', 'dlink-wire-meter']
  },
  {
    productId: 'alloy-cctv-wire-meter',
    name: 'Alloy Wire (Non-Branded)',
    productName: 'Alloy Wire (Non-Branded)',
    brand: 'Alloy',
    brandId: 'brand-alloy',
    wireType: 'Non-Branded',
    itemType: 'WIRE',
    category: 'CCTV',
    model: 'ALLOY-WIR-3PLUS1',
    sku: 'ALLOY-WIRE-3PLUS1',
    variant: '3+1 Economy Copper-Clad Alloy',
    unitType: 'Per Meter',
    productCost: 12,
    profitAmount: 4,
    basePrice: 16,
    gstRate: 18,
    gstAmount: 0.72,
    finalCustomerPrice: 16.72,
    imageUrl: 'https://images.unsplash.com/photo-1544725176-7c40e5a71c5e?w=600&auto=format&fit=crop&q=80',
    specifications: 'Alloy Economy 3+1 CCTV Video and Power Cable for cost-effective surveillance installations. Copper-clad aluminum conductors with durable PVC coating.',
    description: 'Alloy Non-Branded 3+1 CCTV Wire offering dependable everyday performance for budget-friendly commercial and residential CCTV projects.',
    active: true,
    legacyAliasIds: ['alloy-hd-cable-3plus1', 'non-branded-cctv-wire']
  }
];

/**
 * Checks if a live product matches a canonical Wire definition
 */
export function isWireProduct(p?: Product | null): boolean {
  if (!p) return false;
  const itemType = (p.itemType || '').toUpperCase();
  if (itemType === 'WIRE' || itemType === 'CABLE') return true;
  const id = (p.id || p.productId || '').toLowerCase();
  if (id.includes('wire') || id.includes('cable-3plus1')) return true;
  const name = (p.name || p.productName || '').toLowerCase();
  return name.includes('wire') || name.includes('3+1 cable') || name.includes('3+1 wire');
}

/**
 * Matches a canonical wire definition with a live product from Firestore without creating duplicates.
 */
export function findWireInLiveProducts(
  def: WireCatalogItemDefinition,
  liveProducts: Product[]
): Product | undefined {
  // 1. Direct ID match
  const direct = liveProducts.find(p => p.id === def.productId || p.productId === def.productId);
  if (direct) return direct;

  // 2. Legacy alias ID match
  if (def.legacyAliasIds && def.legacyAliasIds.length > 0) {
    const aliasMatch = liveProducts.find(p => 
      def.legacyAliasIds!.includes(p.id) || def.legacyAliasIds!.includes(p.productId)
    );
    if (aliasMatch) return aliasMatch;
  }

  // 3. Brand & Wire identity match
  const defBrand = def.brand.toLowerCase();
  const defWireType = def.wireType.toLowerCase();

  return liveProducts.find(p => {
    if (!isWireProduct(p)) return false;
    const pBrand = (p.brand || '').toLowerCase();
    const pName = (p.name || p.productName || '').toLowerCase();
    const pWireType = (p.wireType || '').toLowerCase();

    // Check specific brand matching
    if (defBrand.includes('cp') && (pBrand.includes('cp') || pName.includes('cp plus') || pName.includes('cpplus'))) {
      return true;
    }
    if (defBrand.includes('d-link') && (pBrand.includes('d-link') || pBrand.includes('dlink') || pName.includes('d-link') || pName.includes('dlink'))) {
      return true;
    }
    if (defBrand.includes('alloy') && (pBrand.includes('alloy') || pWireType.includes('non-branded') || pName.includes('alloy'))) {
      return true;
    }

    return false;
  });
}
