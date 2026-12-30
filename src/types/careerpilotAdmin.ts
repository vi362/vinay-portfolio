export type CPAdminRoleName =
  | 'USER'
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'SUPPORT_ADMIN'
  | 'AI_OPERATIONS_ADMIN'
  | 'READ_ONLY_ANALYST'
  | string;

export type CPAccountStatus = 'ACTIVE' | 'SUSPENDED' | 'BLOCKED';

export interface CPAdminPermissionDef {
  code: string;
  module: string;
  description: string;
}

export interface CPAdminRoleDef {
  id: string;
  name: string;
  label: string;
  description: string;
  isSystem: boolean;
  permissions: string[];
  updatedAt: string;
}

export interface CPAdminUserSummary {
  id: string;
  fullName: string;
  email: string;
  role: CPAdminRoleName;
  accountStatus: CPAccountStatus;
  emailVerified: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  activeSessions: number;
  usage: {
    jobsCount: number;
    resumesCount: number;
    applicationsCount: number;
    coverLettersCount: number;
    agentRunsCount: number;
  };
}

export interface CPSystemSetting {
  key: string;
  value: unknown;
  dataType: 'STRING' | 'NUMBER' | 'BOOLEAN' | 'JSON';
  category: string;
  description: string;
  defaultValue: unknown;
  currentVersion: number;
  enabled: boolean;
  modifiedBy: string | null;
  updatedAt: string;
}

export interface CPSystemSettingVersion {
  id: string;
  settingKey: string;
  versionNumber: number;
  value: unknown;
  changedBy: string;
  reason: string;
  createdAt: string;
}

export interface CPFeatureFlag {
  id: string;
  featureKey: string;
  featureName: string;
  description: string;
  enabled: boolean;
  environment: 'production' | 'staging' | 'development';
  conditions: string;
  updatedBy: string;
  updatedAt: string;
}

export interface CPAiProviderConfig {
  id: string;
  providerKey: 'openai' | 'anthropic' | 'gemini' | string;
  displayName: string;
  apiEndpoint: string;
  hasApiKey: boolean;
  keyPreview: string;
  enabled: boolean;
  isDefault: boolean;
  isFallback: boolean;
  status: 'NOT_CONFIGURED' | 'CONFIGURED' | 'CONNECTED' | 'ERROR' | 'DISABLED';
  lastTestedAt: string | null;
  lastError: string | null;
  updatedAt: string;
}

export interface CPAiModelConfig {
  id: string;
  providerKey: string;
  modelName: string;
  modelType: 'CHAT' | 'EMBEDDING';
  enabled: boolean;
  contextLimit: number;
  maxOutputTokens: number;
  defaultTemperature: number;
  timeoutMs: number;
  maxRetries: number;
  inputCostPer1k: number;
  outputCostPer1k: number;
  updatedAt: string;
}

export interface CPAiBudgetPolicy {
  dailyTokenLimit: number;
  monthlyTokenLimit: number;
  dailySpendLimit: number;
  monthlySpendLimit: number;
  perUserDailyTokens: number;
  warningThresholdPct: number;
  hardLimitEnabled: boolean;
  updatedAt: string;
}

export interface CPAdminAgentConfig {
  id: string;
  name: string;
  responsibility: string;
  enabled: boolean;
  status: 'IDLE' | 'RUNNING' | 'PAUSED' | 'STOPPED' | 'ERROR';
  providerKey: string;
  modelName: string;
  priority: number;
  maxRetries: number;
  timeoutMs: number;
  maxConcurrency: number;
  dailyRunLimit: number;
  scheduleCron: string;
  allowedTools: string[];
  updatedAt: string;
}

export interface CPAdminJobSourceConfig {
  id: string;
  displayName: string;
  category: 'DIRECT' | 'ATS_FEED' | 'JOB_BOARD';
  supportedInCurrentEnv: boolean;
  enabled: boolean;
  status:
    | 'NOT_CONFIGURED'
    | 'AVAILABLE'
    | 'CONNECTED'
    | 'DISCONNECTED'
    | 'DEGRADED'
    | 'ERROR'
    | 'DISABLED'
    | 'UNSUPPORTED';
  pollingIntervalMinutes: number;
  resultLimit: number;
  retryLimit: number;
  timeoutMs: number;
  dedupEnabled: boolean;
  testSlug: string;
  lastSyncAt: string | null;
  lastError: string | null;
  notes: string;
  updatedAt: string;
}

export interface CPJobSourceSyncLog {
  id: string;
  sourceId: string;
  status: 'SUCCESS' | 'FAILED' | 'UNSUPPORTED';
  itemsFetched: number;
  itemsAdded: number;
  durationMs: number;
  errorMessage: string | null;
  createdAt: string;
}

export interface CPMatchingWeightsConfig {
  technicalSkillsPct: number;
  experiencePct: number;
  roleRelevancePct: number;
  locationPct: number;
  employmentPrefPct: number;
  otherPrefPct: number;
  minMatchThreshold: number;
  updatedAt: string;
}

export type CPPromptStatus = 'DRAFT' | 'TESTING' | 'REVIEW' | 'APPROVED' | 'ACTIVE' | 'ARCHIVED';

export interface CPPromptVersion {
  versionNumber: number;
  status: CPPromptStatus;
  systemPrompt: string;
  variables: string[];
  changeNote: string;
  createdBy: string;
  createdAt: string;
}

export interface CPPromptRecord {
  id: string;
  category: string;
  name: string;
  activeVersion: number;
  versions: CPPromptVersion[];
  updatedAt: string;
}

export interface CPGlobalAutomationPolicy {
  globalPause: boolean;
  defaultMode: 'MANUAL' | 'ASSISTED' | 'AUTOMATIC';
  autoDiscoveryEnabled: boolean;
  autoAnalysisEnabled: boolean;
  autoMatchingEnabled: boolean;
  autoResumeTailorEnabled: boolean;
  autoCoverLetterEnabled: boolean;
  autoSubmissionEnabled: boolean;
  dailyJobLimit: number;
  dailyPrepLimit: number;
  dailySubmitLimit: number;
  minMatchScore: number;
  blockedCompanies: string[];
  updatedAt: string;
}

export interface CPAdminNotificationConfig {
  emailEnabled: boolean;
  inAppEnabled: boolean;
  jobAlertsEnabled: boolean;
  highMatchEnabled: boolean;
  interviewReminders: boolean;
  agentErrorAlerts: boolean;
  weeklyDigest: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  retentionDays: number;
  updatedAt: string;
}

export interface CPNotificationTemplate {
  id: string;
  name: string;
  channel: 'IN_APP' | 'EMAIL';
  subject: string;
  body: string;
  enabled: boolean;
  updatedAt: string;
}

export interface CPAdminIntegrationConfig {
  id: string;
  displayName: string;
  category: string;
  enabled: boolean;
  status: 'NOT_CONFIGURED' | 'CONNECTED' | 'DISCONNECTED' | 'ERROR' | 'UNSUPPORTED';
  endpointUrl: string;
  hasCredential: boolean;
  credentialPreview: string;
  lastCheckedAt: string | null;
  lastError: string | null;
  notes: string;
  updatedAt: string;
}

export interface CPMaintenanceConfig {
  enabled: boolean;
  message: string;
  scheduledStart: string;
  scheduledEnd: string;
  allowAdminBypass: boolean;
  updatedAt: string;
}

export interface CPSecurityPolicyConfig {
  registrationEnabled: boolean;
  emailVerificationRequired: boolean;
  minPasswordLength: number;
  accessTokenMinutes: number;
  refreshTokenDays: number;
  loginRateLimitMax: number;
  apiRateLimitPerMinute: number;
  corsAllowedOrigins: string;
  maxUploadSizeMb: number;
  auditLogRetentionDays: number;
  agentLogRetentionDays: number;
  backupEnabled: boolean;
  backupSchedule: string;
  updatedAt: string;
}

export interface CPRagConfig {
  embeddingProvider: string;
  embeddingModel: string;
  chunkSize: number;
  chunkOverlap: number;
  topK: number;
  similarityThreshold: number;
  totalDocuments: number;
  indexedDocuments: number;
  failedDocuments: number;
  lastIndexedAt: string | null;
  updatedAt: string;
}

export interface CPAdminAuditLog {
  id: string;
  adminId: string | null;
  adminEmail: string;
  adminRole: string;
  action: string;
  module: string;
  resourceId: string;
  previousConfig: unknown;
  newConfig: unknown;
  ipAddress: string;
  correlationId: string;
  result: 'SUCCESS' | 'DENIED' | 'ERROR';
  reason: string;
  createdAt: string;
}

export interface CPSecurityEvent {
  id: string;
  userId: string | null;
  eventType: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  ipAddress: string;
  detail: string;
  createdAt: string;
}

export interface CPAdminDashboardData {
  metrics: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    totalJobs: number;
    jobsToday: number;
    jobsMatched: number;
    applicationsPrepared: number;
    applicationsSubmitted: number;
    interviews: number;
    offers: number;
    activeAgents: number;
    failedAgentRuns: number;
    activeJobConnectors: number;
    totalTokensUsed: number;
    estimatedAiSpend: number;
    totalResumes: number;
    totalCoverLetters: number;
  };
  health: {
    database: { status: 'UP' | 'DOWN'; detail: string };
    redis: { status: 'UP' | 'NOT_CONFIGURED'; detail: string };
    queue: { status: 'UP' | 'NOT_CONFIGURED'; detail: string };
    maintenanceActive: boolean;
  };
  recentAudits: CPAdminAuditLog[];
  recentAgentRuns: Array<{
    id: string;
    agentName: string;
    status: string;
    summary: string;
    durationMs: number;
    createdAt: string;
  }>;
  jobSources: Array<{ id: string; displayName: string; status: string; enabled: boolean }>;
  applicationBreakdown: Array<{ status: string; count: number }>;
  alerts: Array<{ level: 'warning' | 'error' | 'info'; message: string }>;
}
