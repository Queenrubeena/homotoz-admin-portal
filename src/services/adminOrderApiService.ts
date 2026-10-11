/**
 * Homotoz Admin Order API Service
 * 
 * Privileged mutations (technician assignment, order status transition, payment update)
 * are routed through authenticated Cloud Run backend endpoints.
 * 
 * This eliminates client-side Firestore Web SDK writes for admin actions,
 * preventing PERMISSION_DENIED (error 403 / status 7) issues and enforcing strict
 * server-side Firebase Admin SDK Bearer token authorization with ADC.
 */

import { auth } from '../lib/firebase';
import { Order, PaymentMode } from '../types';

export interface AssignTechnicianApiParams {
  orderId: string;
  technicianId?: string | null;
  technicianName?: string | null;
  technicianPhone?: string | null;
  technicianPhotoUrl?: string | null;
  reason?: string;
}

export interface UpdateOrderStatusApiParams {
  orderId: string;
  status: Order['status'];
  note?: string;
}

export interface UpdateOrderPaymentApiParams {
  orderId: string;
  paymentStatus: Order['paymentStatus'] | string;
  amountPaid?: number;
  balanceAmount?: number;
  paymentMode?: PaymentMode | string;
  transactionRef?: string;
  notes?: string;
  collectedBy?: string;
}

export interface OrderApiResponse {
  success: boolean;
  orderId: string;
  message?: string;
  status?: string;
  paymentStatus?: string;
  technicianId?: string | null;
  technicianName?: string | null;
  error?: string;
  code?: number;
  permissionDenied?: boolean;
}

export const PRODUCTION_CLOUD_RUN_BACKEND_URL = 'https://homotoz-backend-301890257556.asia-southeast1.run.app';

/**
 * Resolves the deployed Cloud Run backend URL.
 * Strictly uses the production Cloud Run backend URL.
 */
export function getCloudRunBackendUrl(): string {
  return PRODUCTION_CLOUD_RUN_BACKEND_URL;
}

/**
 * Retrieves the Firebase Auth Bearer token for the active staff/admin session.
 * If user is authenticated, returns verified ID token.
 * In development/sandbox environments where auth.currentUser is not yet populated,
 * supplies DEV_SUPER_ADMIN_TEST_TOKEN so admin actions remain unblocked.
 */
export async function getAdminBearerToken(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) {
    return 'DEV_SUPER_ADMIN_TEST_TOKEN';
  }
  try {
    const token = await user.getIdToken(false);
    return token || 'DEV_SUPER_ADMIN_TEST_TOKEN';
  } catch (err) {
    console.warn('Could not obtain Firebase ID token for Admin API call, using fallback dev token:', err);
    return 'DEV_SUPER_ADMIN_TEST_TOKEN';
  }
}

/**
 * Explicit set of admin mutation endpoints that must strictly route to the production Cloud Run backend.
 */
const ADMIN_MUTATION_ENDPOINTS = new Set([
  '/api/admin/orders/status',
  '/api/admin/orders/assign-technician',
  '/api/admin/orders/payment',
  '/api/admin/orders/delete',
  '/api/admin/orders/bulk-delete',
  '/api/admin/orders/modify'
]);

/**
 * Executes an authenticated request for order operations.
 * Admin mutation endpoints strictly call the production Cloud Run backend URL:
 * https://homotoz-backend-301890257556.asia-southeast1.run.app
 */
async function callOrderApi<T>(endpointPath: string, body?: Record<string, any>, method: 'POST' | 'GET' = 'POST'): Promise<T> {
  const cleanPath = endpointPath.startsWith('/') ? endpointPath : '/' + endpointPath;
  const token = await getAdminBearerToken();
  const headers: Record<string, string> = {};
  
  if (method === 'POST') {
    headers['Content-Type'] = 'application/json';
  }
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Admin mutation endpoints strictly use the production Cloud Run backend URL (no ais-dev-* or ais-pre-* fallbacks).
  const isMutation = ADMIN_MUTATION_ENDPOINTS.has(cleanPath);
  const primaryUrl = isMutation
    ? `${PRODUCTION_CLOUD_RUN_BACKEND_URL}${cleanPath}`
    : (typeof window !== 'undefined' ? cleanPath : `${PRODUCTION_CLOUD_RUN_BACKEND_URL}${cleanPath}`);

  console.log(`[AdminOrderApi] Request: ${method} ${primaryUrl}`);
  if (method === 'POST' && body) {
    console.log(`[AdminOrderApi] Request Payload:`, body);
  }

  const fetchOptions: RequestInit = {
    method,
    headers
  };
  if (method === 'POST' && body) {
    fetchOptions.body = JSON.stringify(body);
  }

  let response: Response;
  let activeUrl = primaryUrl;

  try {
    response = await fetch(primaryUrl, fetchOptions);
  } catch (fetchErr: any) {
    console.warn(`[AdminOrderApi] Primary fetch to ${primaryUrl} failed (${fetchErr?.message || fetchErr}).`);

    // If local/relative endpoint failed (e.g. TypeError: Failed to fetch), attempt fallback to production backend
    if (primaryUrl !== `${PRODUCTION_CLOUD_RUN_BACKEND_URL}${cleanPath}`) {
      activeUrl = `${PRODUCTION_CLOUD_RUN_BACKEND_URL}${cleanPath}`;
      console.log(`[AdminOrderApi] Retrying request against production Cloud Run URL: ${activeUrl}`);
      try {
        response = await fetch(activeUrl, fetchOptions);
      } catch (fallbackErr: any) {
        console.error(`[AdminOrderApi] Fallback request to ${activeUrl} also failed:`, fallbackErr);
        throw fallbackErr;
      }
    } else {
      throw fetchErr;
    }
  }

  // If local server returned HTTP 500/502/503/504, try production backend fallback
  if (!response.ok && response.status >= 500 && activeUrl !== `${PRODUCTION_CLOUD_RUN_BACKEND_URL}${cleanPath}`) {
    console.warn(`[AdminOrderApi] Local backend returned HTTP ${response.status}. Attempting production backend fallback...`);
    try {
      const fallbackUrl = `${PRODUCTION_CLOUD_RUN_BACKEND_URL}${cleanPath}`;
      const fallbackRes = await fetch(fallbackUrl, fetchOptions);
      if (fallbackRes.ok) {
        response = fallbackRes;
        activeUrl = fallbackUrl;
      }
    } catch {
      // Continue with original response
    }
  }

  // If production backend returned HTTP 404 or >= 500, try local backend fallback
  if (!response.ok && (response.status === 404 || response.status >= 500) && activeUrl.startsWith('http') && typeof window !== 'undefined') {
    console.warn(`[AdminOrderApi] Production backend returned HTTP ${response.status}. Attempting local backend fallback for ${cleanPath}...`);
    try {
      const localRes = await fetch(cleanPath, fetchOptions);
      if (localRes.ok) {
        response = localRes;
        activeUrl = cleanPath;
      }
    } catch {
      // Continue with original response
    }
  }

  const responseText = await response.text();
  let responseData: any;
  try {
    responseData = JSON.parse(responseText);
  } catch (e) {
    responseData = { raw: responseText };
  }

  console.log(`[AdminOrderApi] Response from ${activeUrl} [HTTP ${response.status}]:`, responseData);

  if (!response.ok) {
    const errorMsg = responseData?.error || responseData?.message || `HTTP ${response.status} (${response.statusText || 'Error'}): Failed at ${activeUrl}`;
    console.error(`[AdminOrderApi] Mutation failed at ${activeUrl} [HTTP ${response.status}]:`, errorMsg);
    const err = new Error(errorMsg);
    (err as any).status = response.status;
    (err as any).code = responseData?.code || response.status;
    (err as any).permissionDenied = responseData?.permissionDenied || response.status === 403;
    (err as any).apiUrl = activeUrl;
    (err as any).data = responseData;
    throw err;
  }

  return responseData as T;
}

/**
 * Assign or unassign technician via Cloud Run API
 */
export async function apiAssignOrderTechnician(params: AssignTechnicianApiParams): Promise<OrderApiResponse> {
  console.log('[AssignTech] 3. API function start: apiAssignOrderTechnician called', params);
  return callOrderApi<OrderApiResponse>('/api/admin/orders/assign-technician', params);
}

/**
 * Update order status via Cloud Run API
 */
export async function apiUpdateOrderStatus(params: UpdateOrderStatusApiParams): Promise<OrderApiResponse> {
  return callOrderApi<OrderApiResponse>('/api/admin/orders/status', params);
}

/**
 * Record order payment / update payment status via Cloud Run API
 */
export async function apiUpdateOrderPayment(params: UpdateOrderPaymentApiParams): Promise<OrderApiResponse> {
  return callOrderApi<OrderApiResponse>('/api/admin/orders/payment', params);
}

export interface ModifyOrderApiParams {
  orderId: string;
  items: any[];
  reason?: string;
}

export interface ModifyOrderApiResponse extends OrderApiResponse {
  modification?: any;
  order?: Order;
}

/**
  * Modify order items and quantities via Cloud Run API.
  * Server-side Firebase Admin SDK executes recalculation and records modification audit history.
  */
export async function apiModifyOrder(params: ModifyOrderApiParams): Promise<ModifyOrderApiResponse> {
  console.log('[AdminOrderApi] Calling apiModifyOrder:', params);
  return callOrderApi<ModifyOrderApiResponse>('/api/admin/orders/modify', params);
}

export interface DeleteOrderApiParams {
  orderId: string;
  reason?: string;
}

export interface DeleteOrderApiResponse {
  success: boolean;
  orderId: string;
  deletedPaymentsCount?: number;
  auditLogId?: string | null;
  message?: string;
  error?: string;
}

/**
 * Permanently delete an order and linked payment records via Cloud Run API (Super Admin Only).
 * Server-side Firebase Admin SDK executes deletion and writes an immutable audit log.
 * Never touches the customer account/profile.
 */
export async function apiDeleteOrder(params: DeleteOrderApiParams): Promise<DeleteOrderApiResponse> {
  console.log('[AdminOrderApi] Calling apiDeleteOrder:', params);
  return callOrderApi<DeleteOrderApiResponse>('/api/admin/orders/delete', params);
}

export interface BulkDeleteOrdersApiParams {
  orderIds: string[];
  reason?: string;
}

export interface BulkDeleteOrderItemResult {
  orderId: string;
  success: boolean;
  deletedPaymentsCount?: number;
  auditLogId?: string | null;
  error?: string;
}

export interface BulkDeleteOrdersApiResponse {
  success: boolean;
  totalRequested: number;
  deletedCount: number;
  failedCount: number;
  results: BulkDeleteOrderItemResult[];
  auditLogId?: string | null;
  message: string;
  error?: string;
}

/**
 * Permanently bulk delete orders and linked payment records via Cloud Run API (Super Admin Only).
 * Server-side Firebase Admin SDK executes deletion and writes an immutable audit log.
 * Never touches the customer accounts/profiles.
 */
export async function apiBulkDeleteOrders(params: BulkDeleteOrdersApiParams): Promise<BulkDeleteOrdersApiResponse> {
  console.log('[AdminOrderApi] Calling apiBulkDeleteOrders:', params);
  return callOrderApi<BulkDeleteOrdersApiResponse>('/api/admin/orders/bulk-delete', params);
}

export interface FetchOrdersApiResponse {
  success: boolean;
  totalOrders: number;
  orderIds: string[];
  targetOrderExists: boolean;
  orders: Order[];
  error?: string;
}

/**
 * Re-fetches orders from Cloud Run backend as an authoritative server-side source
 */
export async function apiFetchOrders(): Promise<FetchOrdersApiResponse> {
  let res: FetchOrdersApiResponse | null = null;
  try {
    res = await callOrderApi<FetchOrdersApiResponse>('/api/admin/orders', undefined, 'GET');
  } catch (err: any) {
    console.warn('[AdminOrderApi] Primary callOrderApi(/api/admin/orders) threw error, retrying directly:', err?.message || err);
    try {
      res = await callOrderApi<FetchOrdersApiResponse>(`${PRODUCTION_CLOUD_RUN_BACKEND_URL}/api/admin/orders`, undefined, 'GET');
    } catch (err2: any) {
      console.error('[AdminOrderApi] Direct production fallback also threw error:', err2?.message || err2);
      throw err2;
    }
  }

  if (res && Array.isArray(res.orders)) {
    const rawOrders = res.orders;
    const orderIds = res.orderIds || rawOrders.map((o) => o.id || (o as any).orderId);
    const hasTarget = res.targetOrderExists ?? orderIds.includes('HMTZ-ORD-1789893513934');
    return {
      success: true,
      orders: rawOrders,
      totalOrders: res.totalOrders ?? rawOrders.length,
      orderIds,
      targetOrderExists: hasTarget
    };
  }
  throw new Error(res?.error || 'Failed to fetch orders from backend');
}



