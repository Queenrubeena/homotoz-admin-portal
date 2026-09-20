import { doc, setDoc, getDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Order } from '../types';
import { sanitizeForFirestore } from './adminManagementService';

/**
 * Generate a canonical order ID: HMTZ-ORD-<timestamp>
 */
export function generateCanonicalOrderId(): string {
  return `HMTZ-ORD-${Date.now()}`;
}

export interface CanonicalOrderCreationResult {
  success: boolean;
  orderId: string;
  firestorePath: string;
  writeResult: 'SUCCESS' | 'FAILED';
  readBackExists: boolean;
  order: Order;
  error?: string;
}

/**
 * CANONICAL ORDER CREATION FUNCTION
 * 
 * Writes ONLY to: /orders/{sameOrderId}
 * Requires: auth.currentUser.uid (strictly no fallback customer UID like "CUST-801")
 * If Firebase user is null, stops order placement and returns Login Required error.
 * customerUid, customerId and userId must all strictly equal auth.currentUser.uid.
 * Preserves the exact same HMTZ-ORD-* ID end-to-end through:
 * UI -> repository -> Firestore -> confirmation screen.
 */
export async function createCanonicalOrder(
  orderPayload: Partial<Order> & { id: string }
): Promise<CanonicalOrderCreationResult> {
  const orderId = orderPayload.id;
  const firestorePath = `/orders/${orderId}`;

  // Require auth.currentUser.uid - strictly no fallbacks like "CUST-801"
  const currentAuthUid = auth?.currentUser?.uid;
  if (!currentAuthUid) {
    const loginError = 'Login Required: A valid Firebase user authentication session (auth.currentUser.uid) is required to place an order.';
    console.error(`[createCanonicalOrder] Order placement stopped: ${loginError}`);
    return {
      success: false,
      orderId,
      firestorePath,
      writeResult: 'FAILED',
      readBackExists: false,
      order: null as any,
      error: 'Login Required'
    };
  }

  // customerUid, customerId and userId must all strictly equal auth.currentUser.uid
  const customerUid = currentAuthUid;

  const finalOrder: Order & { customerUid?: string; orderId?: string } = {
    ...orderPayload,
    id: orderId,
    orderId: orderId,
    customerUid: customerUid,
    customerId: customerUid,
    userId: customerUid,
    createdAt: orderPayload.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  } as Order;

  const docRef = doc(db, 'orders', orderId);
  const sanitized = sanitizeForFirestore(finalOrder);

  let writeResult: 'SUCCESS' | 'FAILED' = 'FAILED';
  let readBackExists = false;
  let writeError: string | undefined;

  try {
    // Write only to /orders/{sameOrderId}
    await setDoc(docRef, sanitized);
    writeResult = 'SUCCESS';
  } catch (err: any) {
    writeResult = 'FAILED';
    writeError = err?.message || String(err);
    console.error(`[createCanonicalOrder] Firestore write error for ${firestorePath}:`, err);
  }

  // Read-back verification
  try {
    const snap = await getDoc(docRef);
    readBackExists = snap.exists();
  } catch (readErr: any) {
    console.warn(`[createCanonicalOrder] Firestore read-back notice for ${firestorePath}:`, readErr?.message || readErr);
    readBackExists = false;
  }

  // Also sync to backend server store so GET /api/admin/orders includes newly placed order immediately
  try {
    const origin = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';
    await fetch(`${origin}/api/admin/orders/record`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order: finalOrder })
    });
  } catch (_) {
    // Non-blocking
  }

  return {
    success: writeResult === 'SUCCESS',
    orderId,
    firestorePath,
    writeResult,
    readBackExists,
    order: finalOrder,
    error: writeError
  };
}
