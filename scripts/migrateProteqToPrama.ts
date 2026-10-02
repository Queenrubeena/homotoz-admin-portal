import { db } from '../src/lib/firebase';
import { collection, getDocs, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { RAW_CCTV_FORM_FACTOR_CATALOG } from '../src/data/cctvCatalogPresets';

async function migrate() {
  console.log('--- Starting Firestore Migration: Proteq -> Prama ---');

  // 1. Brands migration
  const brandsSnap = await getDocs(collection(db, 'brands'));
  for (const bDoc of brandsSnap.docs) {
    const data = bDoc.data();
    if (bDoc.id === 'brand-proteq' || (data.name && String(data.name).toLowerCase() === 'proteq')) {
      console.log('Migrating brand doc:', bDoc.id);
      await setDoc(doc(db, 'brands', 'brand-prama'), {
        id: 'brand-prama',
        brandId: 'brand-prama',
        name: 'Prama',
        category: 'CCTV',
        categoryId: 'cat-cctv',
        categoryIds: ['cat-cctv'],
        active: true,
        sortOrder: data.sortOrder || 1,
        logoUrl: data.logoUrl || '',
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }, { merge: true });

      if (bDoc.id === 'brand-proteq') {
        await deleteDoc(doc(db, 'brands', 'brand-proteq'));
        console.log('Deleted old brand-proteq doc');
      }
    }
  }

  // Ensure brand-prama exists
  await setDoc(doc(db, 'brands', 'brand-prama'), {
    id: 'brand-prama',
    brandId: 'brand-prama',
    name: 'Prama',
    category: 'CCTV',
    categoryId: 'cat-cctv',
    categoryIds: ['cat-cctv'],
    active: true,
    sortOrder: 1,
    logoUrl: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }, { merge: true });

  // 2. Products migration
  const prodSnap = await getDocs(collection(db, 'products'));
  let migratedCount = 0;
  for (const pDoc of prodSnap.docs) {
    const p = pDoc.data();
    const isProteq =
      (p.brand && String(p.brand).toLowerCase() === 'proteq') ||
      (p.brandId && String(p.brandId).toLowerCase() === 'brand-proteq') ||
      pDoc.id.includes('proteq');

    if (isProteq) {
      migratedCount++;
      const updates: any = {};
      const now = new Date().toISOString();

      if (p.itemType === 'STORAGE' || p.category === 'STORAGE' || pDoc.id.includes('hdd')) {
        const hddType = p.hddType || (pDoc.id.includes('wd') ? 'WD' : pDoc.id.includes('seagate') ? 'Seagate' : 'Refurbished');
        updates.hddType = hddType;
        updates.brand = hddType;
        updates.brandId = 'brand-' + hddType.toLowerCase();
        updates.updatedAt = now;
      } else {
        updates.brand = 'Prama';
        updates.brandId = 'brand-prama';
        updates.updatedAt = now;

        if (p.name && typeof p.name === 'string') {
          updates.name = p.name.replace(/proteq/gi, (match: string) => match === 'PROTEQ' ? 'PRAMA' : 'Prama');
        }
        if (p.productName && typeof p.productName === 'string') {
          updates.productName = p.productName.replace(/proteq/gi, (match: string) => match === 'PROTEQ' ? 'PRAMA' : 'Prama');
        }
        if (p.description && typeof p.description === 'string') {
          updates.description = p.description.replace(/proteq/gi, 'Prama');
        }
        if (p.model && typeof p.model === 'string' && p.model.startsWith('PRO-')) {
          updates.model = p.model.replace(/^PRO-/, 'PRA-');
        }

        if (pDoc.id === 'proteq-hd-camera-bullet-3mp') {
          updates.name = 'Prama 2 MP HD Camera - Colour View + Mic (Bullet)';
          updates.productName = 'Prama 2 MP HD Camera - Colour View + Mic (Bullet)';
          updates.resolution = '2 MP';
          updates.variant = 'Colour View + Mic';
          updates.model = 'PT-NC212B-CVM';
          updates.cameraStyle = 'Bullet';
          updates.indoorOutdoor = 'Outdoor';
        } else if (pDoc.id === 'proteq-hd-camera-dome-3mp') {
          updates.name = 'Prama 2 MP HD Camera - Colour View + Mic (Dome)';
          updates.productName = 'Prama 2 MP HD Camera - Colour View + Mic (Dome)';
          updates.resolution = '2 MP';
          updates.variant = 'Colour View + Mic';
          updates.model = 'PT-NC212D-CVM';
          updates.cameraStyle = 'Dome';
          updates.indoorOutdoor = 'Indoor';
        }
      }

      await updateDoc(doc(db, 'products', pDoc.id), updates);
      console.log('Migrated product doc:', pDoc.id, updates.brand, updates.name);
    }
  }

  // 3. Ensure all 6 Prama 2 MP HD variants exist in Firestore
  const pramaPresets = RAW_CCTV_FORM_FACTOR_CATALOG.filter(d => d.brand === 'Prama');
  for (const def of pramaPresets) {
    const docRef = doc(db, 'products', def.productId);
    const existingSnap = await getDocs(collection(db, 'products'));
    const exists = existingSnap.docs.some(d => d.id === def.productId);

    if (!exists) {
      console.log('Seeding missing Prama preset:', def.productId, def.name);
      await setDoc(docRef, {
        productId: def.productId,
        id: def.productId,
        name: def.name,
        productName: def.name,
        category: 'CCTV',
        categoryName: 'CCTV',
        categoryId: 'cat-cctv',
        itemType: def.itemType,
        productType: def.cameraType,
        cameraType: def.cameraType,
        subCategory: def.cameraType,
        brand: 'Prama',
        brandId: 'brand-prama',
        model: def.model,
        variant: def.variant,
        resolution: '2 MP',
        cameraStyle: def.cameraStyle,
        indoorOutdoor: def.indoorOutdoor,
        basePrice: def.basePrice,
        price: def.basePrice,
        gstRate: 18,
        gstPercent: 18,
        finalPrice: Math.round(def.basePrice * 1.18),
        finalCustomerPrice: Math.round(def.basePrice * 1.18),
        imageUrl: def.imageUrl,
        description: def.description,
        specification: def.specifications,
        specifications: def.specifications,
        unitType: def.unitType,
        active: true,
        isActive: true,
        stock: 20,
        currentStock: 20,
        minStockLevel: 5,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }, { merge: true });
    }
  }

  console.log('Migration finished. Total products migrated:', migratedCount);
}

migrate()
  .then(() => {
    console.log('SUCCESS');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Migration error:', err);
    process.exit(1);
  });
