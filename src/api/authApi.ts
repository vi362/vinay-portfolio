import { apiClient, tokenStore } from './axiosInstance';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: 'ADMIN';
}

export const authApi = {
  async getSetupStatus(): Promise<{ initialized: boolean; suggestedEmail: string }> {
    const { data } = await apiClient.get<{ initialized: boolean; suggestedEmail: string }>('/auth/setup-status');
    return data;
  },
  async setup(payload: { email: string; password: string; displayName?: string }): Promise<AuthUser> {
    const { data } = await apiClient.post<{
      accessToken: string;
      refreshToken: string;
      user: AuthUser;
    }>('/auth/setup', payload);
    tokenStore.setTokens(data.accessToken, data.refreshToken);
    return data.user;
  },
  async login(payload: { email: string; password: string }): Promise<AuthUser> {
    const { data } = await apiClient.post<{
      accessToken: string;
      refreshToken: string;
      user: AuthUser;
    }>('/auth/login', payload);
    tokenStore.setTokens(data.accessToken, data.refreshToken);
    return data.user;
  },
  async logout(): Promise<void> {
    const refreshToken = tokenStore.getRefresh();
    try {
      await apiClient.post('/auth/logout', { refreshToken });
    } catch {
      // Clear local session regardless
    } finally {
      tokenStore.clear();
    }
  },
  async me(): Promise<AuthUser> {
    const { data } = await apiClient.get<AuthUser>('/auth/me');
    return data;
  },
  async changePassword(payload: { currentPassword: string; newPassword: string }): Promise<{ message: string }> {
    const { data } = await apiClient.post<{ message: string }>('/auth/change-password', payload);
    return data;
  },
};
