/**
 * Standard Cost + Profit Pricing Logic for CCTV Products and Accessories.
 *
 * FORMULA:
 * Product Cost = admin editable (no negative)
 * Profit = admin editable (no negative)
 * GST Rate = 18% (default)
 *
 * IMPORTANT RULE:
 * GST Amount = Profit × 18% (GST calculated ONLY on Profit, NOT on Product Cost)
 * Final Customer Price = Product Cost + Profit + GST Amount
 *
 * Example:
 * Product Cost = ₹950
 * Profit = ₹350
 * GST Amount = ₹63 (350 × 18%)
 * Final Customer Price = ₹1,363 (950 + 350 + 63)
 */

export interface CostProfitPricing {
  productCost: number;
  profitAmount: number;
  gstRate: number;
  gstAmount: number;
  finalCustomerPrice: number;
}

/**
 * Calculates GST Amount (accurate to 2 decimals) and Final Customer Price
 * strictly according to the formula: GST = Profit × GST Rate %, Final = Cost + Profit + GST.
 */
export function calculateCostProfitPricing(
  productCost: number | string,
  profitAmount: number | string,
  gstRate: number | string = 18
): CostProfitPricing {
  const cost = Math.max(0, Math.round((Number(productCost) || 0) * 100) / 100);
  const profit = Math.max(0, Math.round((Number(profitAmount) || 0) * 100) / 100);
  const rate = Math.max(0, Number(gstRate) !== undefined && !isNaN(Number(gstRate)) ? Number(gstRate) : 18);

  // GST must be calculated ONLY on Profit, NOT on Product Cost. Accurate to 2 decimals.
  const rawGst = (profit * rate) / 100;
  const gstAmount = Number(rawGst.toFixed(2));
  const finalCustomerPrice = Number((cost + profit + gstAmount).toFixed(2));

  return {
    productCost: cost,
    profitAmount: profit,
    gstRate: rate,
    gstAmount,
    finalCustomerPrice
  };
}

/**
 * Extracts or initializes Cost + Profit pricing from any product or preset definition.
 * If productCost / profitAmount already exist on the product, preserves them.
 * Otherwise, decomposes existing price or applies sensible defaults (e.g. ₹950 cost + ₹350 profit).
 */
export function getInitialCostAndProfit(
  product?: {
    productCost?: number;
    profitAmount?: number;
    basePrice?: number;
    price?: number;
    finalCustomerPrice?: number;
    finalPrice?: number;
    gstRate?: number;
    gstPercent?: number;
  } | null,
  fallbackDefaults?: {
    cost?: number;
    profit?: number;
    basePrice?: number;
  }
): CostProfitPricing {
  const rate = Number(product?.gstRate ?? product?.gstPercent ?? 18) || 18;

  // Case 1: Product already has canonical productCost and profitAmount
  if (
    product &&
    product.productCost !== undefined &&
    product.profitAmount !== undefined &&
    !isNaN(Number(product.productCost)) &&
    !isNaN(Number(product.profitAmount))
  ) {
    return calculateCostProfitPricing(product.productCost, product.profitAmount, rate);
  }

  // Case 2: Fallback explicitly specified
  if (fallbackDefaults?.cost !== undefined && fallbackDefaults?.profit !== undefined) {
    return calculateCostProfitPricing(fallbackDefaults.cost, fallbackDefaults.profit, rate);
  }

  // Case 3: Decompose existing basePrice or finalCustomerPrice
  const existingBase = Number(product?.basePrice ?? product?.price ?? fallbackDefaults?.basePrice ?? 0);
  if (existingBase > 0) {
    // Derive sensible initial split: ~70% cost, ~30% profit
    const estimatedCost = Math.round(existingBase * 0.7);
    const estimatedProfit = existingBase - estimatedCost;
    return calculateCostProfitPricing(estimatedCost, estimatedProfit, rate);
  }

  // Case 4: Standard default matching canonical example: ₹950 cost + ₹350 profit = ₹1,363
  return calculateCostProfitPricing(950, 350, rate);
}
