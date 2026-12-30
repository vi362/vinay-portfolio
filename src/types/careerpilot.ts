export type CPWorkMode = 'REMOTE' | 'HYBRID' | 'ONSITE' | 'ANY';
export type CPEmploymentType = 'FULL_TIME' | 'PART_TIME' | 'INTERNSHIP' | 'CONTRACT' | 'FREELANCE';
export type CPExperienceLevel = 'FRESHER' | 'JUNIOR' | 'MID' | 'SENIOR' | 'LEAD' | 'ANY';
export type CPScheduleFrequency =
  | '15m'
  | '30m'
  | '1h'
  | '3h'
  | '6h'
  | '12h'
  | '24h'
  | '7d'
  | 'custom';

export type CPApplicationStatus =
  | 'SAVED'
  | 'PREPARED'
  | 'APPLIED'
  | 'ASSESSMENT'
  | 'INTERVIEW'
  | 'OFFERED'
  | 'REJECTED';

export type CPAutomationMode = 'MANUAL' | 'ASSISTED' | 'AUTHORIZED_AUTO';

export type CPAgentStatus = 'IDLE' | 'RUNNING' | 'PAUSED' | 'ERROR' | 'COMPLETED';

export type CPAgentId =
  | 'orchestrator'
  | 'job_discovery'
  | 'job_analysis'
  | 'job_matching'
  | 'resume_agent'
  | 'application_agent'
  | 'verification_agent'
  | 'tracking_agent'
  | 'notification_agent'
  | 'interview_agent'
  | 'company_research'
  | 'career_growth'
  | 'quality_security';

export interface CPUserProfile {
  headline: string;
  bio: string;
  skills: string[];
  experienceYears: number;
  education: string;
  preferredRoles: string[];
  locations: string[];
  expectedSalaryMin: number | null;
  expectedSalaryMax: number | null;
  salaryCurrency: string;
  workMode: CPWorkMode;
  portfolioUrl: string;
  linkedinUrl: string;
  githubUrl: string;
}

export interface CPUserPreferences {
  emailAlerts: boolean;
  matchAlerts: boolean;
  interviewReminders: boolean;
  followUpReminders: boolean;
  minAlertScore: number;
  aiProviderLabel: string;
  aiReviewRequired: boolean;
  dataRetentionDays: number;
}

export interface CPUserPublic {
  id: string;
  email: string;
  fullName: string;
  profile: CPUserProfile;
  preferences: CPUserPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface CPJobMatchResult {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  roleMatch: boolean;
  locationMatch: boolean;
  workModeMatch: boolean;
  experienceMatch: boolean;
  salaryMatch: boolean | null;
  explanation: string[];
}

export interface CPJob {
  id: string;
  userId: string;
  externalSource: string;
  externalId: string;
  title: string;
  company: string;
  location: string;
  workMode: CPWorkMode;
  employmentType: CPEmploymentType;
  experienceLevel: CPExperienceLevel;
  experienceMinYears: number | null;
  experienceMaxYears: number | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  applicationUrl: string;
  postedAt: string;
  saved: boolean;
  match: CPJobMatchResult;
  createdAt: string;
  updatedAt: string;
}

export interface CPSearchProfile {
  id: string;
  userId: string;
  name: string;
  jobTitles: string[];
  relatedTitles: string[];
  skills: string[];
  experienceMinYears: number;
  experienceMaxYears: number;
  locations: string[];
  countries: string[];
  remotePreferences: CPWorkMode[];
  employmentTypes: CPEmploymentType[];
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  educationRequirement: string;
  excludedCompanies: string[];
  excludedLocations: string[];
  minMatchScore: number;
  frequency: CPScheduleFrequency;
  customIntervalMinutes: number;
  enabled: boolean;
  lastRunAt: string | null;
  nextRunAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CPResumeVersion {
  id: string;
  userId: string;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  isMaster: boolean;
  targetJobId: string | null;
  targetRole: string;
  rawText: string;
  extractedSkills: string[];
  extractedEducation: string[];
  extractedExperience: string[];
  coverLetter: string;
  atsScore: number | null;
  atsMatchedKeywords: string[];
  atsMissingKeywords: string[];
  versionNumber: number;
  reviewStatus: 'DRAFT' | 'REVIEWED' | 'APPROVED';
  createdAt: string;
  updatedAt: string;
}

export interface CPApplicationHistoryItem {
  status: CPApplicationStatus;
  note: string;
  at: string;
}

export interface CPApplication {
  id: string;
  userId: string;
  jobId: string | null;
  jobTitle: string;
  company: string;
  location: string;
  source: string;
  applicationUrl: string;
  status: CPApplicationStatus;
  resumeVersionId: string | null;
  coverLetter: string;
  matchScore: number | null;
  notes: string;
  followUpDate: string | null;
  appliedAt: string | null;
  history: CPApplicationHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CPApprovalRequest {
  id: string;
  userId: string;
  applicationId: string | null;
  jobId: string | null;
  jobTitle: string;
  company: string;
  actionType: 'PREPARE_APPLICATION' | 'SUBMIT_EXTERNAL' | 'SEND_FOLLOWUP';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  summary: string;
  checks: Array<{ label: string; passed: boolean; detail: string }>;
  createdAt: string;
  decidedAt: string | null;
}

export interface CPAutomationConfig {
  userId: string;
  mode: CPAutomationMode;
  dailyApplicationLimit: number;
  minMatchScoreRequired: number;
  pauseAll: boolean;
  requireManualApprovalForExternal: boolean;
  blockDuplicateApplications: boolean;
  updatedAt: string;
}

export interface CPAgentConfig {
  id: CPAgentId;
  name: string;
  responsibility: string;
  allowedTools: string[];
  permissionBoundary: string;
  enabled: boolean;
  status: CPAgentStatus;
  runsCount: number;
  lastRunAt: string | null;
  lastDurationMs: number | null;
  lastError: string | null;
}

export interface CPAgentRunLog {
  id: string;
  userId: string;
  agentId: CPAgentId;
  agentName: string;
  status: 'COMPLETED' | 'FAILED' | 'SKIPPED';
  summary: string;
  durationMs: number;
  tokensUsed: number | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface CPNotification {
  id: string;
  userId: string;
  category: 'JOB_ALERT' | 'MATCH' | 'APPLICATION' | 'INTERVIEW' | 'FOLLOW_UP' | 'SYSTEM';
  title: string;
  message: string;
  read: boolean;
  relatedPath: string;
  createdAt: string;
}

export interface CPCompany {
  id: string;
  userId: string;
  name: string;
  website: string;
  careerPageUrl: string;
  industry: string;
  location: string;
  size: string;
  notes: string;
  researchSummary: string;
  createdAt: string;
  updatedAt: string;
}

export interface CPInterview {
  id: string;
  userId: string;
  applicationId: string | null;
  company: string;
  role: string;
  round: string;
  scheduledAt: string;
  durationMinutes: number;
  meetingUrl: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  prepNotes: string;
  questions: Array<{ id: string; prompt: string; type: 'TECHNICAL' | 'BEHAVIORAL'; answer: string }>;
  createdAt: string;
  updatedAt: string;
}

export interface CPCareerGoal {
  id: string;
  userId: string;
  skill: string;
  category: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'NOT_STARTED' | 'LEARNING' | 'COMPLETED';
  progress: number;
  targetDate: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CPIntegration {
  id: string;
  userId: string;
  provider: string;
  displayName: string;
  category: 'ATS_FEED' | 'JOB_BOARD' | 'AI_ENGINE' | 'MESSAGING';
  supportedInCurrentEnv: boolean;
  connected: boolean;
  configSlug: string;
  statusLabel: string;
  lastSyncAt: string | null;
  notes: string;
}

export interface CPAuditLog {
  id: string;
  userId: string;
  action: string;
  target: string;
  outcome: 'SUCCESS' | 'BLOCKED' | 'ERROR';
  detail: string;
  createdAt: string;
}

export interface CPOverviewData {
  metrics: {
    jobsDiscovered: number;
    relevantMatches: number;
    savedJobs: number;
    applicationsSubmitted: number;
    interviewsScheduled: number;
    pendingApprovals: number;
    unreadNotifications: number;
    activeProfiles: number;
  };
  recentJobs: CPJob[];
  upcomingInterviews: CPInterview[];
  recentAgentLogs: CPAgentRunLog[];
  automationMode: CPAutomationMode;
  automationPaused: boolean;
}

export interface CPAnalyticsData {
  applicationsByStatus: Array<{ status: CPApplicationStatus; count: number }>;
  applicationsOverTime: Array<{ month: string; count: number }>;
  matchDistribution: Array<{ bucket: string; count: number }>;
  sourcePerformance: Array<{ source: string; jobs: number; avgMatch: number }>;
  conversionRates: {
    savedToApplied: number;
    appliedToInterview: number;
    interviewToOffer: number;
  };
}

export interface CPSkillGapAnalysis {
  userSkills: string[];
  topMissingSkills: Array<{ skill: string; demandCount: number; percentage: number }>;
  matchedSkillCounts: Array<{ skill: string; demandCount: number }>;
  totalJobsAnalyzed: number;
  goals: CPCareerGoal[];
}

export interface CPCoverLetter {
  id: string;
  userId: string;
  jobId: string | null;
  resumeVersionId: string | null;
  title: string;
  company: string;
  roleTitle: string;
  tone: 'PROFESSIONAL' | 'CONCISE' | 'ENTHUSIASTIC';
  content: string;
  reviewStatus: 'DRAFT' | 'REVIEWED' | 'APPROVED';
  usedSkills: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CPAssistantMessage {
  id: string;
  userId: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  agentId?: CPAgentId;
  agentName?: string;
  relatedPath?: string;
  createdAt: string;
}

