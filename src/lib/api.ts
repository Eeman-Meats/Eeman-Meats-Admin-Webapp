export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'https://api.hextorq.tech/eeman-meats/api/v1';
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export type AdminUser = { id: string; name: string; phone: string; role: string };
export type Session = { token: string; expiresAt: string; user: AdminUser };

export class ApiError extends Error {
  constructor(message: string, readonly status?: number) { super(message); }
}

async function apiResponse<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers ?? {}) },
  });
  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') clearSession();
    const body = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    throw new ApiError(body?.error?.message ?? 'Request failed', response.status);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> { return (await apiResponse<{ data: T }>(path, options))?.data; }

export async function login(phone: string, password: string, rememberDevice = true): Promise<Session> {
  const session = await apiRequest<Session>('/auth/login', { method: 'POST', body: JSON.stringify({ phone, password }) });
  if (session.user.role !== 'ADMIN') throw new ApiError('Administrator access is required.', 403);
  const storage = rememberDevice ? window.localStorage : window.sessionStorage;
  clearSession();
  storage.setItem('eeman_admin_token', session.token);
  storage.setItem('eeman_admin_user', JSON.stringify(session.user));
  storage.setItem('eeman_admin_expires_at', session.expiresAt);
  return session;
}

export function clearSession() {
  if (typeof window === 'undefined') return;
  for (const storage of [window.localStorage, window.sessionStorage]) {
    storage.removeItem('eeman_admin_token'); storage.removeItem('eeman_admin_user'); storage.removeItem('eeman_admin_expires_at');
  }
}

export async function logout() {
  const token = getStoredToken();
  try { if (token) await fetch(`${API_BASE_URL}/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }); } finally { clearSession(); }
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  for (const storage of [window.localStorage, window.sessionStorage]) {
    const token = storage.getItem('eeman_admin_token');
    const expiresAt = storage.getItem('eeman_admin_expires_at');
    if (token && expiresAt && new Date(expiresAt).getTime() > Date.now()) return token;
    if (token || expiresAt) { storage.removeItem('eeman_admin_token'); storage.removeItem('eeman_admin_user'); storage.removeItem('eeman_admin_expires_at'); }
  }
  return null;
}

export function getStoredUser(): AdminUser | null {
  if (!getStoredToken()) return null;
  for (const storage of [window.localStorage, window.sessionStorage]) {
    const value = storage.getItem('eeman_admin_user');
    if (value) try { return JSON.parse(value) as AdminUser; } catch { return null; }
  }
  return null;
}

export type HealthStatus = { ok: boolean };
export type DashboardData = {
  range: { from: string; to: string };
  summary: { todayOrders: number; tomorrowRegularOrders: number; todayOffalOrders: number; revenuePaise: number; pendingOrders: number; lowStockProducts: number };
  salesTrend: { date: string; orders: number; revenuePaise: number }[];
  statusCounts: Record<string, number>;
  categoryTotals: { category: string; units: number; revenuePaise: number }[];
  offalStock: { productId: string; name: string; allocated: number; sold: number; remaining: number }[];
  lowStock: { productId: string; name: string; allocated: number; sold: number; remaining: number }[];
  recentOrders: { id: string; kind: string; status: string; paymentMethod: string; totalPaise: number; deliveryDate: string; createdAt: string; itemCount: number }[];
};
export type AdminProduct = { id: string; name: string; description: string; category: 'CHICKEN' | 'MUTTON' | 'LAMB' | 'OFFAL'; breedSource: 'VELLADU' | 'SEMBARI_AADU' | null; unit: 'PIECE' | 'PACK'; unitLabel: string; pricePaise: number; imageUrl: string | null; customizationOptions: string[]; customizationRequired: boolean; specialRequestEnabled: boolean; active: boolean };
export type ProductInput = Omit<AdminProduct, 'id' | 'imageUrl'> & { imageUrl?: string | null };
export async function adminProducts(params: { active: boolean; category?: string; search?: string } = { active: true }): Promise<AdminProduct[]> {
  const query = new URLSearchParams({ active: String(params.active), limit: '100', ...(params.category && params.category !== 'ALL' ? { category: params.category } : {}), ...(params.search ? { search: params.search } : {}) });
  return apiRequest<AdminProduct[]>(`/products/admin?${query}`);
}
export const createProduct = (input: ProductInput) => apiRequest<AdminProduct>('/products', { method: 'POST', body: JSON.stringify(input) });
export const updateProduct = (id: string, input: Partial<ProductInput>) => apiRequest<AdminProduct>(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const deactivateProduct = (id: string) => apiRequest<AdminProduct>(`/products/${id}`, { method: 'DELETE' });
export type OffalStockRow = { productId: string; name: string; unitLabel: string; allocated: number | null; sold: number; remaining: number | null; status: 'AVAILABLE' | 'SOLD_OUT' | 'UNAVAILABLE'; lastUpdatedAt: string | null };
export type OffalStockData = { saleDate: string; products: OffalStockRow[]; window: { open: boolean; start: string; end: string; nextOpen: string } };
export type OffalAudit = { id: string; productId: string; saleDate: string; allocatedBefore: number; allocatedAfter: number; actor: { name: string; phone: string }; product: { name: string }; createdAt: string };
export const offalStock = (date: string) => apiRequest<OffalStockData>(`/offal/stock?date=${encodeURIComponent(date)}`);
export const updateOffalStock = (saleDate: string, items: { productId: string; allocated: number }[]) => apiRequest<OffalStockRow[]>('/offal/stock/bulk', { method: 'POST', body: JSON.stringify({ saleDate, items }) });
export const offalAudit = (date: string) => apiRequest<OffalAudit[]>(`/offal/stock/audit?date=${encodeURIComponent(date)}`);
export type OrderStatus = 'PLACED' | 'CONFIRMED' | 'PACKING' | 'READY_FOR_DELIVERY' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED';
export type AdminOrder = { id: string; kind: 'REGULAR' | 'OFFAL'; status: OrderStatus; paymentMethod: 'CASH_ON_DELIVERY' | 'RAZORPAY'; paymentStatus: string; deliveryDate: string; subtotalPaise: number; deliveryPaise: number; totalPaise: number; createdAt: string; customer: { name: string; phone: string | null }; items: { productName: string; unitLabel: string; unitPricePaise: number; quantity: number; lineTotalPaise: number; note: string | null; customizationOption: string | null }[] };
export type AdminOrderDetail = AdminOrder & { addressSnapshot: { label?: string; recipient?: string; phone?: string; line1?: string; line2?: string; city?: string; postalCode?: string; instructions?: string } | null; note: string | null; payment: { paymentStatus: string; razorpayOrderId?: string | null; paymentId?: string | null; refundId?: string | null } };
export async function adminOrders(params: Record<string, string> = {}) { const query = new URLSearchParams({ limit: '100', ...params }); return apiResponse<{ data: AdminOrder[]; pagination: { total: number; limit: number; offset: number } }>(`/orders/admin?${query}`); }
export const adminOrder = (id: string) => apiRequest<AdminOrderDetail>(`/orders/admin/${id}`);
export const updateAdminOrderStatus = (id: string, status: OrderStatus) => apiRequest<AdminOrder>(`/orders/admin/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
export function productImageUrl(url: string | null) { return url ? (url.startsWith('http') ? url : `${API_ORIGIN}${url}`) : null; }
export function uploadProductImage(file: File, onProgress?: (progress: number) => void): Promise<{ url: string; size: number }> {
  return new Promise((resolve, reject) => {
    const token = getStoredToken();
    const request = new XMLHttpRequest();
    request.open('POST', `${API_BASE_URL}/uploads/images`);
    if (token) request.setRequestHeader('Authorization', `Bearer ${token}`);
    request.upload.onprogress = (event) => { if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100)); };
    request.onerror = () => reject(new ApiError('Image upload failed'));
    request.onload = () => { let body: { data?: { url: string; size: number }; error?: { message?: string } } = {}; try { body = JSON.parse(request.responseText); } catch { /* ignore malformed response */ } if (request.status >= 200 && request.status < 300 && body.data) resolve(body.data); else reject(new ApiError(body.error?.message ?? 'Image upload failed', request.status)); };
    const data = new FormData(); data.append('image', file); request.send(data);
  });
}
export const dashboard = (from?: string, to?: string) => apiRequest<DashboardData>(`/admin/dashboard?${new URLSearchParams({ ...(from ? { from } : {}), ...(to ? { to } : {}) })}`);
export async function health(): Promise<HealthStatus> {
  const response = await fetch(`${API_ORIGIN}/health`, { cache: 'no-store' });
  if (!response.ok) throw new ApiError('Health check failed', response.status);
  return response.json() as Promise<HealthStatus>;
}
