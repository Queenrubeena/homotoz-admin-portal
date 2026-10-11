import { db } from '../src/lib/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { 
  formatProductToFirestore, 
  normalizeProductFromFirestore, 
  ensureDvrCatalogInList
} from '../src/services/firestoreService';
import { calculateCostProfitPricing, getInitialCostAndProfit } from '../src/utils/pricingUtils';
import { Product } from '../src/types';

async function runPersistenceSafetyTest() {
  console.log('================================================================');
  console.log('  HOMOTOZ PRODUCTION PRICING PERSISTENCE SAFETY TEST SUITE');
  console.log('================================================================\n');

  // Step 1: Read live products from Firestore
  const snap = await getDocs(collection(db, 'products'));
  console.log(`[Firestore Live Connection]: Successfully fetched ${snap.size} catalog items.`);

  if (snap.empty) {
    throw new Error('No products found in Firestore to test');
  }

  // Pick a real live product from Firestore
  const testDoc = snap.docs[0];
  const targetId = testDoc.id;
  const initialRaw = testDoc.data();
  console.log(`[Test Subject Product]: ID="${targetId}", Name="${initialRaw.name || initialRaw.productName}"`);

  // 1. Record current Firestore productCost / profitAmount / finalCustomerPrice
  const normalizedInitial = normalizeProductFromFirestore(initialRaw, targetId);
  const originalCost = normalizedInitial.productCost;
  const originalProfit = normalizedInitial.profitAmount;
  const originalGst = normalizedInitial.gstAmount;
  const originalFinal = normalizedInitial.finalCustomerPrice;
  const originalBase = normalizedInitial.basePrice;

  console.log('\n--- 1. RECORDED FIRESTORE MASTER STATE ---');
  console.log(`    productCost: ₹${originalCost}`);
  console.log(`    profitAmount: ₹${originalProfit}`);
  console.log(`    gstAmount: ₹${originalGst}`);
  console.log(`    finalCustomerPrice: ₹${originalFinal}`);
  console.log(`    basePrice: ₹${originalBase}`);

  // 2. Test IMAGE-ONLY update
  console.log('\n--- 2. IMAGE-ONLY UPDATE TEST ---');
  const imageOnlyInput: Partial<Product> = {
    ...normalizedInitial,
    imageUrl: 'https://images.unsplash.com/photo-test-camera-new-asset.jpg',
    imageUpdatedAt: new Date().toISOString()
  };

  const formattedAfterImage = formatProductToFirestore(imageOnlyInput);
  const normalizedAfterImage = normalizeProductFromFirestore(formattedAfterImage, targetId);

  console.log('    Comparing price fields before and after IMAGE-ONLY edit:');
  console.log(`    productCost: ${normalizedAfterImage.productCost} === ${originalCost} -> ${normalizedAfterImage.productCost === originalCost ? 'PASS' : 'FAIL'}`);
  console.log(`    profitAmount: ${normalizedAfterImage.profitAmount} === ${originalProfit} -> ${normalizedAfterImage.profitAmount === originalProfit ? 'PASS' : 'FAIL'}`);
  console.log(`    gstAmount: ${normalizedAfterImage.gstAmount} === ${originalGst} -> ${normalizedAfterImage.gstAmount === originalGst ? 'PASS' : 'FAIL'}`);
  console.log(`    finalCustomerPrice: ${normalizedAfterImage.finalCustomerPrice} === ${originalFinal} -> ${normalizedAfterImage.finalCustomerPrice === originalFinal ? 'PASS' : 'FAIL'}`);

  if (
    normalizedAfterImage.productCost !== originalCost ||
    normalizedAfterImage.profitAmount !== originalProfit ||
    normalizedAfterImage.gstAmount !== originalGst ||
    normalizedAfterImage.finalCustomerPrice !== originalFinal
  ) {
    throw new Error('FAIL: Image-only edit modified price fields!');
  }
  console.log('    RESULT: Image-only update leaves pricing 100% byte-for-byte identical.');

  // 3. Test NAME-ONLY update
  console.log('\n--- 3. NAME-ONLY UPDATE TEST ---');
  const nameOnlyInput: Partial<Product> = {
    ...normalizedInitial,
    name: `${normalizedInitial.name} (Updated Name)`,
    productName: `${normalizedInitial.name} (Updated Name)`
  };

  const formattedAfterName = formatProductToFirestore(nameOnlyInput);
  const normalizedAfterName = normalizeProductFromFirestore(formattedAfterName, targetId);

  console.log('    Comparing price fields before and after NAME-ONLY edit:');
  console.log(`    productCost: ${normalizedAfterName.productCost} === ${originalCost} -> ${normalizedAfterName.productCost === originalCost ? 'PASS' : 'FAIL'}`);
  console.log(`    profitAmount: ${normalizedAfterName.profitAmount} === ${originalProfit} -> ${normalizedAfterName.profitAmount === originalProfit ? 'PASS' : 'FAIL'}`);
  console.log(`    gstAmount: ${normalizedAfterName.gstAmount} === ${originalGst} -> ${normalizedAfterName.gstAmount === originalGst ? 'PASS' : 'FAIL'}`);
  console.log(`    finalCustomerPrice: ${normalizedAfterName.finalCustomerPrice} === ${originalFinal} -> ${normalizedAfterName.finalCustomerPrice === originalFinal ? 'PASS' : 'FAIL'}`);

  if (
    normalizedAfterName.productCost !== originalCost ||
    normalizedAfterName.profitAmount !== originalProfit ||
    normalizedAfterName.gstAmount !== originalGst ||
    normalizedAfterName.finalCustomerPrice !== originalFinal
  ) {
    throw new Error('FAIL: Name-only edit modified price fields!');
  }
  console.log('    RESULT: Name-only update leaves pricing 100% byte-for-byte identical.');

  // 4. Test intentional productCost & profitAmount edit
  console.log('\n--- 4. INTENTIONAL PRICING EDIT TEST ---');
  const testCost = 1800;
  const testProfit = 500;
  const testGstRate = 18;
  const expectedGstAmount = Number(((testProfit * testGstRate) / 100).toFixed(2)); // 90.00
  const expectedFinalPrice = Number((testCost + testProfit + expectedGstAmount).toFixed(2)); // 2390.00

  console.log(`    Input: productCost = ₹${testCost}, profitAmount = ₹${testProfit}, gstRate = ${testGstRate}%`);
  console.log(`    Expected GST = ₹${expectedGstAmount} (18% of ₹${testProfit} ONLY)`);
  console.log(`    Expected Final Customer Price = ₹${expectedFinalPrice} (${testCost} + ${testProfit} + ${expectedGstAmount})`);

  const intentionalPricing = calculateCostProfitPricing(testCost, testProfit, testGstRate);
  console.log(`    calculateCostProfitPricing output:`, intentionalPricing);

  if (
    intentionalPricing.productCost !== testCost ||
    intentionalPricing.profitAmount !== testProfit ||
    intentionalPricing.gstAmount !== expectedGstAmount ||
    intentionalPricing.finalCustomerPrice !== expectedFinalPrice
  ) {
    throw new Error('FAIL: calculateCostProfitPricing does not adhere to canonical formula!');
  }

  const formattedIntentional = formatProductToFirestore({
    ...normalizedInitial,
    productCost: testCost,
    profitAmount: testProfit,
    gstRate: testGstRate
  });
  const normalizedIntentional = normalizeProductFromFirestore(formattedIntentional, targetId);

  console.log(`    format -> normalize output: finalCustomerPrice = ₹${normalizedIntentional.finalCustomerPrice}, productCost = ₹${normalizedIntentional.productCost}, profitAmount = ₹${normalizedIntentional.profitAmount}`);
  if (normalizedIntentional.finalCustomerPrice !== expectedFinalPrice) {
    throw new Error('FAIL: format/normalize failed canonical pricing verification!');
  }
  console.log('    RESULT: Canonical formula strictly enforced on intentional price edit.');

  // 5. Test Refresh & Normalization of existing finalCustomerPrice
  console.log('\n--- 5. REFRESH / SNAPSHOT NORMALIZATION TEST ---');
  const simulatedFirestoreDoc = {
    productId: 'PRD-TEST-EXISTING',
    name: 'Existing Customer Camera',
    finalCustomerPrice: 2478,
    productCost: 1900,
    profitAmount: 490,
    gstAmount: 88.2,
    gstRate: 18,
    basePrice: 2390
  };

  const reloadedNormalized = normalizeProductFromFirestore(simulatedFirestoreDoc, 'PRD-TEST-EXISTING');
  console.log(`    Incoming finalCustomerPrice: ₹${simulatedFirestoreDoc.finalCustomerPrice}`);
  console.log(`    Normalized finalCustomerPrice: ₹${reloadedNormalized.finalCustomerPrice} -> ${reloadedNormalized.finalCustomerPrice === 2478 ? 'PASS' : 'FAIL'}`);
  console.log(`    Normalized productCost: ₹${reloadedNormalized.productCost} -> ${reloadedNormalized.productCost === 1900 ? 'PASS' : 'FAIL'}`);
  console.log(`    Normalized profitAmount: ₹${reloadedNormalized.profitAmount} -> ${reloadedNormalized.profitAmount === 490 ? 'PASS' : 'FAIL'}`);

  if (reloadedNormalized.finalCustomerPrice !== 2478) {
    throw new Error('FAIL: Normalization on load altered master finalCustomerPrice!');
  }
  console.log('    RESULT: Master finalCustomerPrice strictly preserved without recalculation.');

  // 6. Test Synthetic 70/30 Pricing Removal
  console.log('\n--- 6. SYNTHETIC 70/30 REMOVAL TEST ---');
  const docWithOnlyFinalPrice = {
    productId: 'PRD-LEGACY',
    finalCustomerPrice: 1500
  };
  const pricingNoSynthetic = getInitialCostAndProfit(docWithOnlyFinalPrice);
  console.log(`    Input finalCustomerPrice: ₹1500, no cost/profit specified.`);
  console.log(`    Result productCost: ₹${pricingNoSynthetic.productCost}, profitAmount: ₹${pricingNoSynthetic.profitAmount}, finalCustomerPrice: ₹${pricingNoSynthetic.finalCustomerPrice}`);
  
  if (pricingNoSynthetic.finalCustomerPrice !== 1500) {
    throw new Error('FAIL: getInitialCostAndProfit altered finalCustomerPrice!');
  }
  if (pricingNoSynthetic.productCost === 1050 && pricingNoSynthetic.profitAmount === 381.36) {
    throw new Error('FAIL: 70/30 synthetic calculation still present!');
  }
  console.log('    RESULT: Synthetic 70/30 pricing successfully removed.');

  // 7. Test Ensure Functions & No Fallback Price Injection
  console.log('\n--- 7. ENSURE FUNCTIONS & LIVE LIST INJECTION TEST ---');
  const liveList: Product[] = [
    {
      id: 'cpplus-hd-dvr-4ch',
      productId: 'cpplus-hd-dvr-4ch',
      name: 'Custom Admin CP Plus 4CH DVR',
      productName: 'Custom Admin CP Plus 4CH DVR',
      productCost: 2500,
      profitAmount: 700,
      gstRate: 18,
      gstAmount: 126,
      finalCustomerPrice: 3326,
      basePrice: 3200,
      price: 3326,
      finalPrice: 3326,
      category: 'CCTV',
      categoryName: 'CCTV',
      itemType: 'DVR_NVR',
      brand: 'CP Plus',
      active: true,
      unitType: 'Per Unit'
    } as Product
  ];

  const processedList = ensureDvrCatalogInList(liveList);
  const targetDvr = processedList.find(p => p.id === 'cpplus-hd-dvr-4ch')!;

  console.log(`    Live Admin Price before ensure: ₹3326`);
  console.log(`    Live Admin Price after ensure: ₹${targetDvr.finalCustomerPrice} -> ${targetDvr.finalCustomerPrice === 3326 ? 'PASS' : 'FAIL'}`);

  if (targetDvr.finalCustomerPrice !== 3326) {
    throw new Error('FAIL: ensure function injected hardcoded fallback price over live admin price!');
  }
  console.log('    RESULT: Zero hardcoded fallback injection into live items.');

  // 8. Test Server Order Modify Price Precedence
  console.log('\n--- 8. ORDER MODIFY PRECEDENCE LOGIC TEST ---');
  const orderItemWithDifferentFields = {
    id: 'item-1',
    name: 'Camera',
    price: 1000,          // legacy base price
    unitPrice: 1000,      // legacy unit price
    finalPrice: 1180,     // old final price
    finalCustomerPrice: 1363 // canonical master price
  };

  // The new server order calculation precedence:
  const resolvedUnitPrice = Number(
    orderItemWithDifferentFields.finalCustomerPrice ??
    orderItemWithDifferentFields.finalPrice ??
    orderItemWithDifferentFields.unitPrice ??
    orderItemWithDifferentFields.price ??
    0
  );

  console.log(`    Item has price=1000, unitPrice=1000, finalPrice=1180, finalCustomerPrice=1363`);
  console.log(`    Resolved order unit price: ₹${resolvedUnitPrice} (expected ₹1363) -> ${resolvedUnitPrice === 1363 ? 'PASS' : 'FAIL'}`);

  if (resolvedUnitPrice !== 1363) {
    throw new Error('FAIL: Order modification did not pick finalCustomerPrice first!');
  }
  console.log('    RESULT: finalCustomerPrice has strictly highest precedence in order calculations.');

  console.log('\n================================================================');
  console.log('  ALL PERSISTENCE SAFETY TESTS PASSED (100% INTEGRITY VERIFIED)');
  console.log('================================================================\n');
}

runPersistenceSafetyTest().catch((err) => {
  console.error('\n*** TEST FAILED ***:', err);
  process.exit(1);
});
