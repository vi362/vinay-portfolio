import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type {
  CPAgentConfig,
  CPAgentRunLog,
  CPAnalyticsData,
  CPApplication,
  CPApprovalRequest,
  CPAssistantMessage,
  CPAuditLog,
  CPAutomationConfig,
  CPCareerGoal,
  CPCompany,
  CPCoverLetter,
  CPIntegration,
  CPInterview,
  CPJob,
  CPNotification,
  CPOverviewData,
  CPResumeVersion,
  CPSearchProfile,
  CPSkillGapAnalysis,
  CPUserPublic,
} from '../../types/careerpilot';

function resolveCareerPilotBaseUrl(): string {
  const configured = ((import.meta.env.VITE_CAREERPILOT_API_BASE_URL as string | undefined) || '').trim();
  if (!configured) return '/api/careerpilot';
  if (configured.startsWith('/')) return configured.replace(/\/+$/, '') || '/api/careerpilot';
  try {
    const parsed = new URL(configured);
    const isLocalTarget =
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '0.0.0.0';
    if (typeof window !== 'undefined' && isLocalTarget && parsed.origin !== window.location.origin) {
      return '/api/careerpilot';
    }
    return configured.replace(/\/+$/, '');
  } catch {
    return '/api/careerpilot';
  }
}

export const CAREERPILOT_API_BASE_URL = resolveCareerPilotBaseUrl();

// Strictly in-memory session token store (never touches localStorage/sessionStorage or portfolio admin tokens)
let accessTokenMem: string | null = null;
let refreshTokenMem: string | null = null;
let gateBlockedHandler: ((code: string, message: string) => void) | null = null;

export const cpTokenStore = {
  getAccess: () => accessTokenMem,
  getRefresh: () => refreshTokenMem,
  setTokens(access: string, refresh: string) {
    accessTokenMem = access;
    refreshTokenMem = refresh;
  },
  clear() {
    accessTokenMem = null;
    refreshTokenMem = null;
  },
  onGateBlocked(fn: ((code: string, message: string) => void) | null) {
    gateBlockedHandler = fn;
  },
};

export const cpClient = axios.create({
  baseURL: CAREERPILOT_API_BASE_URL,
  timeout: 15000,
  headers: { Accept: 'application/json' },
});

cpClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessTokenMem) {
    config.headers.Authorization = `Bearer ${accessTokenMem}`;
  }
  return config;
});

let refreshingPromise: Promise<string | null> | null = null;

cpClient.interceptors.response.use(
  (resp) => resp,
  async (error: AxiosError<{ code?: string; error?: string; message?: string }>) => {
    const status = error.response?.status;
    const data = error.response?.data;
    if (
      (status === 403 || status === 503) &&
      data?.code &&
      ['CAREERPILOT_DISABLED', 'CAREERPILOT_MAINTENANCE', 'DIRECT_ACCESS_DISABLED'].includes(data.code)
    ) {
      gateBlockedHandler?.(data.code, data.error || 'CareerPilot AI is currently unavailable.');
      return Promise.reject(error);
    }

    const original = error.config as InternalAxiosRequestConfig & { _cpRetry?: boolean };
    const isAuth = original?.url?.includes('/auth/');
    if (status === 401 && original && !original._cpRetry && !isAuth && refreshTokenMem) {
      original._cpRetry = true;
      if (!refreshingPromise) {
        refreshingPromise = axios
          .post<{ accessToken: string; refreshToken: string }>(
            `${CAREERPILOT_API_BASE_URL}/auth/refresh`,
            { refreshToken: refreshTokenMem }
          )
          .then((r) => {
            cpTokenStore.setTokens(r.data.accessToken, r.data.refreshToken);
            return r.data.accessToken;
          })
          .catch(() => {
            cpTokenStore.clear();
            return null;
          })
          .finally(() => {
            refreshingPromise = null;
          });
      }
      const next = await refreshingPromise;
      if (next) {
        original.headers.Authorization = `Bearer ${next}`;
        return cpClient(original);
      }
    }
    return Promise.reject(error);
  }
);

export function cpExtractError(err: unknown, fallback = 'Request failed. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    const d = err.response?.data as { error?: string; message?: string } | undefined;
    if (d?.error) return d.error;
    if (d?.message) return d.message;
    return err.message || fallback;
  }
  return err instanceof Error ? err.message : fallback;
}

export const careerPilotApi = {
  auth: {
    async register(payload: { email: string; password: string; fullName: string }) {
      const { data } = await cpClient.post<{ accessToken: string; refreshToken: string; user: CPUserPublic }>(
        '/auth/register',
        payload
      );
      cpTokenStore.setTokens(data.accessToken, data.refreshToken);
      return data.user;
    },
    async login(payload: { email: string; password: string }) {
      const { data } = await cpClient.post<{ accessToken: string; refreshToken: string; user: CPUserPublic }>(
        '/auth/login',
        payload
      );
      cpTokenStore.setTokens(data.accessToken, data.refreshToken);
      return data.user;
    },
    async logout() {
      try {
        await cpClient.post('/auth/logout', { refreshToken: refreshTokenMem });
      } finally {
        cpTokenStore.clear();
      }
    },
    async forgotPassword(email: string) {
      const { data } = await cpClient.post<{ message: string }>('/auth/forgot-password', { email });
      return data.message;
    },
    async me() {
      const { data } = await cpClient.get<CPUserPublic>('/auth/me');
      return data;
    },
    async changePassword(payload: { currentPassword: string; newPassword: string }) {
      const { data } = await cpClient.post<{ message: string }>('/auth/change-password', payload);
      return data.message;
    },
  },
  async getOverview() {
    const { data } = await cpClient.get<CPOverviewData>('/overview');
    return data;
  },
  jobs: {
    async list(params?: { q?: string; workMode?: string; employmentType?: string; saved?: boolean; minScore?: number }) {
      const { data } = await cpClient.get<CPJob[]>('/jobs', { params });
      return data;
    },
    async get(id: string) {
      const { data } = await cpClient.get<CPJob>(`/jobs/${encodeURIComponent(id)}`);
      return data;
    },
    async importManual(payload: Partial<CPJob>) {
      const { data } = await cpClient.post<CPJob>('/jobs/import-manual', payload);
      return data;
    },
    async syncAts(payload: { provider: 'greenhouse' | 'lever'; slug: string }) {
      const { data } = await cpClient.post<{ added: number; skipped: number; fetched: number }>(
        '/jobs/sync-ats',
        payload
      );
      return data;
    },
    async toggleSave(id: string, saved?: boolean) {
      const { data } = await cpClient.patch<CPJob>(`/jobs/${encodeURIComponent(id)}/save`, { saved });
      return data;
    },
    async remove(id: string) {
      await cpClient.delete(`/jobs/${encodeURIComponent(id)}`);
    },
  },
  profiles: {
    async list() {
      const { data } = await cpClient.get<CPSearchProfile[]>('/search-profiles');
      return data;
    },
    async create(payload: Partial<CPSearchProfile>) {
      const { data } = await cpClient.post<CPSearchProfile>('/search-profiles', payload);
      return data;
    },
    async update(id: string, payload: Partial<CPSearchProfile>) {
      const { data } = await cpClient.put<CPSearchProfile>(`/search-profiles/${encodeURIComponent(id)}`, payload);
      return data;
    },
    async run(id: string) {
      const { data } = await cpClient.post<{ profile: CPSearchProfile; addedFromAts: number; matchedCount: number }>(
        `/search-profiles/${encodeURIComponent(id)}/run`
      );
      return data;
    },
    async remove(id: string) {
      await cpClient.delete(`/search-profiles/${encodeURIComponent(id)}`);
    },
  },
  resumes: {
    async list() {
      const { data } = await cpClient.get<CPResumeVersion[]>('/resumes');
      return data;
    },
    async upload(formData: FormData) {
      const { data } = await cpClient.post<CPResumeVersion>('/resumes/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    },
    async analyzeAts(id: string, payload: { jobId?: string; jobDescription?: string }) {
      const { data } = await cpClient.post<CPResumeVersion>(
        `/resumes/${encodeURIComponent(id)}/analyze-ats`,
        payload
      );
      return data;
    },
    async update(id: string, payload: Partial<CPResumeVersion>) {
      const { data } = await cpClient.patch<CPResumeVersion>(`/resumes/${encodeURIComponent(id)}`, payload);
      return data;
    },
    async remove(id: string) {
      await cpClient.delete(`/resumes/${encodeURIComponent(id)}`);
    },
  },
  applications: {
    async list() {
      const { data } = await cpClient.get<CPApplication[]>('/applications');
      return data;
    },
    async create(payload: Partial<CPApplication>) {
      const { data } = await cpClient.post<CPApplication>('/applications', payload);
      return data;
    },
    async update(id: string, payload: Partial<CPApplication> & { statusNote?: string }) {
      const { data } = await cpClient.patch<CPApplication>(`/applications/${encodeURIComponent(id)}`, payload);
      return data;
    },
    async remove(id: string) {
      await cpClient.delete(`/applications/${encodeURIComponent(id)}`);
    },
  },
  agents: {
    async list() {
      const { data } = await cpClient.get<{ agents: CPAgentConfig[]; logs: CPAgentRunLog[] }>('/agents');
      return data;
    },
    async toggle(id: string, enabled: boolean) {
      const { data } = await cpClient.patch<{ id: string; enabled: boolean }>(
        `/agents/${encodeURIComponent(id)}/toggle`,
        { enabled }
      );
      return data;
    },
  },
  automation: {
    async get() {
      const { data } = await cpClient.get<{
        config: CPAutomationConfig;
        approvals: CPApprovalRequest[];
        auditLogs: CPAuditLog[];
      }>('/automation');
      return data;
    },
    async update(payload: Partial<CPAutomationConfig>) {
      const { data } = await cpClient.put<CPAutomationConfig>('/automation', payload);
      return data;
    },
    async decide(id: string, decision: 'APPROVE' | 'REJECT') {
      const { data } = await cpClient.post<CPApprovalRequest>(
        `/automation/approvals/${encodeURIComponent(id)}/decide`,
        { decision }
      );
      return data;
    },
  },
  notifications: {
    async list() {
      const { data } = await cpClient.get<CPNotification[]>('/notifications');
      return data;
    },
    async markRead(id: string, read = true) {
      const { data } = await cpClient.patch<CPNotification>(`/notifications/${encodeURIComponent(id)}/read`, { read });
      return data;
    },
    async readAll() {
      await cpClient.post('/notifications/read-all');
    },
    async remove(id: string) {
      await cpClient.delete(`/notifications/${encodeURIComponent(id)}`);
    },
  },
  companies: {
    async list() {
      const { data } = await cpClient.get<CPCompany[]>('/companies');
      return data;
    },
    async create(payload: Partial<CPCompany>) {
      const { data } = await cpClient.post<CPCompany>('/companies', payload);
      return data;
    },
    async remove(id: string) {
      await cpClient.delete(`/companies/${encodeURIComponent(id)}`);
    },
  },
  interviews: {
    async list() {
      const { data } = await cpClient.get<CPInterview[]>('/interviews');
      return data;
    },
    async create(payload: Partial<CPInterview>) {
      const { data } = await cpClient.post<CPInterview>('/interviews', payload);
      return data;
    },
    async update(id: string, payload: Partial<CPInterview>) {
      const { data } = await cpClient.patch<CPInterview>(`/interviews/${encodeURIComponent(id)}`, payload);
      return data;
    },
    async remove(id: string) {
      await cpClient.delete(`/interviews/${encodeURIComponent(id)}`);
    },
  },
  growth: {
    async get() {
      const { data } = await cpClient.get<CPSkillGapAnalysis>('/growth');
      return data;
    },
    async createGoal(payload: Partial<CPCareerGoal>) {
      const { data } = await cpClient.post<CPCareerGoal>('/growth/goals', payload);
      return data;
    },
    async updateGoal(id: string, payload: Partial<CPCareerGoal>) {
      const { data } = await cpClient.patch<CPCareerGoal>(`/growth/goals/${encodeURIComponent(id)}`, payload);
      return data;
    },
    async removeGoal(id: string) {
      await cpClient.delete(`/growth/goals/${encodeURIComponent(id)}`);
    },
  },
  async getAnalytics() {
    const { data } = await cpClient.get<CPAnalyticsData>('/analytics');
    return data;
  },
  integrations: {
    async list() {
      const { data } = await cpClient.get<CPIntegration[]>('/integrations');
      return data;
    },
    async configure(provider: string, payload: { action: 'connect' | 'disconnect'; configSlug?: string }) {
      const { data } = await cpClient.patch<CPIntegration>(
        `/integrations/${encodeURIComponent(provider)}`,
        payload
      );
      return data;
    },
  },
  settings: {
    async updateProfile(payload: {
      fullName?: string;
      profile?: Partial<CPUserPublic['profile']>;
      preferences?: Partial<CPUserPublic['preferences']>;
    }) {
      const { data } = await cpClient.put<CPUserPublic>('/settings/profile', payload);
      return data;
    },
    async exportData() {
      const { data } = await cpClient.get('/settings/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'careerpilot-ai-export.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    },
    async deleteAccount() {
      await cpClient.delete('/settings/account');
      cpTokenStore.clear();
    },
  },
  coverLetters: {
    async list() {
      const { data } = await cpClient.get<CPCoverLetter[]>('/cover-letters');
      return data;
    },
    async draft(payload: {
      jobId?: string;
      resumeVersionId?: string;
      company?: string;
      roleTitle?: string;
      tone?: 'PROFESSIONAL' | 'CONCISE' | 'ENTHUSIASTIC';
    }) {
      const { data } = await cpClient.post<CPCoverLetter>('/cover-letters/draft', payload);
      return data;
    },
    async update(id: string, payload: Partial<Pick<CPCoverLetter, 'title' | 'content' | 'reviewStatus'>>) {
      const { data } = await cpClient.patch<CPCoverLetter>(`/cover-letters/${encodeURIComponent(id)}`, payload);
      return data;
    },
    async remove(id: string) {
      await cpClient.delete(`/cover-letters/${encodeURIComponent(id)}`);
    },
  },
  assistant: {
    async history() {
      const { data } = await cpClient.get<CPAssistantMessage[]>('/assistant/history');
      return data;
    },
    async ask(message: string) {
      const { data } = await cpClient.post<{
        userMessage: CPAssistantMessage;
        assistantMessage: CPAssistantMessage;
      }>('/assistant/ask', { message });
      return data;
    },
    async clear() {
      await cpClient.delete('/assistant/history');
    },
  },
};
