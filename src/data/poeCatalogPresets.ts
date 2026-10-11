import { Product, CCTVItemGroup, ProductUnitType } from '../types';

export interface PoeCatalogItemDefinition {
  productId: string;
  name: string;
  itemType: CCTVItemGroup;
  category: 'CCTV';
  subCategory: 'IP';
  productType: 'POE Switch';
  brand: string;
  brandId: string;
  model: string;
  sku: string;
  variant: string;
  channels: '4CH' | '8CH';
  specifications: string;
  description: string;
  productCost: number;
  profitAmount: number;
  gstRate: number;
  unitType: ProductUnitType;
  imageUrl: string;
  legacyAliasIds?: string[];
  active: boolean;
}

/**
 * Canonical Master Definitions for IP CCTV PoE Switches (4CH and 8CH).
 * Canonical pricing:
 * gstAmount = profitAmount * 0.18
 * finalCustomerPrice = productCost + profitAmount + gstAmount
 */
export const CANONICAL_POE_PRESETS: PoeCatalogItemDefinition[] = [
  {
    productId: 'cctv-ip-poe-4ch',
    name: 'POE 4 Channel',
    itemType: 'POWER_SUPPLY',
    category: 'CCTV',
    subCategory: 'IP',
    productType: 'POE Switch',
    brand: 'Prama',
    brandId: 'brand-prama',
    model: 'PRA-POE-04CH-100M',
    sku: 'POE-4CH-100M',
    variant: '4 Port PoE Switch (10/100M)',
    channels: '4CH',
    specifications: '4 PoE 10/100M Ports (IEEE 802.3af/at) + 2 Uplink Ethernet Ports, 65W Total Power Budget, 250m Long Distance Transmission Mode, 4KV Surge Protection, Metal Housing',
    description: 'Prama 4-Port PoE Network Switch engineered specifically for IP security cameras with plug-and-play operation and centralized power delivery.',
    productCost: 1450,
    profitAmount: 450,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['cctv-ip-poe-4ch', 'proteq-ip-poe-4ch', 'poe-4ch', 'poe-switch-4ch'],
    active: true
  },
  {
    productId: 'cctv-ip-poe-8ch',
    name: 'POE 8 Channel',
    itemType: 'POWER_SUPPLY',
    category: 'CCTV',
    subCategory: 'IP',
    productType: 'POE Switch',
    brand: 'Prama',
    brandId: 'brand-prama',
    model: 'PRA-POE-08CH-100M',
    sku: 'POE-8CH-100M',
    variant: '8 Port PoE Switch (10/100M)',
    channels: '8CH',
    specifications: '8 PoE 10/100M Ports (IEEE 802.3af/at) + 2 Gigabit Uplink Ports, 120W Total Power Budget, Intelligent Power Prioritization, 250m Extended Mode, 6KV Lightning Protection',
    description: 'Prama 8-Port Commercial PoE Network Switch designed for high-resolution IP surveillance setups with stable Gigabit bandwidth and overload protection.',
    productCost: 2400,
    profitAmount: 700,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['cctv-ip-poe-8ch', 'proteq-ip-poe-8ch', 'poe-8ch', 'poe-switch-8ch'],
    active: true
  }
];

/**
 * Checks if a product is a PoE network switch.
 */
export function isPoeProduct(p?: Product | null): boolean {
  if (!p) return false;
  const id = String(p.id || p.productId || '').toLowerCase();
  const name = String(p.name || p.productName || '').toLowerCase();
  const model = String(p.model || p.sku || '').toLowerCase();
  const productType = String(p.productType || '').toLowerCase();
  const subCategory = String(p.subCategory || '').toLowerCase();

  return (
    id.includes('poe') ||
    name.includes('poe') ||
    model.includes('poe') ||
    productType.includes('poe') ||
    subCategory.includes('poe')
  );
}

/**
 * Extracts channel count for a PoE product ('4CH' or '8CH').
 */
export function extractPoeChannels(p?: Product | null): '4CH' | '8CH' | null {
  if (!p) return null;
  const text = `${p.id || ''} ${p.productId || ''} ${p.name || ''} ${p.productName || ''} ${p.variant || ''} ${p.model || ''} ${(p as any).channels || ''}`.toUpperCase();
  if (text.includes('4CH') || text.includes('4 CH') || text.includes('4-CH') || text.includes('4 PORT') || text.includes('4-PORT') || text.includes('4 CHANNEL')) {
    return '4CH';
  }
  if (text.includes('8CH') || text.includes('8 CH') || text.includes('8-CH') || text.includes('8 PORT') || text.includes('8-PORT') || text.includes('8 CHANNEL')) {
    return '8CH';
  }
  return null;
}

/**
 * Finds a matching PoE product in the live products array.
 * Strictly searches for exact ID, alias IDs, or matching PoE product + channel count.
 */
export function findPoeInLiveProducts(
  def: PoeCatalogItemDefinition,
  products: Product[]
): Product | undefined {
  if (!products || products.length === 0) return undefined;

  // 1. Exact ID match
  const exact = products.find((p) => p.id === def.productId || p.productId === def.productId);
  if (exact) return exact;

  // 2. Legacy alias IDs match
  if (def.legacyAliasIds && def.legacyAliasIds.length > 0) {
    const aliasMatch = products.find((p) => {
      const pid = p.id || p.productId || '';
      return def.legacyAliasIds!.includes(pid);
    });
    if (aliasMatch) return aliasMatch;
  }

  // 3. Fallback: match by PoE product & channel count
  return products.find((p) => {
    if (!isPoeProduct(p)) return false;
    const ch = extractPoeChannels(p);
    return ch === def.channels;
  });
}
