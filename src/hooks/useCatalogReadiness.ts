import { useMemo } from 'react';
import { Product, ServiceItem, CatalogReadinessFilter, CatalogItemAudit, CatalogReadinessStats } from '../types';

export function isItemMissingPrice(item: Product | ServiceItem): boolean {
  const finalPrice = item.finalCustomerPrice ?? item.finalPrice ?? 0;
  const basePrice = item.basePrice ?? ('price' in item ? item.price : 0) ?? ('pricePerUnit' in item ? item.pricePerUnit : 0) ?? 0;
  return finalPrice <= 0 && basePrice <= 0;
}

export function isItemMissingImage(item: Product | ServiceItem): boolean {
  const url = (item.imageUrl || '').trim();
  if (!url) return true;
  if (url.includes('placeholder') || url.includes('missing-product') || url.includes('via.placeholder.com')) return true;
  if (item.hasMissingImage) return true;
  return false;
}

export function isItemMissingCategoryOrVariant(item: Product | ServiceItem): boolean {
  const cat = (item.category || ('categoryName' in item ? item.categoryName : '') || '').trim();
  if (!cat || cat.toLowerCase() === 'unassigned' || cat.toLowerCase() === 'all') return true;

  // Variant check
  const variant = (item.variant || '').trim();
  if (!variant || variant.toLowerCase() === 'unassigned') {
    // If it's a CCTV product, check if cameraType or productType provides variant info
    if ('itemType' in item && item.category === 'CCTV') {
      const p = item as Product;
      if (!p.productType && !p.cameraType && !p.subCategory) return true;
    } else {
      return true;
    }
  }

  return false;
}

export function isItemInactive(item: Product | ServiceItem): boolean {
  return item.active === false || item.isActive === false;
}

export function isItemProductionReady(item: Product | ServiceItem): boolean {
  return (
    !isItemMissingPrice(item) &&
    !isItemMissingImage(item) &&
    !isItemMissingCategoryOrVariant(item) &&
    !isItemInactive(item)
  );
}

export function auditCatalogItem(item: Product | ServiceItem, type: 'product' | 'service'): CatalogItemAudit {
  const id = 'productId' in item && item.productId ? item.productId : item.id;
  const name = 'productName' in item && item.productName ? item.productName : ('serviceName' in item ? item.serviceName : item.name || 'Untitled');
  const basePrice = item.basePrice ?? ('price' in item ? item.price : 0) ?? ('pricePerUnit' in item ? item.pricePerUnit : 0) ?? 0;
  const gstRate = item.gstRate ?? item.gstPercent ?? 18;
  const finalPrice = item.finalCustomerPrice ?? item.finalPrice ?? ('productCost' in item && item.productCost !== undefined && item.profitAmount !== undefined ? Number(item.productCost) + Number(item.profitAmount) + Number(((Number(item.profitAmount) * gstRate) / 100).toFixed(2)) : basePrice);
  const brand = item.brand || 'Unassigned';
  const category = item.category || ('categoryName' in item ? item.categoryName : '') || 'Unassigned';
  const variant = item.variant || ('productType' in item ? (item as Product).productType : '') || 'Standard';

  const missingPrice = isItemMissingPrice(item);
  const missingImage = isItemMissingImage(item);
  const missingCatVar = isItemMissingCategoryOrVariant(item);
  const inactive = isItemInactive(item);
  const isReady = !missingPrice && !missingImage && !missingCatVar && !inactive;

  const reasons: string[] = [];
  if (missingPrice) reasons.push('Price is ₹0 or unset');
  if (missingImage) reasons.push('Missing/Placeholder cloud image');
  if (missingCatVar) reasons.push('Missing specific category or variant');
  if (inactive) reasons.push('Item status is Inactive');

  return {
    id,
    type,
    name,
    brand,
    category,
    variant,
    finalCustomerPrice: finalPrice,
    gstRate,
    imageUrl: item.imageUrl || '',
    isActive: !inactive,
    hasMissingPrice: missingPrice,
    hasMissingImage: missingImage,
    hasMissingCategoryVariant: missingCatVar,
    isReady,
    readinessReasons: reasons,
    item
  };
}

export function useCatalogReadiness(products: Product[] = [], services: ServiceItem[] = []) {
  return useMemo(() => {
    const productAudits = products.map((p) => auditCatalogItem(p, 'product'));
    const serviceAudits = services.map((s) => auditCatalogItem(s, 'service'));
    const allAudits = [...productAudits, ...serviceAudits];

    const calculateStats = (audits: CatalogItemAudit[]): CatalogReadinessStats => {
      const total = audits.length;
      const ready = audits.filter((a) => a.isReady).length;
      const missingPrice = audits.filter((a) => a.hasMissingPrice).length;
      const missingImage = audits.filter((a) => a.hasMissingImage).length;
      const missingCategoryVariant = audits.filter((a) => a.hasMissingCategoryVariant).length;
      const inactive = audits.filter((a) => !a.isActive).length;
      const readinessPercent = total > 0 ? Math.round((ready / total) * 100) : 100;

      return {
        totalSkus: total,
        productionReady: ready,
        missingPrice,
        missingImage,
        missingCategoryVariant,
        inactive,
        readinessPercent
      };
    };

    const overallStats = calculateStats(allAudits);
    const productStats = calculateStats(productAudits);
    const serviceStats = calculateStats(serviceAudits);

    const filterItems = <T extends Product | ServiceItem>(
      items: T[],
      filter: CatalogReadinessFilter,
      type: 'product' | 'service'
    ): T[] => {
      if (filter === 'all') return items;
      return items.filter((item) => {
        const audit = auditCatalogItem(item, type);
        switch (filter) {
          case 'missing_price':
            return audit.hasMissingPrice;
          case 'missing_image':
            return audit.hasMissingImage;
          case 'missing_category_variant':
            return audit.hasMissingCategoryVariant;
          case 'inactive':
            return !audit.isActive;
          case 'ready':
            return audit.isReady;
          default:
            return true;
        }
      });
    };

    return {
      allAudits,
      productAudits,
      serviceAudits,
      overallStats,
      productStats,
      serviceStats,
      filterItems
    };
  }, [products, services]);
}
