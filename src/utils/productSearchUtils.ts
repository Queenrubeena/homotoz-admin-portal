import React from 'react';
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
 * Highlights matching terms within a string for easy scanning in search results.
 */
export function highlightMatch(text?: string | null, query?: string | null): React.ReactNode {
  if (!text) return '';
  if (!query || !query.trim()) return text;

  const rawTokens = query.trim().split(/\s+/).filter(Boolean);
  if (rawTokens.length === 0) return text;

  const escaped = rawTokens
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .filter((t) => t.length > 0);

  if (escaped.length === 0) return text;

  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = String(text).split(regex);

  return React.createElement(
    'span',
    null,
    parts.map((part, i) =>
      regex.test(part)
        ? React.createElement(
            'mark',
            { key: i, className: 'bg-amber-200/90 text-slate-900 rounded-xs px-0.5 font-bold' },
            part
          )
        : part
    )
  );
}

/**
 * Fast, accurate search matcher for CCTV & Smart Security catalog items.
 *
 * MATCHES:
 * - Product Name (productName, name, title)
 * - Brand (brand, brandName, brandId)
 * - Category (category, categoryName, categoryId)
 * - Device Type / Item Type / Product Type (deviceType, itemType, productType, subCategory)
 * - Camera Type (cameraType, cameraStyle, indoorOutdoor, formFactor)
 * - Resolution / MP (resolution: e.g. 2 MP, 2MP, 3 MP, 3MP, 4 MP, 5 MP, 8 MP, 4K, 1080p, etc.)
 * - Variant (variant, variants)
 * - Channels (channels, channelCount, 4CH, 8CH, 16CH)
 * - Model (model, e.g. CP-E28Q, E28Q, CP-USC-TA24L2)
 * - SKU (sku, id, productId)
 * - HDD Capacity (capacity: e.g. 4 TB, 4TB, 1 TB, 500 GB, 2 TB, 6 TB, 8 TB)
 * - Wire Type / Material (wireType, material, cableType, description, specification: 3+1, Copper, Pure Copper, Cat6, Coaxial, RG6, etc.)
 * - Legacy IDs / Product IDs
 *
 * BEHAVIOR:
 * - Search as user types (instant evaluation)
 * - Case-insensitive
 * - Partial text match
 * - Ignores extra spaces
 * - Token-based match: all terms must match somewhere in the product
 * - Space-agnostic unit match: "4TB" matches "4 TB", "2MP" matches "2 MP", "4CH" matches "4 CH", "3+1" matches "3 + 1"
 */
export function matchProductSearch(p: Product, rawQuery: string): boolean {
  if (!rawQuery || !rawQuery.trim()) return true;

  // Clean raw query: lowercase, collapse duplicate whitespace, trim
  const cleanQuery = rawQuery.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!cleanQuery) return true;

  // Extract all searchable fields
  const pName = normalizeSearchString(p.productName || p.name);
  const pTitle = normalizeSearchString((p as any).title);
  const pBrand = normalizeSearchString(p.brand || (p as any).brandName);
  const pBrandId = normalizeSearchString(p.brandId);
  const pCategory = normalizeSearchString(p.category || (p as any).categoryName);
  const pCategoryId = normalizeSearchString(p.categoryId);
  const pDeviceType = normalizeSearchString((p as any).deviceType);
  const pItemType = normalizeSearchString(p.itemType);
  const pProductType = normalizeSearchString(p.productType);
  const pSubCategory = normalizeSearchString(p.subCategory);
  const pCameraType = normalizeSearchString(p.cameraType);
  const pResolution = normalizeSearchString(p.resolution);
  const pVariant = normalizeSearchString(p.variant || (Array.isArray(p.variants) ? p.variants.join(' ') : ''));
  const pFormFactor = normalizeSearchString((p as any).formFactor || p.cameraStyle);
  const pChannels = normalizeSearchString(p.channels || (p as any).channelCount);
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

  // CP Plus WiFi cameras canonical model mapping:
  // - 2 MP = E28Q (CP-E28Q)
  // - 3 MP = P34Q (CP-P34Q)
  // - 4 MP = 243Q (CP-243Q)
  const isCpPlus = pBrand.includes('cp') || pId.includes('cpplus') || pProductId.includes('cpplus');
  const isCpPlusWiFi =
    isCpPlus &&
    (pCameraType.includes('wifi') ||
     pCategory.includes('wifi') ||
     pName.includes('wifi') ||
     pId.includes('wifi') ||
     pProductId.includes('wifi') ||
     pName.includes('ezykam') ||
     pModel.includes('e28') ||
     pModel.includes('p34') ||
     pModel.includes('243') ||
     pModel.includes('e25') ||
     pModel.includes('e35') ||
     pModel.includes('v32'));

  if (isCpPlusWiFi) {
    aliases += ' cp plus cpplus ezykam ezy kam wifi wireless ';

    const is2MP = pResolution === '2 MP' || pResolution === '2MP' || pId.includes('2mp') || pModel.includes('e28') || pModel.includes('e25') || pName.includes('2 mp') || pName.includes('2mp');
    const is3MP = pResolution === '3 MP' || pResolution === '3MP' || pId.includes('3mp') || pModel.includes('p34') || pModel.includes('e35') || pName.includes('3 mp') || pName.includes('3mp');
    const is4MP = pResolution === '4 MP' || pResolution === '4MP' || pId.includes('4mp') || pModel.includes('243') || pModel.includes('v32') || pName.includes('4 mp') || pName.includes('4mp');

    if (is2MP && !is3MP && !is4MP) {
      aliases += ' e28q cp-e28q e-28q cpe28q 2mp 2 mp ';
    } else if (is3MP && !is2MP && !is4MP) {
      aliases += ' p34q cp-p34q p-34q cpp34q 3mp 3 mp ';
    } else if (is4MP && !is2MP && !is3MP) {
      aliases += ' 243q cp-243q 243-q cp243q 4mp 4 mp ';
    }
  }

  // Prama brand aliases (matching prama and legacy proteq ids)
  if (pBrand.includes('proteq') || pBrand.includes('prama') || pId.includes('proteq') || pProductId.includes('proteq')) {
    aliases += ' prama ';
  }

  // D-Link brand aliases
  if (pBrand.includes('dlink') || pBrand.includes('d-link') || pName.includes('d-link') || pName.includes('dlink') || pId.includes('dlink')) {
    aliases += ' dlink d-link d link ';
  }

  // Alloy brand & non-branded aliases
  if (pBrand.includes('alloy') || pWireType.includes('non-branded') || pName.includes('alloy') || pId.includes('alloy')) {
    aliases += ' alloy non-branded non branded unbranded economy ';
  }

  // CP Plus brand aliases
  if (pBrand.includes('cp') || pName.includes('cp plus') || pId.includes('cpplus')) {
    aliases += ' cp plus cpplus ';
  }

  // Wire & Cable aliases (e.g. 3+1 pure copper, cat6, coaxial, etc.)
  const isWireOrCable =
    pItemType === 'cable' ||
    pItemType === 'wire' ||
    pCategory.includes('cable') ||
    pCategory.includes('wire') ||
    pName.includes('cable') ||
    pName.includes('wire') ||
    pSpecs.includes('cable') ||
    pSpecs.includes('wire') ||
    pSpecs.includes('copper');
  if (isWireOrCable) {
    aliases += ' wire cable wiring ';
    if (pName.includes('3+1') || pModel.includes('3plus1') || pSpecs.includes('3+1') || pVariant.includes('3+1')) {
      aliases += ' 3+1 3 + 1 coaxial pure copper ';
    }
    if (pName.includes('cat6') || pModel.includes('cat6') || pSpecs.includes('cat6') || pSpecs.includes('cat 6') || pName.includes('cat 6')) {
      aliases += ' cat6 cat 6 lan utp ethernet network cable pure copper ';
    }
    if (pName.includes('copper') || pSpecs.includes('copper') || pVariant.includes('copper') || pModel.includes('cu')) {
      aliases += ' copper pure copper solid copper ';
    }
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

  // DVR & Recorder aliases (e.g. 4CH, 4 Channel, DVR, NVR, UVR, XVR, Recorder, CP Plus 4CH DVR)
  const isDvrOrNvr =
    pItemType === 'dvr_nvr' ||
    pItemType === 'dvr' ||
    pItemType === 'nvr' ||
    pCategory.includes('dvr') ||
    pName.includes('dvr') ||
    pName.includes('nvr') ||
    pName.includes('recorder') ||
    pModel.includes('dvr') ||
    pModel.includes('uvr') ||
    pModel.includes('7204') ||
    pModel.includes('7208') ||
    pModel.includes('7216');
  if (isDvrOrNvr) {
    aliases += ' dvr nvr uvr xvr recorder video recorder digital video recorder ';
    const ch =
      pChannels ||
      (pId.includes('16ch') || pModel.includes('16') || pName.includes('16') ? '16CH' :
       pId.includes('8ch') || pModel.includes('08') || pName.includes('8') ? '8CH' :
       pId.includes('4ch') || pModel.includes('04') || pName.includes('4') ? '4CH' : '');

    if (ch === '4CH' || ch === '4') {
      aliases += ' 4ch 4 ch 4channel 4 channel 4-channel ';
    } else if (ch === '8CH' || ch === '8') {
      aliases += ' 8ch 8 ch 8channel 8 channel 8-channel ';
    } else if (ch === '16CH' || ch === '16') {
      aliases += ' 16ch 16 ch 16channel 16 channel 16-channel ';
    }

    if (pBrand.includes('cp') || pName.includes('cp') || pId.includes('cpplus')) {
      aliases += ' cp plus cpplus cp-uvr uvr-0401e1-cs cp-uvr-0401e1-cs ';
    }
    if (pBrand.includes('hik') || pName.includes('hik') || pId.includes('hikvision')) {
      aliases += ' hikvision hik vision turbo hd ds-7204 ds-7208 ds-7216 7204 7208 7216 ';
    }
    if (pBrand.includes('prama') || pBrand.includes('proteq') || pId.includes('prama') || pId.includes('proteq')) {
      aliases += ' prama pra-dvr ';
      if (ch === '4CH' || ch === '4') aliases += ' pra-dvr-04ch ';
      else if (ch === '8CH' || ch === '8') aliases += ' pra-dvr-08ch ';
      else if (ch === '16CH' || ch === '16') aliases += ' pra-dvr-16ch ';
    }
  }

  // Compact space/dash-stripped fields for unit & model variations
  const compactResolution = pResolution.replace(/[\s\-_]/g, '');
  const compactCapacity = pCapacity.replace(/[\s\-_]/g, '');
  const compactModel = pModel.replace(/[\s\-_]/g, '');
  const compactSku = pSku.replace(/[\s\-_]/g, '');
  const compactChannels = pChannels.replace(/[\s\-_]/g, '');

  // Combined standard searchable text corpus
  const corpus = [
    pName,
    pTitle,
    pBrand,
    pBrandId,
    pCategory,
    pCategoryId,
    pDeviceType,
    pItemType,
    pProductType,
    pSubCategory,
    pCameraType,
    pResolution,
    compactResolution,
    pVariant,
    pFormFactor,
    pChannels,
    compactChannels,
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

    // Check if cur + next form a number+unit pair, e.g. "2" + "mp" -> "2mp", "4" + "tb" -> "4tb", "4" + "ch" -> "4ch"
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

    // Unit expansion check (e.g. token "4tb" -> check "4 tb" or "2mp" -> check "2 mp" or "4ch" -> check "4 ch")
    const unitMatch = token.match(/^(\d+(?:\.\d+)?)(tb|gb|mp|u|ch)$/i);
    if (unitMatch) {
      const spaced = `${unitMatch[1]} ${unitMatch[2]}`;
      if (corpus.includes(spaced)) return true;
      if (compactCorpus.includes(`${unitMatch[1]}${unitMatch[2]}`)) return true;
    }

    // Reverse unit check: token "mp" or "tb" when preceding number was separate
    if (token === 'mp' && (corpus.includes('mp') || corpus.includes('megapixel'))) return true;
    if (token === 'tb' && (corpus.includes('tb') || corpus.includes('terabyte'))) return true;
    if (token === 'ch' && (corpus.includes('ch') || corpus.includes('channel'))) return true;

    return false;
  });
}
