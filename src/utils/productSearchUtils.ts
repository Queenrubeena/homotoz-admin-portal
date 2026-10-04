import { Product } from '../types';

/**
 * Normalizes text for search comparison:
 * Lowercases, collapses whitespace, and trims.
 */
export function normalizeSearchString(text?: string | null): string {
  if (!text) return '';
  return String(text).toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Fast, accurate search matcher for CCTV & Smart Security catalog items.
 *
 * MATCHES:
 * - Product Name (productName, name)
 * - Brand (brand, brandName)
 * - Category (category, categoryName, itemType)
 * - Camera Type (cameraType, productType, subCategory, cameraStyle, indoorOutdoor)
 * - Resolution / MP (resolution: e.g. 2 MP, 2MP, 3 MP, 3MP, 4 MP, 5 MP, 8 MP, 4K, 1080p, etc.)
 * - Variant (variant, variants)
 * - Model (model, e.g. CP-E28Q, E28Q, CP-USC-TA24L2)
 * - SKU (sku, id, productId)
 * - HDD Capacity (capacity: e.g. 4 TB, 4TB, 1 TB, 500 GB, 2 TB, 6 TB, 8 TB)
 * - Wire Type / Material (wireType, material, cableType, description, specification: 3+1, Copper, Pure Copper, Cat6, Coaxial, RG6, etc.)
 *
 * BEHAVIOR:
 * - Search as user types (instant evaluation)
 * - Case-insensitive
 * - Partial text match
 * - Ignores extra spaces
 * - Token-based match: all terms must match somewhere in the product
 * - Space-agnostic unit match: "4TB" matches "4 TB", "2MP" matches "2 MP", "3+1" matches "3 + 1"
 */
export function matchProductSearch(p: Product, rawQuery: string): boolean {
  if (!rawQuery || !rawQuery.trim()) return true;

  // Clean raw query: lowercase, collapse duplicate whitespace, trim
  const cleanQuery = rawQuery.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!cleanQuery) return true;

  // Extract all searchable fields
  const pName = normalizeSearchString(p.productName || p.name);
  const pBrand = normalizeSearchString(p.brand || (p as any).brandName);
  const pCategory = normalizeSearchString(p.category || (p as any).categoryName);
  const pItemType = normalizeSearchString(p.itemType);
  const pCameraType = normalizeSearchString(p.cameraType || p.productType || p.subCategory);
  const pResolution = normalizeSearchString(p.resolution);
  const pVariant = normalizeSearchString(p.variant || (Array.isArray(p.variants) ? p.variants.join(' ') : ''));
  const pModel = normalizeSearchString(p.model);
  const pSku = normalizeSearchString(p.sku);
  const pId = normalizeSearchString(p.id);
  const pProductId = normalizeSearchString(p.productId);
  const pCapacity = normalizeSearchString(p.capacity);
  const pHddType = normalizeSearchString(p.hddType);
  const pSpecs = normalizeSearchString(p.specifications || p.specification);
  const pDesc = normalizeSearchString(p.description);
  const pStyle = normalizeSearchString(p.cameraStyle);
  const pIndoorOutdoor = normalizeSearchString(p.indoorOutdoor);
  const pUnit = normalizeSearchString(p.unitType);
  const pWireType = normalizeSearchString(
    (p as any).wireType || (p as any).material || (p as any).cableType
  );

  // Model & Brand specific aliases:
  let aliases = '';

  // E.g., CP Plus WiFi cameras: CP-E28Q, E28Q, CP-E25A, EzyKam
  const isCpPlusWiFi =
    pId.includes('cpplus-wifi') ||
    pProductId.includes('cpplus-wifi') ||
    (pBrand.includes('cp') && (pCameraType.includes('wifi') || pName.includes('wifi') || pModel.includes('e28') || pModel.includes('e25')));
  if (isCpPlusWiFi) {
    aliases += ' cp-e28q e28q cp-e25a e25a ezykam ezy kam wifi wireless ';
  }

  // Prama / Proteq brand aliases
  if (pBrand === 'proteq' || pId.includes('proteq') || pProductId.includes('proteq')) {
    aliases += ' prama proteq ';
  }

  // Wire & Cable aliases (e.g. 3+1 pure copper, cat6, coaxial, etc.)
  const isWireOrCable =
    pItemType === 'cable' ||
    pCategory.includes('cable') ||
    pName.includes('cable') ||
    pName.includes('wire') ||
    pSpecs.includes('cable') ||
    pSpecs.includes('copper');
  if (isWireOrCable) {
    aliases += ' wire cable wiring 3+1 3 + 1 copper pure copper coaxial cat6 cat 6 lan ';
  }

  // HDD & Storage aliases
  const isHdd =
    pItemType === 'storage' ||
    pCategory.includes('storage') ||
    pCategory.includes('hdd') ||
    pName.includes('hdd') ||
    pName.includes('purple') ||
    pName.includes('skyhawk') ||
    Boolean(pCapacity);
  if (isHdd) {
    aliases += ' hdd hard drive storage disk surveillance ';
  }

  // Compact space/dash-stripped fields for unit & model variations
  const compactResolution = pResolution.replace(/[\s\-_]/g, '');
  const compactCapacity = pCapacity.replace(/[\s\-_]/g, '');
  const compactModel = pModel.replace(/[\s\-_]/g, '');
  const compactSku = pSku.replace(/[\s\-_]/g, '');

  // Combined standard searchable text corpus
  const corpus = [
    pName,
    pBrand,
    pCategory,
    pItemType,
    pCameraType,
    pResolution,
    compactResolution,
    pVariant,
    pModel,
    compactModel,
    pSku,
    compactSku,
    pId,
    pProductId,
    pCapacity,
    compactCapacity,
    pHddType,
    pWireType,
    pSpecs,
    pDesc,
    pStyle,
    pIndoorOutdoor,
    pUnit,
    aliases
  ].join(' ');

  // Compact space/dash/punctuation-stripped corpus for forgiving matching
  const compactCorpus = corpus.replace(/[^a-z0-9]/g, '');
  const compactQuery = cleanQuery.replace(/[^a-z0-9]/g, '');

  // 1. Direct match on compact query (e.g. "4tb", "e28q", "3+1", "prama2mp", "cat6", "cpplus")
  if (compactQuery.length >= 2 && compactCorpus.includes(compactQuery)) {
    return true;
  }

  // 2. Direct substring match on entire clean query
  if (corpus.includes(cleanQuery)) {
    return true;
  }

  // 3. Multi-token evaluation: All tokens in query must match product
  // Also pre-merge adjacent tokens like ["2", "mp"] -> ["2mp"] or ["4", "tb"] -> ["4tb"]
  const rawTokens = cleanQuery.split(' ').filter(Boolean);
  const tokens: string[] = [];

  for (let i = 0; i < rawTokens.length; i++) {
    const cur = rawTokens[i];
    const next = rawTokens[i + 1];

    // Check if cur + next form a number+unit pair, e.g. "2" + "mp" -> "2mp", "4" + "tb" -> "4tb"
    if (/^\d+(\.\d+)?$/.test(cur) && next && /^(mp|tb|gb|u|ch|channel|core)$/i.test(next)) {
      tokens.push(`${cur}${next}`);
      i++; // skip next since it's merged
      continue;
    }

    // Check if "cat" + "6" -> "cat6"
    if (cur === 'cat' && next && /^\d+$/.test(next)) {
      tokens.push(`cat${next}`);
      i++;
      continue;
    }

    // Check if "3" + "+" + "1" -> "3+1"
    if (cur === '3' && next === '+' && rawTokens[i + 2] === '1') {
      tokens.push('3+1');
      i += 2;
      continue;
    }

    tokens.push(cur);
  }

  // Every token must match the product
  return tokens.every((token) => {
    // Standard substring match
    if (corpus.includes(token)) return true;

    // Compact token match (e.g. token "e28q" matches "cp-e28q", "3+1" matches "3 + 1")
    const compactToken = token.replace(/[^a-z0-9]/g, '');
    if (compactToken && compactCorpus.includes(compactToken)) return true;

    // Unit expansion check (e.g. token "4tb" -> check "4 tb" or "2mp" -> check "2 mp")
    const unitMatch = token.match(/^(\d+(?:\.\d+)?)(tb|gb|mp|u)$/i);
    if (unitMatch) {
      const spaced = `${unitMatch[1]} ${unitMatch[2]}`;
      if (corpus.includes(spaced)) return true;
      if (compactCorpus.includes(`${unitMatch[1]}${unitMatch[2]}`)) return true;
    }

    // Reverse unit check: token "mp" or "tb" when preceding number was separate
    if (token === 'mp' && (corpus.includes('mp') || corpus.includes('megapixel'))) return true;
    if (token === 'tb' && (corpus.includes('tb') || corpus.includes('terabyte'))) return true;

    return false;
  });
}
