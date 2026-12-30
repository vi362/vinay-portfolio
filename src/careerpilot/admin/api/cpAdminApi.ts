import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type {
  CPAdminAgentConfig,
  CPAdminAuditLog,
  CPAdminDashboardData,
  CPAdminIntegrationConfig,
  CPAdminJobSourceConfig,
  CPAdminNotificationConfig,
  CPAdminPermissionDef,
  CPAdminRoleDef,
  CPAdminUserSummary,
  CPAiBudgetPolicy,
  CPAiModelConfig,
  CPAiProviderConfig,
  CPFeatureFlag,
  CPGlobalAutomationPolicy,
  CPJobSourceSyncLog,
  CPMaintenanceConfig,
  CPMatchingWeightsConfig,
  CPNotificationTemplate,
  CPPromptRecord,
  CPRagConfig,
  CPSecurityEvent,
  CPSecurityPolicyConfig,
  CPSystemSetting,
  CPSystemSettingVersion,
} from '../../../types/careerpilotAdmin';
import { CAREERPILOT_API_BASE_URL, cpTokenStore } from '../../api/careerPilotApi';

export interface CPAdminIdentity {
  id: string;
  email: string;
  fullName: string;
  role: string;
  permissions: string[];
}

export interface CPAdminSessionRow {
  tokenId: string;
  userId: string;
  email: string;
  role: string;
  createdAt: string;
  expiresAt: string;
}

export interface CPAdminAnalyticsOverview {
  totals: {
    users: number;
    jobs: number;
    resumes: number;
    coverLetters: number;
    applications: number;
    interviews: number;
    agentRuns: number;
    auditLogs: number;
  };
  agentPerformance: Array<{
    agent: string;
    totalRuns: number;
    completed: number;
    failed: number;
    avgDurationMs: number;
  }>;
  sourceCounts: Array<{
    source: string;
    jobs: number;
    status: string;
  }>;
}

export interface CPAdminSystemHealth {
  status: 'UP' | 'MAINTENANCE';
  uptimeSec: number;
  memoryMb: number;
  nodeVersion: string;
  timestamp: string;
}

export interface CPAdminAgentRunRow {
  id: string;
  userId?: string;
  agentId?: string;
  agentName: string;
  status: string;
  summary: string;
  durationMs: number;
  tokensUsed?: number;
  createdAt: string;
}

export const cpAdminClient = axios.create({
  baseURL: '/api/v1/admin',
  timeout: 20000,
  headers: { Accept: 'application/json' },
});

cpAdminClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = cpTokenStore.getAccess();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let adminRefreshPromise: Promise<string | null> | null = null;

cpAdminClient.interceptors.response.use(
  (resp) => resp,
  async (error: AxiosError<{ error?: string }>) => {
    const original = error.config as InternalAxiosRequestConfig & { _cpAdminRetry?: boolean };
    const status = error.response?.status;
    const isBootstrap = original?.url?.includes('/bootstrap') || original?.url?.includes('/setup-status');
    const refreshToken = cpTokenStore.getRefresh();
    if (status === 401 && original && !original._cpAdminRetry && !isBootstrap && refreshToken) {
      original._cpAdminRetry = true;
      if (!adminRefreshPromise) {
        adminRefreshPromise = axios
          .post<{ accessToken: string; refreshToken: string }>(
            `${CAREERPILOT_API_BASE_URL}/auth/refresh`,
            { refreshToken }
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
            adminRefreshPromise = null;
          });
      }
      const next = await adminRefreshPromise;
      if (next) {
        original.headers.Authorization = `Bearer ${next}`;
        return cpAdminClient(original);
      }
    }
    return Promise.reject(error);
  }
);

export function cpAdminExtractError(err: unknown, fallback = 'Request failed. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    const d = err.response?.data as { error?: string; message?: string } | undefined;
    if (d?.error) return d.error;
    if (d?.message) return d.message;
    return err.message || fallback;
  }
  return err instanceof Error ? err.message : fallback;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const cpAdminApi = {
  async setupStatus() {
    const { data } = await cpAdminClient.get<{ initialized: boolean }>('/setup-status');
    return data;
  },
  async bootstrap(payload: { fullName: string; email: string; password: string }) {
    const { data } = await cpAdminClient.post<{
      accessToken: string;
      refreshToken: string;
      admin: CPAdminIdentity;
    }>('/bootstrap', payload);
    cpTokenStore.setTokens(data.accessToken, data.refreshToken);
    return data.admin;
  },
  async login(payload: { email: string; password: string }) {
    const { data } = await axios.post<{ accessToken: string; refreshToken: string }>(
      `${CAREERPILOT_API_BASE_URL}/auth/login`,
      payload
    );
    cpTokenStore.setTokens(data.accessToken, data.refreshToken);
    return cpAdminApi.me();
  },
  async logout() {
    const refresh = cpTokenStore.getRefresh();
    try {
      if (refresh) {
        await axios.post(`${CAREERPILOT_API_BASE_URL}/auth/logout`, { refreshToken: refresh });
      }
    } finally {
      cpTokenStore.clear();
    }
  },
  async me() {
    const { data } = await cpAdminClient.get<CPAdminIdentity>('/me');
    return data;
  },
  async dashboard() {
    const { data } = await cpAdminClient.get<CPAdminDashboardData>('/dashboard');
    return data;
  },
  async activity() {
    const { data } = await cpAdminClient.get<{ audits: CPAdminAuditLog[]; securityEvents: CPSecurityEvent[] }>(
      '/dashboard/activity'
    );
    return data;
  },
  users: {
    async list(params?: { q?: string; role?: string; status?: string }) {
      const { data } = await cpAdminClient.get<CPAdminUserSummary[]>('/users', { params });
      return data;
    },
    async update(id: string, payload: { fullName?: string; role?: string; emailVerified?: boolean }) {
      const { data } = await cpAdminClient.patch<CPAdminUserSummary>(`/users/${encodeURIComponent(id)}`, payload);
      return data;
    },
    async suspend(id: string, payload: { block?: boolean; reason?: string }) {
      const { data } = await cpAdminClient.post<CPAdminUserSummary>(`/users/${encodeURIComponent(id)}/suspend`, payload);
      return data;
    },
    async reactivate(id: string) {
      const { data } = await cpAdminClient.post<CPAdminUserSummary>(`/users/${encodeURIComponent(id)}/reactivate`);
      return data;
    },
    async revokeSessions(id: string) {
      const { data } = await cpAdminClient.post<{ success: boolean; revokedSessions: number }>(
        `/users/${encodeURIComponent(id)}/revoke-sessions`
      );
      return data;
    },
  },
  roles: {
    async list() {
      const { data } = await cpAdminClient.get<CPAdminRoleDef[]>('/roles');
      return data;
    },
    async permissions() {
      const { data } = await cpAdminClient.get<CPAdminPermissionDef[]>('/permissions');
      return data;
    },
    async create(payload: { name: string; label: string; description: string; permissions: string[] }) {
      const { data } = await cpAdminClient.post<CPAdminRoleDef>('/roles', payload);
      return data;
    },
    async setPermissions(id: string, permissions: string[]) {
      const { data } = await cpAdminClient.post<CPAdminRoleDef>(`/roles/${encodeURIComponent(id)}/permissions`, {
        permissions,
      });
      return data;
    },
    async remove(id: string) {
      await cpAdminClient.delete(`/roles/${encodeURIComponent(id)}`);
    },
  },
  settings: {
    async list() {
      const { data } = await cpAdminClient.get<CPSystemSetting[]>('/settings');
      return data;
    },
    async history(key: string) {
      const { data } = await cpAdminClient.get<CPSystemSettingVersion[]>(
        `/settings/${encodeURIComponent(key)}/history`
      );
      return data;
    },
    async update(key: string, payload: { value: unknown; enabled?: boolean; reason?: string }) {
      const { data } = await cpAdminClient.put<CPSystemSetting>(`/settings/${encodeURIComponent(key)}`, payload);
      return data;
    },
    async rollback(key: string, versionNumber: number) {
      const { data } = await cpAdminClient.post<CPSystemSetting>(
        `/settings/${encodeURIComponent(key)}/rollback`,
        { versionNumber }
      );
      return data;
    },
  },
  features: {
    async list() {
      const { data } = await cpAdminClient.get<CPFeatureFlag[]>('/features');
      return data;
    },
    async create(payload: {
      featureKey: string;
      featureName: string;
      description: string;
      enabled: boolean;
      environment: 'production' | 'staging' | 'development';
      conditions: string;
    }) {
      const { data } = await cpAdminClient.post<CPFeatureFlag>('/features', payload);
      return data;
    },
    async update(id: string, payload: Partial<Pick<CPFeatureFlag, 'enabled' | 'description' | 'conditions'>>) {
      const { data } = await cpAdminClient.put<CPFeatureFlag>(`/features/${encodeURIComponent(id)}`, payload);
      return data;
    },
  },
  ai: {
    async listProviders() {
      const { data } = await cpAdminClient.get<CPAiProviderConfig[]>('/ai/providers');
      return data;
    },
    async updateProvider(
      id: string,
      payload: {
        apiEndpoint?: string;
        apiKey?: string;
        clearApiKey?: boolean;
        enabled?: boolean;
        isDefault?: boolean;
        isFallback?: boolean;
      }
    ) {
      const { data } = await cpAdminClient.put<CPAiProviderConfig>(
        `/ai/providers/${encodeURIComponent(id)}`,
        payload
      );
      return data;
    },
    async testProvider(id: string) {
      const { data } = await cpAdminClient.post<{ provider: CPAiProviderConfig; message: string }>(
        `/ai/providers/${encodeURIComponent(id)}/test`
      );
      return data;
    },
    async listModels() {
      const { data } = await cpAdminClient.get<CPAiModelConfig[]>('/ai/models');
      return data;
    },
    async createModel(payload: Partial<CPAiModelConfig> & { providerKey: string; modelName: string }) {
      const { data } = await cpAdminClient.post<CPAiModelConfig>('/ai/models', payload);
      return data;
    },
    async updateModel(id: string, payload: Partial<CPAiModelConfig>) {
      const { data } = await cpAdminClient.put<CPAiModelConfig>(`/ai/models/${encodeURIComponent(id)}`, payload);
      return data;
    },
    async getBudgets() {
      const { data } = await cpAdminClient.get<CPAiBudgetPolicy>('/ai/budgets');
      return data;
    },
    async updateBudgets(payload: Partial<CPAiBudgetPolicy>) {
      const { data } = await cpAdminClient.put<CPAiBudgetPolicy>('/ai/budgets', payload);
      return data;
    },
  },
  agents: {
    async list() {
      const { data } = await cpAdminClient.get<CPAdminAgentConfig[]>('/agents');
      return data;
    },
    async update(id: string, payload: Partial<CPAdminAgentConfig>) {
      const { data } = await cpAdminClient.put<CPAdminAgentConfig>(`/agents/${encodeURIComponent(id)}`, payload);
      return data;
    },
    async action(id: string, action: 'start' | 'pause' | 'resume' | 'stop' | 'restart') {
      const { data } = await cpAdminClient.post<CPAdminAgentConfig>(
        `/agents/${encodeURIComponent(id)}/${action}`
      );
      return data;
    },
    async runs() {
      const { data } = await cpAdminClient.get<CPAdminAgentRunRow[]>('/agents/runs');
      return data;
    },
  },
  jobSources: {
    async list() {
      const { data } = await cpAdminClient.get<{ sources: CPAdminJobSourceConfig[]; logs: CPJobSourceSyncLog[] }>(
        '/job-sources'
      );
      return data;
    },
    async update(id: string, payload: Partial<CPAdminJobSourceConfig>) {
      const { data } = await cpAdminClient.put<CPAdminJobSourceConfig>(
        `/job-sources/${encodeURIComponent(id)}`,
        payload
      );
      return data;
    },
    async test(id: string, slug?: string) {
      const { data } = await cpAdminClient.post<{ ok: boolean; source: CPAdminJobSourceConfig; message: string }>(
        `/job-sources/${encodeURIComponent(id)}/test`,
        slug ? { slug } : {}
      );
      return data;
    },
  },
  matching: {
    async get() {
      const { data } = await cpAdminClient.get<CPMatchingWeightsConfig>('/matching/config');
      return data;
    },
    async update(payload: Omit<CPMatchingWeightsConfig, 'updatedAt'>) {
      const { data } = await cpAdminClient.put<CPMatchingWeightsConfig>('/matching/config', payload);
      return data;
    },
  },
  prompts: {
    async list() {
      const { data } = await cpAdminClient.get<CPPromptRecord[]>('/prompts');
      return data;
    },
    async createVersion(id: string, payload: { systemPrompt: string; variables?: string[]; changeNote?: string }) {
      const { data } = await cpAdminClient.post<CPPromptRecord>(
        `/prompts/${encodeURIComponent(id)}/versions`,
        payload
      );
      return data;
    },
    async activate(id: string, versionNumber: number) {
      const { data } = await cpAdminClient.post<CPPromptRecord>(`/prompts/${encodeURIComponent(id)}/activate`, {
        versionNumber,
      });
      return data;
    },
  },
  automation: {
    async get() {
      const { data } = await cpAdminClient.get<CPGlobalAutomationPolicy>('/automation/policies');
      return data;
    },
    async update(payload: Partial<CPGlobalAutomationPolicy>) {
      const { data } = await cpAdminClient.put<CPGlobalAutomationPolicy>('/automation/policies', payload);
      return data;
    },
    async pauseAll() {
      const { data } = await cpAdminClient.post<CPGlobalAutomationPolicy>('/automation/pause-all');
      return data;
    },
    async resumeAll() {
      const { data } = await cpAdminClient.post<CPGlobalAutomationPolicy>('/automation/resume-all');
      return data;
    },
  },
  notifications: {
    async get() {
      const { data } = await cpAdminClient.get<{
        config: CPAdminNotificationConfig;
        templates: CPNotificationTemplate[];
      }>('/notifications/config');
      return data;
    },
    async updateConfig(payload: Partial<CPAdminNotificationConfig>) {
      const { data } = await cpAdminClient.put<CPAdminNotificationConfig>('/notifications/config', payload);
      return data;
    },
    async updateTemplate(id: string, payload: Partial<Pick<CPNotificationTemplate, 'subject' | 'body' | 'enabled'>>) {
      const { data } = await cpAdminClient.put<CPNotificationTemplate>(
        `/notifications/templates/${encodeURIComponent(id)}`,
        payload
      );
      return data;
    },
  },
  integrations: {
    async list() {
      const { data } = await cpAdminClient.get<CPAdminIntegrationConfig[]>('/integrations');
      return data;
    },
    async update(id: string, payload: { enabled?: boolean; endpointUrl?: string; credential?: string }) {
      const { data } = await cpAdminClient.put<CPAdminIntegrationConfig>(
        `/integrations/${encodeURIComponent(id)}`,
        payload
      );
      return data;
    },
  },
  rag: {
    async get() {
      const { data } = await cpAdminClient.get<CPRagConfig>('/rag/config');
      return data;
    },
    async update(payload: Partial<CPRagConfig>) {
      const { data } = await cpAdminClient.put<CPRagConfig>('/rag/config', payload);
      return data;
    },
  },
  system: {
    async getMaintenance() {
      const { data } = await cpAdminClient.get<CPMaintenanceConfig>('/system/maintenance');
      return data;
    },
    async updateMaintenance(payload: Partial<CPMaintenanceConfig>) {
      const { data } = await cpAdminClient.put<CPMaintenanceConfig>('/system/maintenance', payload);
      return data;
    },
    async getSecurity() {
      const { data } = await cpAdminClient.get<CPSecurityPolicyConfig>('/system/security');
      return data;
    },
    async updateSecurity(payload: Partial<CPSecurityPolicyConfig>) {
      const { data } = await cpAdminClient.put<CPSecurityPolicyConfig>('/system/security', payload);
      return data;
    },
    async health() {
      const { data } = await cpAdminClient.get<CPAdminSystemHealth>('/system/health');
      return data;
    },
    async sessions() {
      const { data } = await cpAdminClient.get<CPAdminSessionRow[]>('/sessions');
      return data;
    },
  },
  audits: {
    async list(params?: { module?: string; q?: string }) {
      const { data } = await cpAdminClient.get<CPAdminAuditLog[]>('/audit-logs', { params });
      return data;
    },
    async downloadCsv() {
      const { data } = await cpAdminClient.get<Blob>('/audit-logs/export', { responseType: 'blob' });
      triggerBlobDownload(data, 'careerpilot-admin-audit-logs.csv');
    },
  },
  analytics: {
    async overview() {
      const { data } = await cpAdminClient.get<CPAdminAnalyticsOverview>('/analytics/overview');
      return data;
    },
  },
};
