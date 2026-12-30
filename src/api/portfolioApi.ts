import { apiClient } from './axiosInstance';
import type {
  AchievementItem,
  AnimationSettings,
  BlogPost,
  BlogStatus,
  CareerPilotHealthStatus,
  CareerPilotPublicStatus,
  CareerPilotSettings,
  CertificationItem,
  ContactMessage,
  DashboardStats,
  DeveloperUpdate,
  EducationItem,
  ExperienceItem,
  FileMetadata,
  GlobalAnimationSettings,
  GithubActivityResponse,
  LearningAnalytics,
  LearningEntry,
  LeetCodeAdminResponse,
  LeetCodeProfile,
  LeetCodeSyncLog,
  PaginatedResponse,
  PersonalInfo,
  PortfolioPayload,
  ProjectItem,
  PublicLeetCodeProfile,
  ResumeRecord,
  RoadmapItem,
  SkillItem,
  SoftSkillItem,
  SocialLinkItem,
  WebsiteSettings,
} from '../types/portfolio';

export const publicApi = {
  async getPortfolio(): Promise<PortfolioPayload> {
    const { data } = await apiClient.get<PortfolioPayload>('/public/portfolio');
    return data;
  },
  async getGithubActivity(): Promise<GithubActivityResponse> {
    const { data } = await apiClient.get<GithubActivityResponse>('/public/github');
    return data;
  },
  async getLeetCode(): Promise<{ enabled: boolean; profile: PublicLeetCodeProfile | null }> {
    const { data } = await apiClient.get<{ enabled: boolean; profile: PublicLeetCodeProfile | null }>(
      '/public/leetcode'
    );
    return data;
  },
  async getAnimationSettings(): Promise<AnimationSettings> {
    const { data } = await apiClient.get<AnimationSettings>('/public/animation-settings');
    return data;
  },
  async submitContact(payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<{ success: boolean; message: string }> {
    const { data } = await apiClient.post<{ success: boolean; message: string }>('/public/contact', payload);
    return data;
  },
  async getBlogs(params?: {
    q?: string;
    category?: string;
    tag?: string;
    featured?: boolean;
    page?: number;
    pageSize?: number;
  }): Promise<PaginatedResponse<BlogPost>> {
    const { data } = await apiClient.get<PaginatedResponse<BlogPost>>('/public/blogs', { params });
    return data;
  },
  async getBlogBySlug(slug: string): Promise<BlogPost> {
    const { data } = await apiClient.get<BlogPost>(`/public/blogs/${encodeURIComponent(slug)}`);
    return data;
  },
  async getLearningEntries(params?: {
    q?: string;
    technology?: string;
    status?: string;
    month?: string;
    year?: string;
    sort?: string;
    page?: number;
    pageSize?: number;
  }): Promise<PaginatedResponse<LearningEntry>> {
    const { data } = await apiClient.get<PaginatedResponse<LearningEntry>>('/public/learning', { params });
    return data;
  },
  async getLearningEntryById(id: string): Promise<LearningEntry> {
    const { data } = await apiClient.get<LearningEntry>(`/public/learning/${encodeURIComponent(id)}`);
    return data;
  },
  async getLearningAnalytics(): Promise<LearningAnalytics> {
    const { data } = await apiClient.get<LearningAnalytics>('/public/learning/analytics');
    return data;
  },
  async getRoadmap(params?: { category?: string; status?: string }): Promise<{
    items: RoadmapItem[];
    total: number;
    categories: string[];
  }> {
    const { data } = await apiClient.get<{
      items: RoadmapItem[];
      total: number;
      categories: string[];
    }>('/public/roadmap', { params });
    return data;
  },
  async getDeveloperUpdates(params?: {
    q?: string;
    category?: string;
    page?: number;
    pageSize?: number;
  }): Promise<PaginatedResponse<DeveloperUpdate>> {
    const { data } = await apiClient.get<PaginatedResponse<DeveloperUpdate>>('/public/updates', { params });
    return data;
  },
  async getCareerPilotStatus(): Promise<CareerPilotPublicStatus> {
    const { data } = await apiClient.get<CareerPilotPublicStatus>('/public/careerpilot/status');
    return data;
  },
};

function makeCrudClient<T extends { id: string }>(path: string) {
  return {
    async list(): Promise<T[]> {
      const { data } = await apiClient.get<T[]>(path);
      return data;
    },
    async create(payload: Partial<T>): Promise<T> {
      const { data } = await apiClient.post<T>(path, payload);
      return data;
    },
    async update(id: string, payload: Partial<T>): Promise<T> {
      const { data } = await apiClient.put<T>(`${path}/${id}`, payload);
      return data;
    },
    async setPublished(id: string, published: boolean): Promise<T> {
      const { data } = await apiClient.patch<T>(`${path}/${id}/publish`, { published });
      return data;
    },
    async remove(id: string): Promise<void> {
      await apiClient.delete(`${path}/${id}`);
    },
  };
}

export const adminApi = {
  async getDashboard(): Promise<DashboardStats> {
    const { data } = await apiClient.get<DashboardStats>('/admin/dashboard');
    return data;
  },
  async getProfile(): Promise<PersonalInfo> {
    const { data } = await apiClient.get<PersonalInfo>('/admin/profile');
    return data;
  },
  async updateProfile(payload: Partial<PersonalInfo>): Promise<PersonalInfo> {
    const { data } = await apiClient.put<PersonalInfo>('/admin/profile', payload);
    return data;
  },
  async deleteProfileImage(kind: 'profile' | 'cover'): Promise<PersonalInfo> {
    const { data } = await apiClient.delete<PersonalInfo>(`/admin/profile/image?kind=${kind}`);
    return data;
  },
  async uploadFile(file: File, category: FileMetadata['category'], onProgress?: (pct: number) => void): Promise<FileMetadata> {
    const form = new FormData();
    form.append('file', file);
    form.append('category', category);
    const { data } = await apiClient.post<FileMetadata>('/admin/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt) => {
        if (evt.total && onProgress) {
          onProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      },
    });
    return data;
  },
  async listResumes(): Promise<ResumeRecord[]> {
    const { data } = await apiClient.get<ResumeRecord[]>('/admin/resumes');
    return data;
  },
  async createResume(payload: Partial<ResumeRecord>): Promise<ResumeRecord> {
    const { data } = await apiClient.post<ResumeRecord>('/admin/resumes', payload);
    return data;
  },
  async activateResume(id: string): Promise<ResumeRecord> {
    const { data } = await apiClient.put<ResumeRecord>(`/admin/resumes/${id}/activate`);
    return data;
  },
  async deleteResume(id: string): Promise<void> {
    await apiClient.delete(`/admin/resumes/${id}`);
  },
  experiences: makeCrudClient<ExperienceItem>('/admin/experiences'),
  education: makeCrudClient<EducationItem>('/admin/education'),
  projects: makeCrudClient<ProjectItem>('/admin/projects'),
  skills: makeCrudClient<SkillItem>('/admin/skills'),
  softSkills: makeCrudClient<SoftSkillItem>('/admin/soft-skills'),
  certifications: makeCrudClient<CertificationItem>('/admin/certifications'),
  achievements: makeCrudClient<AchievementItem>('/admin/achievements'),
  socialLinks: makeCrudClient<SocialLinkItem>('/admin/social-links'),
  async getSettings(): Promise<WebsiteSettings> {
    const { data } = await apiClient.get<WebsiteSettings>('/admin/settings');
    return data;
  },
  async updateSettings(payload: Partial<WebsiteSettings>): Promise<WebsiteSettings> {
    const { data } = await apiClient.put<WebsiteSettings>('/admin/settings', payload);
    return data;
  },
  async listMessages(): Promise<ContactMessage[]> {
    const { data } = await apiClient.get<ContactMessage[]>('/admin/messages');
    return data;
  },
  async markMessageRead(id: string, read: boolean): Promise<ContactMessage> {
    const { data } = await apiClient.patch<ContactMessage>(`/admin/messages/${id}/read`, { read });
    return data;
  },
  async deleteMessage(id: string): Promise<void> {
    await apiClient.delete(`/admin/messages/${id}`);
  },
  leetcode: {
    async get(): Promise<LeetCodeAdminResponse> {
      const { data } = await apiClient.get<LeetCodeAdminResponse>('/admin/leetcode');
      return data;
    },
    async update(payload: Partial<LeetCodeProfile>): Promise<LeetCodeAdminResponse> {
      const { data } = await apiClient.put<LeetCodeAdminResponse>('/admin/leetcode', payload);
      return data;
    },
    async sync(): Promise<{ profile: LeetCodeProfile; log: LeetCodeSyncLog; syncHistory: LeetCodeSyncLog[] }> {
      const { data } = await apiClient.post<{
        profile: LeetCodeProfile;
        log: LeetCodeSyncLog;
        syncHistory: LeetCodeSyncLog[];
      }>('/admin/leetcode/sync');
      return data;
    },
    async setVisibility(enabled: boolean): Promise<LeetCodeAdminResponse> {
      const { data } = await apiClient.patch<LeetCodeAdminResponse>('/admin/leetcode/visibility', { enabled });
      return data;
    },
    async clearHistory(): Promise<void> {
      await apiClient.delete('/admin/leetcode/history');
    },
  },
  animationSettings: {
    async get(): Promise<AnimationSettings> {
      const { data } = await apiClient.get<AnimationSettings>('/admin/animation-settings');
      return data;
    },
    async update(payload: Partial<AnimationSettings>): Promise<AnimationSettings> {
      const { data } = await apiClient.put<AnimationSettings>('/admin/animation-settings', payload);
      return data;
    },
    async updateGlobal(payload: Partial<GlobalAnimationSettings>): Promise<AnimationSettings> {
      const { data } = await apiClient.patch<AnimationSettings>(
        '/admin/animation-settings/global',
        payload
      );
      return data;
    },
    async reset(): Promise<AnimationSettings> {
      const { data } = await apiClient.post<AnimationSettings>('/admin/animation-settings/reset');
      return data;
    },
  },
  blogs: {
    async list(): Promise<BlogPost[]> {
      const { data } = await apiClient.get<BlogPost[]>('/admin/blogs');
      return data;
    },
    async create(payload: Partial<BlogPost>): Promise<BlogPost> {
      const { data } = await apiClient.post<BlogPost>('/admin/blogs', payload);
      return data;
    },
    async update(id: string, payload: Partial<BlogPost>): Promise<BlogPost> {
      const { data } = await apiClient.put<BlogPost>(`/admin/blogs/${id}`, payload);
      return data;
    },
    async setStatus(id: string, status: BlogStatus): Promise<BlogPost> {
      const { data } = await apiClient.patch<BlogPost>(`/admin/blogs/${id}/status`, { status });
      return data;
    },
    async remove(id: string): Promise<void> {
      await apiClient.delete(`/admin/blogs/${id}`);
    },
  },
  learning: {
    async list(): Promise<{ items: LearningEntry[]; analytics: LearningAnalytics }> {
      const { data } = await apiClient.get<{ items: LearningEntry[]; analytics: LearningAnalytics }>(
        '/admin/learning'
      );
      return data;
    },
    async create(payload: Partial<LearningEntry>): Promise<LearningEntry> {
      const { data } = await apiClient.post<LearningEntry>('/admin/learning', payload);
      return data;
    },
    async update(id: string, payload: Partial<LearningEntry>): Promise<LearningEntry> {
      const { data } = await apiClient.put<LearningEntry>(`/admin/learning/${id}`, payload);
      return data;
    },
    async setPublished(id: string, published: boolean): Promise<LearningEntry> {
      const { data } = await apiClient.patch<LearningEntry>(`/admin/learning/${id}/publish`, { published });
      return data;
    },
    async remove(id: string): Promise<void> {
      await apiClient.delete(`/admin/learning/${id}`);
    },
  },
  roadmap: makeCrudClient<RoadmapItem>('/admin/roadmap'),
  updates: makeCrudClient<DeveloperUpdate>('/admin/updates'),
  media: {
    async list(): Promise<FileMetadata[]> {
      const { data } = await apiClient.get<FileMetadata[]>('/admin/media');
      return data;
    },
    async remove(id: string): Promise<void> {
      await apiClient.delete(`/admin/media/${id}`);
    },
  },
  careerPilot: {
    async getSettings(): Promise<CareerPilotSettings> {
      const { data } = await apiClient.get<CareerPilotSettings>('/admin/careerpilot/settings');
      return data;
    },
    async updateSettings(payload: Partial<CareerPilotSettings>): Promise<CareerPilotSettings> {
      const { data } = await apiClient.put<CareerPilotSettings>('/admin/careerpilot/settings', payload);
      return data;
    },
    async getHealth(): Promise<CareerPilotHealthStatus> {
      const { data } = await apiClient.get<CareerPilotHealthStatus>('/admin/careerpilot/health');
      return data;
    },
  },
  async downloadSqlSchema(version: 'v1' | 'v2' | 'v3' | 'v4' | 'v5' | 'v6' | 'v7' = 'v1'): Promise<void> {
    const filename =
      version === 'v7'
        ? 'V7__careerpilot_admin_center.sql'
        : version === 'v6'
        ? 'V6__careerpilot_postgres_schema.sql'
        : version === 'v5'
        ? 'V5__careerpilot_settings.sql'
        : version === 'v4'
        ? 'V4__blog_learning_activity.sql'
        : version === 'v3'
        ? 'V3__animation_settings.sql'
        : version === 'v2'
        ? 'V2__leetcode_profile.sql'
        : 'V1__init_vinay_portfolio.sql';
    const resp = await apiClient.get<Blob>(
      version === 'v1' ? '/admin/export-sql' : `/admin/export-sql?version=${version}`,
      { responseType: 'blob' }
    );
    const url = URL.createObjectURL(resp.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
