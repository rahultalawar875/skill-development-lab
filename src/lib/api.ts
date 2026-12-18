import type {
  AnalysisResult,
  CorrectionMode,
  CorrectionRecord,
  PublicUser,
  WritingTone,
} from '../types.ts';

let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const response = await fetch(path, {
    ...options,
    headers,
    credentials: 'same-origin',
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : {};

  if (!response.ok) {
    const message =
      typeof data?.error === 'string' && data.error.trim()
        ? data.error
        : 'Something went wrong. Please try again.';
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export interface AuthStats {
  totalCorrections: number;
  totalIssuesFixed: number;
  totalWordsReviewed: number;
}

export const api = {
  async register(payload: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) {
    const res = await request<{ token: string; user: PublicUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  async login(payload: { email: string; password: string }) {
    const res = await request<{ token: string; user: PublicUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  async logout() {
    await request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
    setAuthToken(null);
  },

  async me() {
    return request<{ user: PublicUser; stats: AuthStats }>('/api/auth/me');
  },

  async updateProfile(name: string) {
    return request<{ user: PublicUser }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    });
  },

  async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
  }) {
    return request<{ ok: boolean; message: string }>('/api/auth/password', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteAccount() {
    const res = await request<{ ok: boolean }>('/api/auth/account', {
      method: 'DELETE',
    });
    setAuthToken(null);
    return res;
  },

  async previewAnalysis(payload: {
    text: string;
    mode: CorrectionMode;
    tone: WritingTone;
  }) {
    return request<{ result: AnalysisResult; mode: CorrectionMode; tone: WritingTone }>(
      '/api/corrections/preview',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  async analyze(payload: {
    text: string;
    mode: CorrectionMode;
    tone: WritingTone;
  }) {
    return request<{ record: CorrectionRecord }>('/api/corrections/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async listCorrections() {
    return request<{ records: CorrectionRecord[] }>('/api/corrections');
  },

  async deleteCorrection(id: string) {
    return request<{ ok: boolean }>(`/api/corrections/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async clearCorrections() {
    return request<{ ok: boolean; deletedCount: number }>('/api/corrections', {
      method: 'DELETE',
    });
  },
};
