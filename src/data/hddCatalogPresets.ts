/**
 * Official Surveillance HDD Catalog Presets & Definitions
 * Structure:
 * 1. Refurbished HDD: 500 GB, 1 TB, 2 TB
 * 2. WD HDD: 1 TB, 2 TB, 4 TB, 6 TB, 8 TB
 * 3. Seagate HDD: 1 TB, 2 TB, 4 TB, 6 TB, 8 TB
 * Total: 13 variants
 *
 * NOTE: Preserves existing Firestore product IDs:
 * - proteq-hd-hdd-500gb
 * - proteq-hd-hdd-1tb
 * - proteq-hd-hdd-2tb
 * - proteq-hd-hdd-4tb-wd
 * - proteq-hd-hdd-6tb-wd
 * And defines clean new IDs for the remaining variants.
 * HDD brands belong ONLY to HDD catalog and never appear in Camera Brand management.
 */

import { Product, ProductUnitType } from '../types';

export type HDDType = 'Refurbished' | 'WD' | 'Seagate';

export interface HDDCatalogItemDefinition {
  productId: string;
  name: string;
  hddType: HDDType;
  brand: string;
  brandId: string;
  capacity: string;
  sku: string;
  model: string;
  variant: string;
  itemType: 'STORAGE';
  category: 'CCTV';
  basePrice: number;
  gstRate: number;
  imageUrl: string;
  description: string;
  specifications: string;
  unitType: ProductUnitType;
  active: boolean;
  legacyAliasIds?: string[];
}

// ----------------------------------------------------------------------
// 1. REFURBISHED HDD (500 GB, 1 TB, 2 TB)
// ----------------------------------------------------------------------
export const RAW_REFURBISHED_HDD_CATALOG: HDDCatalogItemDefinition[] = [
  {
    productId: 'proteq-hd-hdd-500gb', // Existing Firestore product document preserved
    name: 'Refurbished HDD 500 GB',
    hddType: 'Refurbished',
    brand: 'Refurbished',
    brandId: 'brand-refurbished',
    capacity: '500 GB',
    sku: 'HDD-REFURB-500GB',
    model: 'REFURB-HDD-500GB-SURV',
    variant: '500 GB Refurbished Surveillance HDD',
    itemType: 'STORAGE',
    category: 'CCTV',
    basePrice: 2730,
    gstRate: 18,
    imageUrl: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&auto=format&fit=crop&q=80',
    description: '100% health-tested, certified refurbished 500 GB surveillance hard drive for continuous recording.',
    specifications: '500 GB Capacity, SATA 6Gb/s Interface, 64MB Buffer, 3.5-inch Form Factor, 100% Health Verified',
    unitType: 'Per Unit',
    active: true,
    legacyAliasIds: ['proteq-hd-hdd-500gb', 'hdd-refurbished-500gb']
  },
  {
    productId: 'hdd-refurbished-1tb',
    name: 'Refurbished HDD 1 TB',
    hddType: 'Refurbished',
    brand: 'Refurbished',
    brandId: 'brand-refurbished',
    capacity: '1 TB',
    sku: 'HDD-REFURB-1TB',
    model: 'HDD-REFURB-1TB-SURV',
    variant: '1 TB Refurbished Surveillance HDD',
    itemType: 'STORAGE',
    category: 'CCTV',
    basePrice: 3200,
    gstRate: 18,
    imageUrl: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&auto=format&fit=crop&q=80',
    description: 'Certified 1 TB refurbished surveillance hard disk with extended health diagnostics for affordable multi-camera backup.',
    specifications: '1 TB (1000 GB) Capacity, SATA 6Gb/s Interface, 64MB Cache, 5900 RPM, 100% Sector & Health Tested',
    unitType: 'Per Unit',
    active: true,
    legacyAliasIds: ['hdd-refurbished-1tb']
  },
  {
    productId: 'hdd-refurbished-2tb',
    name: 'Refurbished HDD 2 TB',
    hddType: 'Refurbished',
    brand: 'Refurbished',
    brandId: 'brand-refurbished',
    capacity: '2 TB',
    sku: 'HDD-REFURB-2TB',
    model: 'HDD-REFURB-2TB-SURV',
    variant: '2 TB Refurbished Surveillance HDD',
    itemType: 'STORAGE',
    category: 'CCTV',
    basePrice: 4800,
    gstRate: 18,
    imageUrl: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&auto=format&fit=crop&q=80',
    description: 'Certified 2 TB refurbished surveillance hard disk, ideal for multi-camera setups requiring economical high storage.',
    specifications: '2 TB (2000 GB) Capacity, SATA 6Gb/s Interface, 64MB Cache, 24/7 Security Duty Tested',
    unitType: 'Per Unit',
    active: true,
    legacyAliasIds: ['hdd-refurbished-2tb']
  }
];

// ----------------------------------------------------------------------
// 2. WD HDD (1 TB, 2 TB, 4 TB, 6 TB, 8 TB)
// ----------------------------------------------------------------------
export const RAW_WD_HDD_CATALOG: HDDCatalogItemDefinition[] = [
  {
    productId: 'proteq-hd-hdd-1tb', // Existing Firestore product document preserved
    name: 'WD Purple 1 TB Surveillance HDD',
    hddType: 'WD',
    brand: 'WD',
    brandId: 'brand-wd',
    capacity: '1 TB',
    sku: 'WD10PURZ-1TB',
    model: 'WD10PURZ',
    variant: '1 TB WD Purple Surveillance HDD',
    itemType: 'STORAGE',
    category: 'CCTV',
    basePrice: 6750,
    gstRate: 18,
    imageUrl: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&auto=format&fit=crop&q=80',
    description: 'Western Digital Purple 1 TB Surveillance Internal Hard Disk with AllFrame technology for continuous 24/7 security systems.',
    specifications: '1 TB Capacity, AllFrame Technology, 24x7 High-Write Workload, 5400 RPM, 64MB Cache, SATA 6Gb/s',
    unitType: 'Per Unit',
    active: true,
    legacyAliasIds: ['proteq-hd-hdd-1tb', 'hdd-wd-1tb']
  },
  {
    productId: 'proteq-hd-hdd-2tb', // Existing Firestore product document preserved
    name: 'WD Purple 2 TB Surveillance HDD',
    hddType: 'WD',
    brand: 'WD',
    brandId: 'brand-wd',
    capacity: '2 TB',
    sku: 'WD20PURZ-2TB',
    model: 'WD20PURZ',
    variant: '2 TB WD Purple Surveillance HDD',
    itemType: 'STORAGE',
    category: 'CCTV',
    basePrice: 10389,
    gstRate: 18,
    imageUrl: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&auto=format&fit=crop&q=80',
    description: 'Western Digital Purple 2 TB Surveillance Hard Drive engineered for high-definition 24/7 security recording and up to 64 cameras.',
    specifications: '2 TB Capacity, 64MB Cache, 180TB/year Workload Rating, AllFrame Technology, 5400 RPM, Vibration Resistant',
    unitType: 'Per Unit',
    active: true,
    legacyAliasIds: ['proteq-hd-hdd-2tb', 'hdd-wd-2tb']
  },
  {
    productId: 'proteq-hd-hdd-4tb-wd', // Existing Firestore product document preserved
    name: 'WD Purple 4 TB Surveillance HDD',
    hddType: 'WD',
    brand: 'WD',
    brandId: 'brand-wd',
    capacity: '4 TB',
    sku: 'WD40PURZ-4TB',
    model: 'WD40PURZ',
    variant: '4 TB WD Purple Surveillance HDD',
    itemType: 'STORAGE',
    category: 'CCTV',
    basePrice: 19834,
    gstRate: 18,
    imageUrl: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&auto=format&fit=crop&q=80',
    description: 'Western Digital Purple 4 TB Surveillance Internal Hard Disk engineered specifically for high-definition 24/7 security recording.',
    specifications: '4 TB Capacity, AllFrame 4K Streaming Support, 256MB Cache, 5400 RPM, Up to 64 HD Cameras Support',
    unitType: 'Per Unit',
    active: true,
    legacyAliasIds: ['proteq-hd-hdd-4tb-wd', 'hdd-wd-4tb']
  },
  {
    productId: 'proteq-hd-hdd-6tb-wd', // Existing Firestore product document preserved
    name: 'WD Purple 6 TB Surveillance HDD',
    hddType: 'WD',
    brand: 'WD',
    brandId: 'brand-wd',
    capacity: '6 TB',
    sku: 'WD60PURZ-6TB',
    model: 'WD60PURZ',
    variant: '6 TB WD Purple Surveillance HDD',
    itemType: 'STORAGE',
    category: 'CCTV',
    basePrice: 28290,
    gstRate: 18,
    imageUrl: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&auto=format&fit=crop&q=80',
    description: 'Western Digital Purple 6 TB Enterprise Surveillance Drive for long-term recording archive and multiple camera streams.',
    specifications: '6 TB High Capacity, 256MB High-Speed Buffer, Enterprise Class Reliability, 1.5M Hours MTBF, AllFrame 4K',
    unitType: 'Per Unit',
    active: true,
    legacyAliasIds: ['proteq-hd-hdd-6tb-wd', 'hdd-wd-6tb']
  },
  {
    productId: 'hdd-wd-8tb',
    name: 'WD Purple 8 TB Surveillance HDD',
    hddType: 'WD',
    brand: 'WD',
    brandId: 'brand-wd',
    capacity: '8 TB',
    sku: 'WD84PURZ-8TB',
    model: 'WD84PURZ',
    variant: '8 TB WD Purple Surveillance HDD',
    itemType: 'STORAGE',
    category: 'CCTV',
    basePrice: 34500,
    gstRate: 18,
    imageUrl: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&auto=format&fit=crop&q=80',
    description: 'Western Digital Purple 8 TB High-Capacity AI Surveillance Drive engineered for 24/7 AI-enabled NVRs and multi-bay setups.',
    specifications: '8 TB Capacity, SATA 6Gb/s, 256MB Cache, 7200 RPM, AllFrame AI, 360TB/year Workload Rating',
    unitType: 'Per Unit',
    active: true,
    legacyAliasIds: ['hdd-wd-8tb']
  }
];

// ----------------------------------------------------------------------
// 3. SEAGATE HDD (1 TB, 2 TB, 4 TB, 6 TB, 8 TB)
// ----------------------------------------------------------------------
export const RAW_SEAGATE_HDD_CATALOG: HDDCatalogItemDefinition[] = [
  {
    productId: 'hdd-seagate-1tb',
    name: 'Seagate SkyHawk 1 TB Surveillance HDD',
    hddType: 'Seagate',
    brand: 'Seagate',
    brandId: 'brand-seagate',
    capacity: '1 TB',
    sku: 'ST1000VX005-1TB',
    model: 'ST1000VX005',
    variant: '1 TB Seagate SkyHawk Surveillance HDD',
    itemType: 'STORAGE',
    category: 'CCTV',
    basePrice: 6600,
    gstRate: 18,
    imageUrl: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&auto=format&fit=crop&q=80',
    description: 'Seagate SkyHawk 1 TB Surveillance Hard Drive with ImagePerfect firmware for smooth video stream recording.',
    specifications: '1 TB Capacity, SATA 6Gb/s, 64MB Cache, 5900 RPM, ImagePerfect Firmware, 180TB/year Workload Rating',
    unitType: 'Per Unit',
    active: true,
    legacyAliasIds: ['hdd-seagate-1tb']
  },
  {
    productId: 'hdd-seagate-2tb',
    name: 'Seagate SkyHawk 2 TB Surveillance HDD',
    hddType: 'Seagate',
    brand: 'Seagate',
    brandId: 'brand-seagate',
    capacity: '2 TB',
    sku: 'ST2000VX017-2TB',
    model: 'ST2000VX017',
    variant: '2 TB Seagate SkyHawk Surveillance HDD',
    itemType: 'STORAGE',
    category: 'CCTV',
    basePrice: 10200,
    gstRate: 18,
    imageUrl: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&auto=format&fit=crop&q=80',
    description: 'Seagate SkyHawk 2 TB Surveillance Hard Drive with ImagePerfect firmware for 24/7 continuous workloads.',
    specifications: '2 TB Capacity, SATA 6Gb/s, 256MB Cache, 5400 RPM, ImagePerfect, 1M Hours MTBF, 180TB/year Workload',
    unitType: 'Per Unit',
    active: true,
    legacyAliasIds: ['hdd-seagate-2tb']
  },
  {
    productId: 'hdd-seagate-4tb',
    name: 'Seagate SkyHawk 4 TB Surveillance HDD',
    hddType: 'Seagate',
    brand: 'Seagate',
    brandId: 'brand-seagate',
    capacity: '4 TB',
    sku: 'ST4000VX015-4TB',
    model: 'ST4000VX015',
    variant: '4 TB Seagate SkyHawk Surveillance HDD',
    itemType: 'STORAGE',
    category: 'CCTV',
    basePrice: 19500,
    gstRate: 18,
    imageUrl: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&auto=format&fit=crop&q=80',
    description: 'Seagate SkyHawk 4 TB Surveillance Drive engineered for DVR and NVR multi-camera continuous recording.',
    specifications: '4 TB Capacity, SATA 6Gb/s, 256MB Cache, 5400 RPM, ImagePerfect, SkyHawk Health Management',
    unitType: 'Per Unit',
    active: true,
    legacyAliasIds: ['hdd-seagate-4tb']
  },
  {
    productId: 'hdd-seagate-6tb',
    name: 'Seagate SkyHawk 6 TB Surveillance HDD',
    hddType: 'Seagate',
    brand: 'Seagate',
    brandId: 'brand-seagate',
    capacity: '6 TB',
    sku: 'ST6000VX001-6TB',
    model: 'ST6000VX001',
    variant: '6 TB Seagate SkyHawk Surveillance HDD',
    itemType: 'STORAGE',
    category: 'CCTV',
    basePrice: 27800,
    gstRate: 18,
    imageUrl: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&auto=format&fit=crop&q=80',
    description: 'Seagate SkyHawk 6 TB Surveillance Drive with rotational vibration sensors for reliable multi-bay NVR operation.',
    specifications: '6 TB Capacity, SATA 6Gb/s, 256MB Cache, 5400 RPM, RV Sensors, 180TB/year Workload, Up to 64 Cameras',
    unitType: 'Per Unit',
    active: true,
    legacyAliasIds: ['hdd-seagate-6tb']
  },
  {
    productId: 'hdd-seagate-8tb',
    name: 'Seagate SkyHawk AI 8 TB Surveillance HDD',
    hddType: 'Seagate',
    brand: 'Seagate',
    brandId: 'brand-seagate',
    capacity: '8 TB',
    sku: 'ST8000VE001-8TB',
    model: 'ST8000VE001',
    variant: '8 TB Seagate SkyHawk AI Surveillance HDD',
    itemType: 'STORAGE',
    category: 'CCTV',
    basePrice: 33900,
    gstRate: 18,
    imageUrl: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&auto=format&fit=crop&q=80',
    description: 'Seagate SkyHawk AI 8 TB Surveillance Drive for intensive AI analysis video stream recording and enterprise NVRs.',
    specifications: '8 TB Capacity, SATA 6Gb/s, 256MB Cache, 7200 RPM, ImagePerfect AI, 550TB/year Workload, 2M Hours MTBF',
    unitType: 'Per Unit',
    active: true,
    legacyAliasIds: ['hdd-seagate-8tb']
  }
];

// Combined complete 13-variant catalog
export const ALL_HDD_CATALOG: HDDCatalogItemDefinition[] = [
  ...RAW_REFURBISHED_HDD_CATALOG,
  ...RAW_WD_HDD_CATALOG,
  ...RAW_SEAGATE_HDD_CATALOG
];

/**
 * Helper to match an HDD catalog definition against live Firestore products
 * Checks by productId, legacyAliasIds, or hddType + capacity combination.
 */
export function findHddInLiveProducts(
  def: HDDCatalogItemDefinition,
  products: Product[]
): Product | undefined {
  if (!products || !Array.isArray(products)) return undefined;
  return products.find((p) => {
    if (p.id === def.productId || p.productId === def.productId) return true;
    if (def.legacyAliasIds && def.legacyAliasIds.some((alias) => p.id === alias || p.productId === alias)) {
      return true;
    }
    const pCap = (p.capacity || '').trim().toLowerCase();
    const defCap = def.capacity.trim().toLowerCase();
    const pHddType = (p.hddType || p.brand || '').trim().toLowerCase();
    const defHddType = def.hddType.trim().toLowerCase();

    if (pCap && pCap === defCap && pHddType === defHddType) {
      return true;
    }
    return false;
  });
}

