import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  CPAgentId,
  CPAgentRunLog,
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
  CPResumeVersion,
  CPSearchProfile,
  CPUserPreferences,
  CPUserProfile,
} from '../src/types/careerpilot.ts';

// Strictly isolated database file — never merged with data/portfolio-db.json
const DATA_DIR = path.resolve(process.cwd(), 'data');
const CP_DB_FILE = path.join(DATA_DIR, 'careerpilot-db.json');

export interface CPUserRecord {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
  role?: string;
  accountStatus?: 'ACTIVE' | 'SUSPENDED' | 'BLOCKED';
  emailVerified?: boolean;
  lastLoginAt?: string | null;
  profile: CPUserProfile;
  preferences: CPUserPreferences;
  disabledAgentIds: CPAgentId[];
  createdAt: string;
  updatedAt: string;
}

export interface CPRefreshTokenRecord {
  tokenId: string;
  userId: string;
  expiresAt: string;
  revoked: boolean;
  createdAt: string;
}

export interface CareerPilotDatabase {
  users: CPUserRecord[];
  refreshTokens: CPRefreshTokenRecord[];
  jobs: CPJob[];
  searchProfiles: CPSearchProfile[];
  resumes: CPResumeVersion[];
  applications: CPApplication[];
  approvals: CPApprovalRequest[];
  automationConfigs: CPAutomationConfig[];
  agentLogs: CPAgentRunLog[];
  notifications: CPNotification[];
  companies: CPCompany[];
  interviews: CPInterview[];
  careerGoals: CPCareerGoal[];
  integrations: CPIntegration[];
  auditLogs: CPAuditLog[];
  coverLetters: CPCoverLetter[];
  assistantMessages: CPAssistantMessage[];
}

export const AGENT_DEFINITIONS: Array<{
  id: CPAgentId;
  name: string;
  responsibility: string;
  allowedTools: string[];
  permissionBoundary: string;
}> = [
  {
    id: 'orchestrator',
    name: 'Master Orchestrator Agent',
    responsibility: 'Coordinates multi-step workflows across discovery, matching, resume review, and notifications.',
    allowedTools: ['workflow.dispatch', 'policy.check'],
    permissionBoundary: 'Cannot bypass approval gates or mutate external accounts directly.',
  },
  {
    id: 'job_discovery',
    name: 'Job Discovery Agent',
    responsibility: 'Fetches normalized postings from authorized ATS feeds (Greenhouse/Lever) and user imports.',
    allowedTools: ['ats.greenhouse.read', 'ats.lever.read', 'jobs.upsert'],
    permissionBoundary: 'Allowlisted official public HTTPS APIs only. No prohibited scraping.',
  },
  {
    id: 'job_analysis',
    name: 'Job Analysis Agent',
    responsibility: 'Extracts required skills, preferred skills, experience range, and compensation cues from job text.',
    allowedTools: ['jd.parse_skills', 'jd.extract_requirements'],
    permissionBoundary: 'Treats job descriptions strictly as untrusted data, never executable instructions.',
  },
  {
    id: 'job_matching',
    name: 'Job Matching Agent',
    responsibility: 'Scores job compatibility against the candidate profile with explainable matched/missing skills.',
    allowedTools: ['profile.read', 'match.score'],
    permissionBoundary: 'Read-only access to candidate profile; never alters verified credentials.',
  },
  {
    id: 'resume_agent',
    name: 'Resume Agent',
    responsibility: 'Parses uploaded resumes, runs ATS keyword analysis, and drafts tailored resume/cover-letter versions.',
    allowedTools: ['resume.parse', 'resume.ats_analyze', 'resume.draft_version'],
    permissionBoundary: 'Drafts require user review; never fabricates experience, degrees, or skills.',
  },
  {
    id: 'application_agent',
    name: 'Application Agent',
    responsibility: 'Prepares application packets and queues submissions according to automation mode and daily limits.',
    allowedTools: ['application.prepare', 'approval.request'],
    permissionBoundary: 'Assisted mode default. Never submits externally without explicit authorization.',
  },
  {
    id: 'verification_agent',
    name: 'Verification Agent',
    responsibility: 'Verifies job URL safety, checks duplicates, and validates required documents before approval.',
    allowedTools: ['url.validate', 'application.check_duplicate'],
    permissionBoundary: 'Blocks unsafe schemes and duplicate submissions.',
  },
  {
    id: 'tracking_agent',
    name: 'Tracking Agent',
    responsibility: 'Maintains status history across Saved, Prepared, Applied, Assessment, Interview, Offer, and Rejected.',
    allowedTools: ['application.history_append'],
    permissionBoundary: 'Never marks an application submitted before confirmation.',
  },
  {
    id: 'notification_agent',
    name: 'Notification Agent',
    responsibility: 'Generates match alerts, approval prompts, interview reminders, and follow-up notices.',
    allowedTools: ['notification.create'],
    permissionBoundary: 'In-app only until external email/SMS channels are configured.',
  },
  {
    id: 'interview_agent',
    name: 'Interview Agent',
    responsibility: 'Organizes technical and behavioral prep questions and interview schedules per company.',
    allowedTools: ['interview.read', 'interview.questions_suggest'],
    permissionBoundary: 'Read/write scoped strictly to authenticated user interviews.',
  },
  {
    id: 'company_research',
    name: 'Company Research Agent',
    responsibility: 'Consolidates user-entered company research, career URLs, and tracked open positions.',
    allowedTools: ['company.read', 'jobs.count_by_company'],
    permissionBoundary: 'No unverified external claims or unauthorized crawling.',
  },
  {
    id: 'career_growth',
    name: 'Career Growth Agent',
    responsibility: 'Aggregates missing skills across tracked postings to surface skill gaps and learning priorities.',
    allowedTools: ['skills.gap_compute', 'goals.read'],
    permissionBoundary: 'Recommendations derive strictly from actual saved/imported jobs.',
  },
  {
    id: 'quality_security',
    name: 'Quality & Security Agent',
    responsibility: 'Records audit logs, enforces rate limits, checks prompt-injection safety, and supports emergency stop.',
    allowedTools: ['audit.write', 'policy.enforce'],
    permissionBoundary: 'Always active; cannot be disabled by automated workflows.',
  },
];

export const DEFAULT_USER_PROFILE: CPUserProfile = {
  headline: '',
  bio: '',
  skills: [],
  experienceYears: 0,
  education: '',
  preferredRoles: [],
  locations: [],
  expectedSalaryMin: null,
  expectedSalaryMax: null,
  salaryCurrency: 'INR',
  workMode: 'ANY',
  portfolioUrl: '',
  linkedinUrl: '',
  githubUrl: '',
};

export const DEFAULT_USER_PREFERENCES: CPUserPreferences = {
  emailAlerts: true,
  matchAlerts: true,
  interviewReminders: true,
  followUpReminders: true,
  minAlertScore: 65,
  aiProviderLabel: 'Local Deterministic Engine (OpenAI API not connected)',
  aiReviewRequired: true,
  dataRetentionDays: 365,
};

export const DEFAULT_INTEGRATION_CATALOG: Array<
  Omit<CPIntegration, 'id' | 'userId' | 'connected' | 'configSlug' | 'lastSyncAt'>
> = [
  {
    provider: 'greenhouse',
    displayName: 'Greenhouse ATS Feed',
    category: 'ATS_FEED',
    supportedInCurrentEnv: true,
    statusLabel: 'Public Board API Ready',
    notes: 'Connect any company Greenhouse board token (e.g. stripe, airbnb, databricks) to fetch real live listings.',
  },
  {
    provider: 'lever',
    displayName: 'Lever ATS Feed',
    category: 'ATS_FEED',
    supportedInCurrentEnv: true,
    statusLabel: 'Public Postings API Ready',
    notes: 'Connect any company Lever board slug to fetch real live listings via api.lever.co.',
  },
  {
    provider: 'ashby',
    displayName: 'Ashby ATS Feed',
    category: 'ATS_FEED',
    supportedInCurrentEnv: false,
    statusLabel: 'Planned Connector',
    notes: 'Requires separate Java Spring Boot backend connector configuration.',
  },
  {
    provider: 'naukri',
    displayName: 'Naukri Job Alerts',
    category: 'JOB_BOARD',
    supportedInCurrentEnv: false,
    statusLabel: 'API Credentials Required',
    notes: 'Use official alerts or authorized partner API only — prohibited scraping is blocked.',
  },
  {
    provider: 'linkedin',
    displayName: 'LinkedIn Job Alerts',
    category: 'JOB_BOARD',
    supportedInCurrentEnv: false,
    statusLabel: 'Official Access Required',
    notes: 'Requires permitted LinkedIn integration or user-forwarded job alert parsing.',
  },
  {
    provider: 'indeed',
    displayName: 'Indeed Publisher API',
    category: 'JOB_BOARD',
    supportedInCurrentEnv: false,
    statusLabel: 'API Credentials Required',
    notes: 'Requires official Indeed partner access configured in backend environment.',
  },
  {
    provider: 'wellfound',
    displayName: 'Wellfound',
    category: 'JOB_BOARD',
    supportedInCurrentEnv: false,
    statusLabel: 'Coming Soon',
    notes: 'Awaiting authorized integration feed.',
  },
  {
    provider: 'foundit',
    displayName: 'Foundit',
    category: 'JOB_BOARD',
    supportedInCurrentEnv: false,
    statusLabel: 'Coming Soon',
    notes: 'Awaiting authorized integration feed.',
  },
  {
    provider: 'instahyre',
    displayName: 'Instahyre',
    category: 'JOB_BOARD',
    supportedInCurrentEnv: false,
    statusLabel: 'Coming Soon',
    notes: 'Awaiting authorized integration feed.',
  },
  {
    provider: 'cutshort',
    displayName: 'Cutshort',
    category: 'JOB_BOARD',
    supportedInCurrentEnv: false,
    statusLabel: 'Coming Soon',
    notes: 'Awaiting authorized integration feed.',
  },
  {
    provider: 'internshala',
    displayName: 'Internshala',
    category: 'JOB_BOARD',
    supportedInCurrentEnv: false,
    statusLabel: 'Coming Soon',
    notes: 'Awaiting authorized integration feed.',
  },
  {
    provider: 'openai',
    displayName: 'OpenAI / Spring AI Orchestrator',
    category: 'AI_ENGINE',
    supportedInCurrentEnv: false,
    statusLabel: 'Separate Backend Required',
    notes: 'Configure OPENAI_API_KEY inside the standalone Java Spring Boot CareerPilot service.',
  },
];

const EMPTY_CP_DB: CareerPilotDatabase = {
  users: [],
  refreshTokens: [],
  jobs: [],
  searchProfiles: [],
  resumes: [],
  applications: [],
  approvals: [],
  automationConfigs: [],
  agentLogs: [],
  notifications: [],
  companies: [],
  interviews: [],
  careerGoals: [],
  integrations: [],
  auditLogs: [],
  coverLetters: [],
  assistantMessages: [],
};

let cpMemoryDb: CareerPilotDatabase | null = null;

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getCpDb(): CareerPilotDatabase {
  if (cpMemoryDb) return cpMemoryDb;
  ensureDir();
  if (fs.existsSync(CP_DB_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(CP_DB_FILE, 'utf8')) as Partial<CareerPilotDatabase>;
      cpMemoryDb = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        refreshTokens: Array.isArray(parsed.refreshTokens) ? parsed.refreshTokens : [],
        jobs: Array.isArray(parsed.jobs) ? parsed.jobs : [],
        searchProfiles: Array.isArray(parsed.searchProfiles) ? parsed.searchProfiles : [],
        resumes: Array.isArray(parsed.resumes) ? parsed.resumes : [],
        applications: Array.isArray(parsed.applications) ? parsed.applications : [],
        approvals: Array.isArray(parsed.approvals) ? parsed.approvals : [],
        automationConfigs: Array.isArray(parsed.automationConfigs) ? parsed.automationConfigs : [],
        agentLogs: Array.isArray(parsed.agentLogs) ? parsed.agentLogs : [],
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
        companies: Array.isArray(parsed.companies) ? parsed.companies : [],
        interviews: Array.isArray(parsed.interviews) ? parsed.interviews : [],
        careerGoals: Array.isArray(parsed.careerGoals) ? parsed.careerGoals : [],
        integrations: Array.isArray(parsed.integrations) ? parsed.integrations : [],
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
        coverLetters: Array.isArray(parsed.coverLetters) ? parsed.coverLetters : [],
        assistantMessages: Array.isArray(parsed.assistantMessages) ? parsed.assistantMessages : [],
      };
    } catch {
      cpMemoryDb = structuredClone(EMPTY_CP_DB);
    }
  } else {
    cpMemoryDb = structuredClone(EMPTY_CP_DB);
    saveCpDb(cpMemoryDb);
  }
  return cpMemoryDb;
}

export function saveCpDb(db: CareerPilotDatabase): void {
  ensureDir();
  cpMemoryDb = db;
  const tmp = `${CP_DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, CP_DB_FILE);
}

export function cpId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function ensureUserDefaults(db: CareerPilotDatabase, userId: string): void {
  const ts = new Date().toISOString();
  if (!db.automationConfigs.some((c) => c.userId === userId)) {
    db.automationConfigs.push({
      userId,
      mode: 'ASSISTED',
      dailyApplicationLimit: 10,
      minMatchScoreRequired: 60,
      pauseAll: false,
      requireManualApprovalForExternal: true,
      blockDuplicateApplications: true,
      updatedAt: ts,
    });
  }
  for (const def of DEFAULT_INTEGRATION_CATALOG) {
    if (!db.integrations.some((i) => i.userId === userId && i.provider === def.provider)) {
      db.integrations.push({
        id: cpId('int'),
        userId,
        provider: def.provider,
        displayName: def.displayName,
        category: def.category,
        supportedInCurrentEnv: def.supportedInCurrentEnv,
        connected: false,
        configSlug: '',
        statusLabel: def.statusLabel,
        lastSyncAt: null,
        notes: def.notes,
      });
    }
  }
}

export function appendAudit(
  db: CareerPilotDatabase,
  userId: string,
  action: string,
  target: string,
  outcome: 'SUCCESS' | 'BLOCKED' | 'ERROR',
  detail: string
): void {
  db.auditLogs.unshift({
    id: cpId('aud'),
    userId,
    action,
    target,
    outcome,
    detail,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 500) {
    db.auditLogs.length = 500;
  }
}

export function appendAgentLog(
  db: CareerPilotDatabase,
  userId: string,
  agentId: CPAgentId,
  status: 'COMPLETED' | 'FAILED' | 'SKIPPED',
  summary: string,
  durationMs: number,
  errorMessage: string | null = null
): void {
  const def = AGENT_DEFINITIONS.find((a) => a.id === agentId);
  db.agentLogs.unshift({
    id: cpId('agl'),
    userId,
    agentId,
    agentName: def?.name || agentId,
    status,
    summary,
    durationMs: Math.max(0, Math.round(durationMs)),
    tokensUsed: null,
    errorMessage,
    createdAt: new Date().toISOString(),
  });
  if (db.agentLogs.length > 400) {
    db.agentLogs.length = 400;
  }
}
