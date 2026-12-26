export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'https://api.hextorq.tech/eeman-meats/api/v1';
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export type AdminUser = { id: string; name: string; phone: string; role: string };
export type Session = { token: string; expiresAt: string; user: AdminUser };

export class ApiError extends Error {
  constructor(message: string, readonly status?: number) { super(message); }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window === 'undefined' ? null : window.localStorage.getItem('eeman_admin_token');
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers ?? {}) },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    throw new ApiError(body?.error?.message ?? 'Request failed', response.status);
  }
  if (response.status === 204) return undefined as T;
  const body = await response.json() as { data: T };
  return body.data;
}

export async function login(phone: string, password: string): Promise<Session> {
  const session = await apiRequest<Session>('/auth/login', { method: 'POST', body: JSON.stringify({ phone, password }) });
  if (session.user.role !== 'ADMIN') throw new ApiError('Administrator access is required.', 403);
  window.localStorage.setItem('eeman_admin_token', session.token);
  window.localStorage.setItem('eeman_admin_user', JSON.stringify(session.user));
  return session;
}

export function logout() {
  window.localStorage.removeItem('eeman_admin_token');
  window.localStorage.removeItem('eeman_admin_user');
}

export type HealthStatus = { ok: boolean };
export async function health(): Promise<HealthStatus> {
  const response = await fetch(`${API_ORIGIN}/health`, { cache: 'no-store' });
  if (!response.ok) throw new ApiError('Health check failed', response.status);
  return response.json() as Promise<HealthStatus>;
}
