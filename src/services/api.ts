import type {
  ContactPhone,
  PublicVehicle,
  ShowroomSettings,
  SocialLinks,
  Vehicle,
  VehicleStatus,
} from '../types/vehicle';

let cachedCsrfToken: string | null = null;

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown>;

  constructor(message: string, status: number, data: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function fetchCsrfToken(forceRefresh = false): Promise<string> {
  if (cachedCsrfToken && !forceRefresh) return cachedCsrfToken;
  const res = await fetch('/api/auth/csrf', {
    method: 'GET',
    credentials: 'include',
  });
  if (!res.ok) {
    throw new ApiError('Failed to obtain security CSRF token.', res.status);
  }
  const data = (await res.json()) as { csrfToken?: string };
  if (!data.csrfToken) {
    throw new ApiError('Invalid CSRF token payload.', 500);
  }
  cachedCsrfToken = data.csrfToken;
  return cachedCsrfToken;
}

async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    formData?: FormData;
  } = {}
): Promise<T> {
  const method = options.method || 'GET';
  const headers: Record<string, string> = {};

  if (method !== 'GET') {
    headers['X-CSRF-Token'] = await fetchCsrfToken();
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response = await fetch(path, {
    method,
    credentials: 'include',
    headers,
    body: options.formData
      ? options.formData
      : options.body !== undefined
      ? JSON.stringify(options.body)
      : undefined,
  });

  // Auto-refresh CSRF once if cookie expired
  if (response.status === 403 && method !== 'GET') {
    headers['X-CSRF-Token'] = await fetchCsrfToken(true);
    response = await fetch(path, {
      method,
      credentials: 'include',
      headers,
      body: options.formData
        ? options.formData
        : options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined,
    });
  }

  const parsed = (await response.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;

  if (!response.ok) {
    throw new ApiError(
      typeof parsed.error === 'string' ? parsed.error : 'Request failed.',
      response.status,
      parsed
    );
  }

  return parsed as T;
}

export interface PublicBootstrapResponse {
  vehicles: PublicVehicle[];
  showroomSettings: ShowroomSettings;
  socialLinks: SocialLinks;
  contactPhones: ContactPhone[];
}

export async function fetchPublicBootstrap(): Promise<PublicBootstrapResponse> {
  return apiRequest<PublicBootstrapResponse>('/api/public/bootstrap');
}

export interface ServerQuoteResponse {
  ok: boolean;
  inquiryId: string;
  vehicleId: string;
  vehicleName: string;
  vehicleYear: number;
  authoritativePrice: number;
  tradeInValue: number;
  remainingBalance: number;
}

export async function submitServerQuote(payload: {
  vehicleId: string;
  tradeInValue: number;
  wilayaCode?: string;
  clientNote?: string;
  clientSubmittedPrice?: number;
  _hp?: string;
}): Promise<ServerQuoteResponse> {
  return apiRequest<ServerQuoteResponse>('/api/public/quote', {
    method: 'POST',
    body: payload,
  });
}

export async function submitServerContactRequest(payload: {
  desiredModel: string;
  budget?: string;
  wilayaCode?: string;
  clientNote?: string;
  _hp?: string;
}): Promise<{ ok: boolean; inquiryId: string }> {
  return apiRequest('/api/public/contact-request', {
    method: 'POST',
    body: payload,
  });
}

export async function fetchAdminSession(): Promise<{
  authenticated: boolean;
  email?: string;
  totpEnabled?: boolean;
}> {
  return apiRequest('/api/auth/session');
}

export async function loginAdmin(payload: {
  email: string;
  password: string;
  totpCode?: string;
  _hp?: string;
}): Promise<
  | { ok: true; email: string; totpEnabled: boolean }
  | { requires2FA: true; tempChallengeToken: string }
> {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: payload,
  });
}

export async function verifyAdmin2FA(payload: {
  tempChallengeToken: string;
  totpCode: string;
  _hp?: string;
}): Promise<{ ok: true; email: string; totpEnabled: boolean }> {
  return apiRequest('/api/auth/verify-2fa', {
    method: 'POST',
    body: payload,
  });
}

export async function logoutAdmin(): Promise<void> {
  await apiRequest('/api/auth/logout', { method: 'POST', body: {} });
}

export async function setupAdmin2FA(): Promise<{
  qrCodeDataUrl: string;
  manualEntryKey: string;
}> {
  return apiRequest('/api/auth/2fa/setup', { method: 'POST', body: {} });
}

export async function confirmAdmin2FA(
  totpCode: string
): Promise<{ ok: boolean; totpEnabled: boolean }> {
  return apiRequest('/api/auth/2fa/confirm', {
    method: 'POST',
    body: { totpCode },
  });
}

export async function disableAdmin2FA(
  currentPassword: string,
  totpCode?: string
): Promise<{ ok: boolean; totpEnabled: boolean }> {
  return apiRequest('/api/auth/2fa/disable', {
    method: 'POST',
    body: { currentPassword, totpCode },
  });
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean }> {
  return apiRequest('/api/auth/change-password', {
    method: 'POST',
    body: { currentPassword, newPassword },
  });
}

export async function requestPasswordReset(
  email: string
): Promise<{ ok: boolean; message: string }> {
  return apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: { email },
  });
}

export async function confirmPasswordReset(
  token: string,
  newPassword: string
): Promise<{ ok: boolean }> {
  return apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: { token, newPassword },
  });
}

export async function fetchAdminVehicles(): Promise<Vehicle[]> {
  const res = await apiRequest<{ vehicles: Vehicle[] }>('/api/admin/vehicles');
  return res.vehicles;
}

export async function saveAdminVehicle(
  vehicle: Vehicle,
  isEdit: boolean
): Promise<Vehicle[]> {
  const res = await apiRequest<{ ok: boolean; vehicles: Vehicle[] }>(
    isEdit
      ? `/api/admin/vehicles/${encodeURIComponent(vehicle.id)}`
      : '/api/admin/vehicles',
    {
      method: isEdit ? 'PUT' : 'POST',
      body: vehicle,
    }
  );
  return res.vehicles;
}

export async function updateAdminVehicleStatus(
  id: string,
  status: VehicleStatus
): Promise<Vehicle[]> {
  const res = await apiRequest<{ ok: boolean; vehicles: Vehicle[] }>(
    `/api/admin/vehicles/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body: { status },
    }
  );
  return res.vehicles;
}

export async function markAdminVehicleSold(
  id: string,
  data: {
    salePrice: number;
    buyerName: string;
    buyerPhone: string;
    dateSold: string;
  }
): Promise<Vehicle[]> {
  const res = await apiRequest<{ ok: boolean; vehicles: Vehicle[] }>(
    `/api/admin/vehicles/${encodeURIComponent(id)}/sell`,
    {
      method: 'POST',
      body: data,
    }
  );
  return res.vehicles;
}

export async function deleteAdminVehicle(id: string): Promise<Vehicle[]> {
  const res = await apiRequest<{ ok: boolean; vehicles: Vehicle[] }>(
    `/api/admin/vehicles/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
  return res.vehicles;
}

export async function uploadAdminVehicleImage(
  file: File
): Promise<{ ok: boolean; url: string; filename: string }> {
  const formData = new FormData();
  formData.append('image', file);
  return apiRequest('/api/admin/upload', {
    method: 'POST',
    formData,
  });
}

export async function updateAdminSettings(payload: {
  visibility?: ShowroomSettings;
  socialLinks?: SocialLinks;
  contactPhones?: ContactPhone[];
}): Promise<{
  ok: boolean;
  config: {
    visibility: ShowroomSettings;
    socialLinks: SocialLinks;
    contactPhones: ContactPhone[];
  };
}> {
  return apiRequest('/api/admin/settings', {
    method: 'PUT',
    body: payload,
  });
}

export async function importAdminBackup(payload: {
  vehicles: Vehicle[];
  socialLinks?: SocialLinks;
  showroomSettings?: ShowroomSettings;
  contactPhones?: ContactPhone[];
}): Promise<{
  ok: boolean;
  vehicles: Vehicle[];
  config: {
    visibility: ShowroomSettings;
    socialLinks: SocialLinks;
    contactPhones: ContactPhone[];
  };
}> {
  return apiRequest('/api/admin/backup/import', {
    method: 'POST',
    body: payload,
  });
}

export async function resetAdminDefaults(): Promise<Vehicle[]> {
  const res = await apiRequest<{ ok: boolean; vehicles: Vehicle[] }>(
    '/api/admin/reset-defaults',
    { method: 'POST', body: {} }
  );
  return res.vehicles;
}

export async function runEncryptedBackupNow(): Promise<{
  ok: boolean;
  filename: string;
  bytes: number;
  createdAt: string;
}> {
  return apiRequest('/api/admin/backup/run-now', {
    method: 'POST',
    body: {},
  });
}

export interface ServerSecurityLog {
  id: string;
  event_type: string;
  severity: 'info' | 'warning' | 'critical';
  ip: string;
  path: string;
  details: string;
  created_at: string;
}

export async function fetchSecurityLogs(): Promise<ServerSecurityLog[]> {
  const res = await apiRequest<{ logs: ServerSecurityLog[] }>(
    '/api/admin/security-logs'
  );
  return res.logs;
}
