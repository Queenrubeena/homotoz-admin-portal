/**
 * Homotoz Deleted Orders Store & Tombstone Manager
 * 
 * Ensures permanently deleted orders (test, demo, or standard)
 * never reappear in any tab or after page reloads.
 * 
 * Responsibilities:
 * 1. Tracks deleted order IDs in persistent browser storage (localStorage)
 * 2. Provides instant in-memory O(1) checks (isOrderDeleted)
 * 3. Prevents mock/sample seeding from re-inserting deleted demo orders
 * 4. Cleanses real-time and static Firestore snapshot listeners
 */

import { doc, deleteDoc, setDoc, getDocs, collection } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { COLLECTIONS } from './firestoreService';

const STORAGE_KEY_DELETED_ORDERS = 'homotoz_deleted_order_ids';
const STORAGE_KEY_SEED_INITIALIZED = 'homotoz_orders_seed_initialized';

// In-memory cache of deleted order IDs for instant O(1) filtering
let memoryDeletedIds: Set<string> = new Set<string>();

/**
 * Safely load deleted order IDs from localStorage
 */
function loadFromStorage(): Set<string> {
  const result = new Set<string>();
  if (typeof window === 'undefined') return result;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_DELETED_ORDERS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        parsed.forEach((id) => {
          if (typeof id === 'string' && id.trim()) {
            result.add(id.trim());
          }
        });
      }
    }
  } catch (err) {
    console.warn('[DeletedOrdersStore] Error reading deleted orders from localStorage:', err);
  }
  return result;
}

/**
 * Safely persist deleted order IDs to localStorage
 */
function saveToStorage(ids: Set<string>): void {
  if (typeof window === 'undefined') return;

  try {
    const array = Array.from(ids);
    window.localStorage.setItem(STORAGE_KEY_DELETED_ORDERS, JSON.stringify(array));
  } catch (err) {
    console.warn('[DeletedOrdersStore] Error saving deleted orders to localStorage:', err);
  }
}

// Initialize in-memory set immediately
memoryDeletedIds = loadFromStorage();

/**
 * Checks if a specific order has been permanently deleted
 */
export function isOrderDeleted(orderId: string | undefined | null): boolean {
  if (!orderId) return false;
  const cleanId = String(orderId).trim();
  return memoryDeletedIds.has(cleanId);
}

/**
 * Returns all recorded deleted order IDs
 */
export function getDeletedOrderIds(): string[] {
  return Array.from(memoryDeletedIds);
}

/**
 * Records an order as permanently deleted.
 * Immediately saves to localStorage, purges client Firestore cache,
 * and writes a tombstone to prevent re-seeding.
 */
export function recordOrderAsDeleted(orderId: string): void {
  if (!orderId) return;
  const cleanId = orderId.trim();

  // 1. Update in-memory set
  memoryDeletedIds.add(cleanId);

  // 2. Persist to localStorage
  saveToStorage(memoryDeletedIds);

  console.log(`[DeletedOrdersStore] Order ${cleanId} recorded as deleted (Total tombstones: ${memoryDeletedIds.size})`);

  // 3. Purge from local client Firestore memory if possible
  try {
    const orderDocRef = doc(db, COLLECTIONS.ORDERS, cleanId);
    deleteDoc(orderDocRef).catch(() => {});
  } catch (e) {
    // Non-blocking
  }

  // 4. Save tombstone to Firestore /deleted_orders collection if accessible
  try {
    const tombstoneRef = doc(db, 'deleted_orders', cleanId);
    setDoc(tombstoneRef, {
      orderId: cleanId,
      deletedAt: new Date().toISOString(),
      source: 'client_store'
    }, { merge: true }).catch(() => {});
  } catch (e) {
    // Non-blocking
  }
}

/**
 * Records multiple orders as permanently deleted
 */
export function recordBulkOrdersAsDeleted(orderIds: string[]): void {
  if (!orderIds || orderIds.length === 0) return;

  orderIds.forEach((id) => {
    if (id && id.trim()) {
      const cleanId = id.trim();
      memoryDeletedIds.add(cleanId);

      try {
        const orderDocRef = doc(db, COLLECTIONS.ORDERS, cleanId);
        deleteDoc(orderDocRef).catch(() => {});
      } catch (e) {}

      try {
        const tombstoneRef = doc(db, 'deleted_orders', cleanId);
        setDoc(tombstoneRef, {
          orderId: cleanId,
          deletedAt: new Date().toISOString(),
          source: 'client_store'
        }, { merge: true }).catch(() => {});
      } catch (e) {}
    }
  });

  saveToStorage(memoryDeletedIds);
  console.log(`[DeletedOrdersStore] Bulk recorded ${orderIds.length} deleted orders. Total tombstones: ${memoryDeletedIds.size}`);
}

/**
 * Filter utility that strips out any order recorded in the tombstone store
 */
export function filterOutDeletedOrders<T extends { id?: string }>(orders: T[]): T[] {
  if (!Array.isArray(orders)) return [];
  return orders.filter((o) => o && o.id && !isOrderDeleted(o.id));
}

/**
 * Checks whether initial order seeding has already been performed.
 * If true, demo data must NOT be re-seeded into Firestore.
 */
export function isOrdersSeedInitialized(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY_SEED_INITIALIZED) === 'true';
  } catch {
    return false;
  }
}

/**
 * Marks initial orders seed as completed so mock orders are never re-injected
 */
export function markOrdersSeedInitialized(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_SEED_INITIALIZED, 'true');
  } catch (err) {
    console.warn('[DeletedOrdersStore] Error setting seed initialized flag:', err);
  }
}

/**
 * Synchronize tombstones from remote Firestore deleted_orders collection
 */
export async function syncRemoteDeletedOrders(): Promise<void> {
  try {
    const colRef = collection(db, 'deleted_orders');
    const snap = await getDocs(colRef);
    if (!snap.empty) {
      let added = 0;
      snap.docs.forEach((d) => {
        const id = d.id.trim();
        if (id && !memoryDeletedIds.has(id)) {
          memoryDeletedIds.add(id);
          added++;
        }
      });
      if (added > 0) {
        saveToStorage(memoryDeletedIds);
        console.log(`[DeletedOrdersStore] Synchronized ${added} tombstones from Firestore`);
      }
    }
  } catch (e) {
    // Non-blocking
  }
}
