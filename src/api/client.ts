import type { LifestyleProfile } from '../domain/compatibility';
import type { DormGender, RoommateCandidate } from '../domain/roommates';

export type UserRole = 'student' | 'admin';

export interface AuthUser {
  id: number;
  username: string;
  displayName: string;
  role: UserRole;
  isActive: boolean;
  isVerified: boolean;
  createdAt: string;
}

export interface UserProfile extends LifestyleProfile {
  userId: number;
  dormitory: string;
  gender: DormGender;
  major: string;
  telegramId: string;
  bio: string;
  updatedAt: string;
}

export interface RoommateRequestItem {
  id: number;
  fromUserId: number;
  toUserId: number;
  fromName: string;
  toName: string;
  dormitory: string | null;
  introMessage: string;
  status: 'pending' | 'accepted' | 'rejected';
  direction: 'incoming' | 'outgoing';
  contactTelegram: string | null;
  createdAt: string;
}

export interface RoommateAgreement {
  requestId: number;
  quietHours: string;
  cleaningSchedule: string;
  guestPolicy: string;
  sharedExpenses: string;
  updatedAt: string | null;
}

export interface AdminOverview {
  totalUsers: number;
  activeProfiles: number;
  totalRequests: number;
  acceptedMatches: number;
}

export interface AdminUserItem extends AuthUser {
  dormitory: string | null;
  major: string | null;
  telegramId: string | null;
}

export interface AdminReportItem {
  id: number;
  reason: string;
  status: 'open' | 'resolved';
  reporterName: string;
  reporterUsername: string;
  reportedUserId: number;
  reportedName: string;
  reportedUsername: string;
  createdAt: string;
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

interface Envelope<T> {
  ok: boolean;
  data?: T;
  error?: { code: string; message: string };
}

async function request<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {},
): Promise<T> {
  const { token, headers, ...rest } = options;
  const mergedHeaders = new Headers(headers);
  if (!mergedHeaders.has('Content-Type') && rest.body) {
    mergedHeaders.set('Content-Type', 'application/json');
  }
  if (token) {
    mergedHeaders.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(path, { ...rest, headers: mergedHeaders });
  } catch {
    throw new ApiError('NETWORK_ERROR', 'خطا در برقراری ارتباط با سرور.', 0);
  }

  let parsed: Envelope<T>;
  try {
    parsed = (await res.json()) as Envelope<T>;
  } catch {
    throw new ApiError('INVALID_RESPONSE', 'پاسخ نامعتبر از سرور دریافت شد.', res.status);
  }

  if (!res.ok || !parsed.ok || parsed.data === undefined) {
    throw new ApiError(
      parsed.error?.code ?? 'API_ERROR',
      parsed.error?.message ?? 'خطایی در پردازش درخواست رخ داد.',
      res.status,
    );
  }

  return parsed.data;
}

export const apiClient = {
  register(payload: { username: string; password: string; displayName: string }) {
    return request<{ token: string; user: AuthUser }>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { username: string; password: string }) {
    return request<{ token: string; user: AuthUser }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMe(token: string) {
    return request<{ user: AuthUser; profile: UserProfile | null }>(
      '/api/v1/profile/me',
      { token },
    );
  },

  updateMe(
    token: string,
    payload: LifestyleProfile & {
      displayName?: string;
      dormitory: string;
      gender: DormGender;
      telegramId: string;
    },
  ) {
    return request<{ user: AuthUser; profile: UserProfile }>(
      '/api/v1/profile/me',
      {
        method: 'PUT',
        token,
        body: JSON.stringify(payload),
      },
    );
  },

  getRoommates(
    token: string,
    params?: {
      gender?: string;
      dormitory?: string;
      nonSmokingOnly?: boolean;
      limit?: number;
      offset?: number;
    },
  ) {
    const qs = new URLSearchParams();
    if (params?.gender && params.gender !== 'all') qs.set('gender', params.gender);
    if (params?.dormitory) qs.set('dormitory', params.dormitory);
    if (params?.nonSmokingOnly) qs.set('nonSmokingOnly', 'true');
    if (params?.limit !== undefined) qs.set('limit', String(params.limit));
    if (params?.offset !== undefined) qs.set('offset', String(params.offset));
    const query = qs.toString();
    return request<{
      candidates: RoommateCandidate[];
      total: number;
      limit: number;
      offset: number;
    }>(`/api/v1/roommates${query ? `?${query}` : ''}`, { token });
  },

  blockUser(token: string, blockedUserId: number) {
    return request<{ blockedUserId: number }>('/api/v1/blocks', {
      method: 'POST',
      token,
      body: JSON.stringify({ blockedUserId }),
    });
  },

  sendRequest(token: string, toUserId: number, introMessage = '') {
    return request<{ request: { id: number } }>('/api/v1/requests', {
      method: 'POST',
      token,
      body: JSON.stringify({ toUserId, introMessage }),
    });
  },

  getRequests(token: string) {
    return request<{ requests: RoommateRequestItem[] }>('/api/v1/requests', {
      token,
    });
  },

  respondRequest(token: string, id: number, status: 'accepted' | 'rejected') {
    return request<{ request: { id: number; status: string } }>(
      `/api/v1/requests/${id}`,
      {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      },
    );
  },

  getAgreement(token: string, requestId: number) {
    return request<{ agreement: RoommateAgreement }>(
      `/api/v1/requests/${requestId}/agreement`,
      { token },
    );
  },

  saveAgreement(
    token: string,
    requestId: number,
    payload: Omit<RoommateAgreement, 'requestId' | 'updatedAt'>,
  ) {
    return request<{ agreement: RoommateAgreement }>(
      `/api/v1/requests/${requestId}/agreement`,
      {
        method: 'PUT',
        token,
        body: JSON.stringify(payload),
      },
    );
  },

  getAdminOverview(token: string) {
    return request<AdminOverview>('/api/v1/admin/overview', { token });
  },

  getAdminUsers(token: string) {
    return request<{ users: AdminUserItem[] }>('/api/v1/admin/users', { token });
  },

  updateAdminUser(
    token: string,
    id: number,
    payload: { isActive?: boolean; isVerified?: boolean; role?: UserRole },
  ) {
    return request<{ user: AuthUser }>(`/api/v1/admin/users/${id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify(payload),
    });
  },

  submitReport(token: string, reportedUserId: number, reason: string) {
    return request<{ report: { id: number } }>('/api/v1/reports', {
      method: 'POST',
      token,
      body: JSON.stringify({ reportedUserId, reason }),
    });
  },

  getAdminReports(token: string) {
    return request<{ reports: AdminReportItem[] }>('/api/v1/admin/reports', {
      token,
    });
  },

  resolveAdminReport(token: string, id: number, status: 'open' | 'resolved') {
    return request<{ report: { id: number; status: string } }>(
      `/api/v1/admin/reports/${id}`,
      {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      },
    );
  },
};
