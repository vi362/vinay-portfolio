import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { getDb, saveDb } from './db.ts';
import { isValidSafeUrl } from './security.ts';
import {
  AGENT_DEFINITIONS,
  appendAgentLog,
  appendAudit,
  cpId,
  DEFAULT_USER_PREFERENCES,
  DEFAULT_USER_PROFILE,
  ensureUserDefaults,
  getCpDb,
  saveCpDb,
  type CPUserRecord,
} from './careerPilotDb.ts';
import { getCpAdminDb, isCpMaintenanceActive } from './careerPilotAdminDb.ts';
import {
  analyzeAtsKeywords,
  computeJobMatch,
  computeNextRunIso,
  extractSkillsFromText,
  extractTextFromBuffer,
} from './careerPilotMatcher.ts';
import {
  CP_ACCESS_TTL_SEC,
  CP_REFRESH_TTL_SEC,
  cpCheckRateLimit,
  cpClearFailures,
  cpHashPassword,
  cpIsSafeUrl,
  cpIsValidAtsSlug,
  cpRecordFailure,
  cpSignToken,
  cpStripHtml,
  cpVerifyPassword,
  cpVerifyToken,
  type CPJwtPayload,
} from './careerPilotSecurity.ts';
import type {
  CPAgentId,
  CPAnalyticsData,
  CPApplication,
  CPApplicationStatus,
  CPAutomationMode,
  CPEmploymentType,
  CPExperienceLevel,
  CPJob,
  CPScheduleFrequency,
  CPSearchProfile,
  CPUserPublic,
  CPWorkMode,
} from '../src/types/careerpilot.ts';
import type { CareerPilotPublicStatus } from '../src/types/portfolio.ts';

interface CPRequest extends Request {
  cpUser?: CPJwtPayload;
}

const VALID_APP_STATUSES = new Set<CPApplicationStatus>([
  'SAVED',
  'PREPARED',
  'APPLIED',
  'ASSESSMENT',
  'INTERVIEW',
  'OFFERED',
  'REJECTED',
]);

const VALID_WORK_MODES = new Set<CPWorkMode>(['REMOTE', 'HYBRID', 'ONSITE', 'ANY']);
const VALID_EMP_TYPES = new Set<CPEmploymentType>([
  'FULL_TIME',
  'PART_TIME',
  'INTERNSHIP',
  'CONTRACT',
  'FREELANCE',
]);
const VALID_EXP_LEVELS = new Set<CPExperienceLevel>([
  'FRESHER',
  'JUNIOR',
  'MID',
  'SENIOR',
  'LEAD',
  'ANY',
]);
const VALID_FREQS = new Set<CPScheduleFrequency>([
  '15m',
  '30m',
  '1h',
  '3h',
  '6h',
  '12h',
  '24h',
  '7d',
  'custom',
]);
const VALID_MODES = new Set<CPAutomationMode>(['MANUAL', 'ASSISTED', 'AUTHORIZED_AUTO']);

const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = new Set([
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'text/plain',
      'text/markdown',
    ]);
    if (allowed.has(file.mimetype) || /\.(pdf|docx?|txt|md)$/i.test(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, DOCX, DOC, TXT, or MD resume files are supported.'));
    }
  },
});

function toPublicUser(u: CPUserRecord): CPUserPublic {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    profile: u.profile,
    preferences: u.preferences,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}

function asStringArray(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input.map((v) => String(v).trim()).filter(Boolean).slice(0, 60);
  }
  if (typeof input === 'string') {
    return input
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 60);
  }
  return [];
}

function isOutsideSchedule(startRaw?: string, endRaw?: string): boolean {
  const now = Date.now();
  if (startRaw) {
    const startMs = Date.parse(startRaw);
    if (Number.isFinite(startMs) && now < startMs) return true;
  }
  if (endRaw) {
    const endMs = Date.parse(endRaw);
    if (Number.isFinite(endMs) && now > endMs) return true;
  }
  return false;
}

function buildPublicGateStatus(): CareerPilotPublicStatus {
  const s = getDb().careerPilotSettings;
  const showInMenuBar = s.showInMenuBar !== false;
  const scheduledStart = s.scheduledStart || '';
  const scheduledEnd = s.scheduledEnd || '';

  let blockReason: CareerPilotPublicStatus['blockReason'] = 'NONE';
  if (!s.enabled) blockReason = 'DISABLED';
  else if (s.maintenanceMode) blockReason = 'MAINTENANCE';
  else if (isOutsideSchedule(scheduledStart, scheduledEnd)) blockReason = 'SCHEDULED_OFFLINE';
  else if (!s.allowDirectAccess) blockReason = 'DIRECT_ACCESS_DISABLED';

  return {
    enabled: s.enabled,
    showInMenuBar,
    allowDirectAccess: s.allowDirectAccess,
    openInNewTab: s.openInNewTab,
    maintenanceMode: s.maintenanceMode,
    scheduledStart,
    scheduledEnd,
    disabledMessage: s.disabledMessage,
    maintenanceMessage: s.maintenanceMessage,
    applicationUrl: s.applicationUrl || '/careerpilot',
    canAccess: blockReason === 'NONE',
    blockReason,
  };
}

function requireCpUser(req: CPRequest, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    res.status(401).json({ error: 'CareerPilot authentication required.' });
    return;
  }
  const payload = cpVerifyToken(auth.slice(7).trim(), 'cp_access');
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired CareerPilot session token.' });
    return;
  }
  req.cpUser = payload;
  next();
}

function recomputeUserJobMatches(userId: string): number {
  const db = getCpDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return 0;
  let count = 0;
  for (const job of db.jobs) {
    if (job.userId === userId) {
      job.match = computeJobMatch(job, user.profile);
      job.updatedAt = new Date().toISOString();
      count++;
    }
  }
  return count;
}

async function syncAtsBoardForUser(
  user: CPUserRecord,
  provider: 'greenhouse' | 'lever',
  slug: string
): Promise<{ added: number; skipped: number; fetched: number; error?: string }> {
  if (!cpIsValidAtsSlug(slug)) {
    return { added: 0, skipped: 0, fetched: 0, error: 'Invalid board slug format.' };
  }
  const cleanSlug = encodeURIComponent(slug.trim().toLowerCase());
  const endpoint =
    provider === 'greenhouse'
      ? `https://boards-api.greenhouse.io/v1/boards/${cleanSlug}/jobs?content=true`
      : `https://api.lever.co/v0/postings/${cleanSlug}?mode=json`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const resp = await fetch(endpoint, {
      headers: { Accept: 'application/json', 'User-Agent': 'CareerPilot-AI/1.0' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) {
      return {
        added: 0,
        skipped: 0,
        fetched: 0,
        error: `${provider} API returned HTTP ${resp.status}. Verify the company board slug.`,
      };
    }

    const db = getCpDb();
    const ts = new Date().toISOString();
    let added = 0;
    let skipped = 0;
    let items: Array<{
      externalId: string;
      title: string;
      location: string;
      description: string;
      url: string;
      postedAt: string;
      workMode: CPWorkMode;
    }> = [];

    if (provider === 'greenhouse') {
      const json = (await resp.json()) as {
        jobs?: Array<{
          id?: number | string;
          title?: string;
          location?: { name?: string };
          content?: string;
          absolute_url?: string;
          updated_at?: string;
        }>;
      };
      items = (json.jobs || []).slice(0, 40).map((j) => {
        const loc = j.location?.name || 'Not specified';
        const desc = cpStripHtml(j.content || '');
        const wm: CPWorkMode = /remote/i.test(loc) ? 'REMOTE' : /hybrid/i.test(loc) ? 'HYBRID' : 'ONSITE';
        return {
          externalId: String(j.id ?? ''),
          title: String(j.title || 'Untitled Role').trim(),
          location: loc,
          description: desc.slice(0, 8000),
          url: cpIsSafeUrl(j.absolute_url || '') ? String(j.absolute_url || '') : '',
          postedAt: j.updated_at ? String(j.updated_at).slice(0, 10) : ts.slice(0, 10),
          workMode: wm,
        };
      });
    } else {
      const json = (await resp.json()) as Array<{
        id?: string;
        text?: string;
        categories?: { location?: string; commitment?: string };
        descriptionPlain?: string;
        hostedUrl?: string;
        createdAt?: number;
      }>;
      items = (Array.isArray(json) ? json : []).slice(0, 40).map((j) => {
        const loc = j.categories?.location || 'Not specified';
        const wm: CPWorkMode = /remote/i.test(loc) ? 'REMOTE' : /hybrid/i.test(loc) ? 'HYBRID' : 'ONSITE';
        return {
          externalId: String(j.id ?? ''),
          title: String(j.text || 'Untitled Role').trim(),
          location: loc,
          description: String(j.descriptionPlain || '').slice(0, 8000),
          url: cpIsSafeUrl(j.hostedUrl || '') ? String(j.hostedUrl || '') : '',
          postedAt: j.createdAt ? new Date(j.createdAt).toISOString().slice(0, 10) : ts.slice(0, 10),
          workMode: wm,
        };
      });
    }

    for (const item of items) {
      if (!item.externalId) {
        skipped++;
        continue;
      }
      const exists = db.jobs.some(
        (j) =>
          j.userId === user.id &&
          j.externalSource === provider &&
          j.externalId === item.externalId
      );
      if (exists) {
        skipped++;
        continue;
      }
      const extractedSkills = extractSkillsFromText(`${item.title}\n${item.description}`);
      const job: CPJob = {
        id: cpId('job'),
        userId: user.id,
        externalSource: provider,
        externalId: item.externalId,
        title: item.title,
        company: slug.trim(),
        location: item.location,
        workMode: item.workMode,
        employmentType: 'FULL_TIME',
        experienceLevel: 'ANY',
        experienceMinYears: null,
        experienceMaxYears: null,
        salaryMin: null,
        salaryMax: null,
        salaryCurrency: user.profile.salaryCurrency || 'USD',
        description: item.description,
        requiredSkills: extractedSkills,
        preferredSkills: [],
        applicationUrl: item.url,
        postedAt: item.postedAt,
        saved: false,
        match: {
          score: 0,
          matchedSkills: [],
          missingSkills: [],
          roleMatch: false,
          locationMatch: false,
          workModeMatch: false,
          experienceMatch: true,
          salaryMatch: null,
          explanation: [],
        },
        createdAt: ts,
        updatedAt: ts,
      };
      job.match = computeJobMatch(job, user.profile);
      db.jobs.unshift(job);
      added++;
    }

    if (added > 0) {
      db.notifications.unshift({
        id: cpId('ntf'),
        userId: user.id,
        category: 'JOB_ALERT',
        title: `Synced ${added} new role${added === 1 ? '' : 's'} from ${provider}`,
        message: `Board "${slug}" fetched ${items.length} listing${items.length === 1 ? '' : 's'} (${skipped} duplicates skipped).`,
        read: false,
        relatedPath: '/careerpilot/jobs',
        createdAt: ts,
      });
    }

    return { added, skipped, fetched: items.length };
  } catch (err) {
    clearTimeout(timer);
    return {
      added: 0,
      skipped: 0,
      fetched: 0,
      error: err instanceof Error ? err.message : 'Unable to reach ATS endpoint from this environment.',
    };
  }
}

export function registerCareerPilotRoutes(
  app: Express,
  requirePortfolioAdmin: (req: Request, res: Response, next: NextFunction) => void
): void {
  // ---------- Portfolio-Side Gateway Status & Admin Control ----------
  app.get('/api/public/careerpilot/status', (_req, res) => {
    res.json(buildPublicGateStatus());
  });

  app.get('/api/admin/careerpilot/settings', requirePortfolioAdmin, (_req, res) => {
    res.json(getDb().careerPilotSettings);
  });

  app.get('/api/admin/careerpilot/health', requirePortfolioAdmin, (_req, res) => {
    const status = buildPublicGateStatus();
    const url = status.applicationUrl || '/careerpilot';
    const isExternal = /^https?:\/\//i.test(url);
    res.json({
      status: !status.enabled
        ? 'DISABLED'
        : status.maintenanceMode
        ? 'MAINTENANCE'
        : status.blockReason === 'SCHEDULED_OFFLINE'
        ? 'SCHEDULED_OFFLINE'
        : 'HEALTHY',
      backendReachable: true,
      targetType: isExternal ? 'EXTERNAL' : 'INTERNAL',
      applicationUrl: url,
      uptimeSec: Math.round(process.uptime()),
      lastCheckedAt: new Date().toISOString(),
    });
  });

  app.put('/api/admin/careerpilot/settings', requirePortfolioAdmin, (req, res) => {
    const db = getDb();
    const body = req.body ?? {};
    const current = db.careerPilotSettings;
    const rawUrl =
      typeof body.applicationUrl === 'string' && body.applicationUrl.trim()
        ? body.applicationUrl.trim()
        : '/careerpilot';
    if (!isValidSafeUrl(rawUrl)) {
      res.status(400).json({ error: 'Application URL must be a valid relative path or http(s) URL.' });
      return;
    }

    const scheduledStart =
      typeof body.scheduledStart === 'string' ? body.scheduledStart.trim().slice(0, 40) : current.scheduledStart || '';
    const scheduledEnd =
      typeof body.scheduledEnd === 'string' ? body.scheduledEnd.trim().slice(0, 40) : current.scheduledEnd || '';

    if (scheduledStart && Number.isNaN(Date.parse(scheduledStart))) {
      res.status(400).json({ error: 'Scheduled start must be a valid date/time.' });
      return;
    }
    if (scheduledEnd && Number.isNaN(Date.parse(scheduledEnd))) {
      res.status(400).json({ error: 'Scheduled end must be a valid date/time.' });
      return;
    }
    if (scheduledStart && scheduledEnd && Date.parse(scheduledEnd) <= Date.parse(scheduledStart)) {
      res.status(400).json({ error: 'Scheduled end must be after scheduled start.' });
      return;
    }

    db.careerPilotSettings = {
      id: current.id,
      enabled: typeof body.enabled === 'boolean' ? body.enabled : current.enabled,
      showInMenuBar:
        typeof body.showInMenuBar === 'boolean'
          ? body.showInMenuBar
          : current.showInMenuBar !== false,
      allowDirectAccess:
        typeof body.allowDirectAccess === 'boolean'
          ? body.allowDirectAccess
          : current.allowDirectAccess,
      openInNewTab:
        typeof body.openInNewTab === 'boolean' ? body.openInNewTab : current.openInNewTab,
      maintenanceMode:
        typeof body.maintenanceMode === 'boolean'
          ? body.maintenanceMode
          : current.maintenanceMode,
      scheduledStart,
      scheduledEnd,
      disabledMessage:
        typeof body.disabledMessage === 'string' && body.disabledMessage.trim()
          ? body.disabledMessage.trim().slice(0, 600)
          : current.disabledMessage,
      maintenanceMessage:
        typeof body.maintenanceMessage === 'string' && body.maintenanceMessage.trim()
          ? body.maintenanceMessage.trim().slice(0, 600)
          : current.maintenanceMessage,
      applicationUrl: rawUrl.slice(0, 512),
      updatedAt: new Date().toISOString(),
    };
    saveDb(db);
    res.json(db.careerPilotSettings);
  });

  // ---------- Isolated CareerPilot AI Sub-Router ----------
  const cp = express.Router();

  // Backend-enforced access gate on EVERY /api/careerpilot/* call
  cp.use((req, res, next) => {
    const status = buildPublicGateStatus();
    if (!status.enabled) {
      res.status(403).json({
        code: 'CAREERPILOT_DISABLED',
        error: status.disabledMessage,
      });
      return;
    }
    if (status.maintenanceMode) {
      res.status(503).json({
        code: 'CAREERPILOT_MAINTENANCE',
        error: status.maintenanceMessage,
      });
      return;
    }
    if (status.blockReason === 'SCHEDULED_OFFLINE') {
      res.status(503).json({
        code: 'CAREERPILOT_SCHEDULED_OFFLINE',
        error: status.disabledMessage || 'CareerPilot AI is outside its scheduled availability window.',
      });
      return;
    }
    if (!status.allowDirectAccess) {
      res.status(403).json({
        code: 'DIRECT_ACCESS_DISABLED',
        error: status.disabledMessage,
      });
      return;
    }
    const maint = isCpMaintenanceActive();
    if (maint.active && !req.path.startsWith('/auth/')) {
      const auth = req.headers.authorization;
      const token = auth && auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
      const payload = token ? cpVerifyToken(token, 'cp_access') : null;
      const isAdminRole = payload?.role && payload.role !== 'USER';
      if (!(maint.allowAdminBypass && isAdminRole)) {
        res.status(503).json({
          code: 'CAREERPILOT_MAINTENANCE',
          error: maint.message,
        });
        return;
      }
    }
    next();
  });

  // --- Independent Authentication ---
  cp.post('/auth/register', (req, res) => {
    if (!getCpAdminDb().securityPolicy.registrationEnabled) {
      res.status(403).json({ error: 'New registrations are currently disabled by the administrator.' });
      return;
    }
    const ip = req.ip || 'unknown';
    const rl = cpCheckRateLimit(`cp-reg:${ip}`);
    if (!rl.allowed) {
      res.status(429).json({ error: `Too many requests. Retry in ${rl.retryAfterSec}s.` });
      return;
    }
    const { email, password, fullName } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanName = typeof fullName === 'string' ? fullName.trim() : '';
    const cleanPass = typeof password === 'string' ? password : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (cleanName.length < 2 || cleanName.length > 100) {
      res.status(400).json({ error: 'Full name must be 2–100 characters.' });
      return;
    }
    const minPwdLen = Math.max(8, getCpAdminDb().securityPolicy.minPasswordLength || 8);
    if (cleanPass.length < minPwdLen) {
      res.status(400).json({ error: `Password must be at least ${minPwdLen} characters.` });
      return;
    }

    const db = getCpDb();
    if (db.users.some((u) => u.email === cleanEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const ts = new Date().toISOString();
    const user: CPUserRecord = {
      id: cpId('cpu'),
      email: cleanEmail,
      fullName: cleanName,
      passwordHash: cpHashPassword(cleanPass),
      role: 'USER',
      accountStatus: 'ACTIVE',
      emailVerified: false,
      lastLoginAt: ts,
      profile: structuredClone(DEFAULT_USER_PROFILE),
      preferences: structuredClone(DEFAULT_USER_PREFERENCES),
      disabledAgentIds: [],
      createdAt: ts,
      updatedAt: ts,
    };
    db.users.push(user);
    ensureUserDefaults(db, user.id);

    const access = cpSignToken({ sub: user.id, email: user.email, role: user.role || 'USER', type: 'cp_access' }, CP_ACCESS_TTL_SEC);
    const refresh = cpSignToken({ sub: user.id, email: user.email, role: user.role || 'USER', type: 'cp_refresh' }, CP_REFRESH_TTL_SEC);
    db.refreshTokens.push({
      tokenId: refresh.jti,
      userId: user.id,
      expiresAt: new Date(refresh.exp * 1000).toISOString(),
      revoked: false,
      createdAt: ts,
    });
    appendAudit(db, user.id, 'AUTH_REGISTER', user.email, 'SUCCESS', 'Isolated CareerPilot account created.');
    saveCpDb(db);

    res.status(201).json({
      accessToken: access.token,
      refreshToken: refresh.token,
      user: toPublicUser(user),
    });
  });

  cp.post('/auth/login', (req, res) => {
    const ip = req.ip || 'unknown';
    const rl = cpCheckRateLimit(`cp-login:${ip}`);
    if (!rl.allowed) {
      res.status(429).json({ error: `Too many failed attempts. Retry in ${rl.retryAfterSec}s.` });
      return;
    }
    const { email, password } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPass = typeof password === 'string' ? password : '';
    const db = getCpDb();
    const user = db.users.find((u) => u.email === cleanEmail);
    if (!user || !cpVerifyPassword(cleanPass, user.passwordHash)) {
      cpRecordFailure(`cp-login:${ip}`);
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (user.accountStatus === 'SUSPENDED' || user.accountStatus === 'BLOCKED') {
      res.status(403).json({
        error: `This account is currently ${user.accountStatus.toLowerCase()}. Contact an administrator.`,
      });
      return;
    }
    cpClearFailures(`cp-login:${ip}`);
    user.lastLoginAt = new Date().toISOString();
    ensureUserDefaults(db, user.id);

    const access = cpSignToken({ sub: user.id, email: user.email, role: user.role || 'USER', type: 'cp_access' }, CP_ACCESS_TTL_SEC);
    const refresh = cpSignToken({ sub: user.id, email: user.email, role: user.role || 'USER', type: 'cp_refresh' }, CP_REFRESH_TTL_SEC);
    db.refreshTokens.push({
      tokenId: refresh.jti,
      userId: user.id,
      expiresAt: new Date(refresh.exp * 1000).toISOString(),
      revoked: false,
      createdAt: new Date().toISOString(),
    });
    appendAudit(db, user.id, 'AUTH_LOGIN', user.email, 'SUCCESS', 'Signed in.');
    saveCpDb(db);

    res.json({
      accessToken: access.token,
      refreshToken: refresh.token,
      user: toPublicUser(user),
    });
  });

  cp.post('/auth/refresh', (req, res) => {
    const { refreshToken } = req.body ?? {};
    if (typeof refreshToken !== 'string') {
      res.status(401).json({ error: 'Refresh token missing.' });
      return;
    }
    const payload = cpVerifyToken(refreshToken, 'cp_refresh');
    if (!payload) {
      res.status(401).json({ error: 'Invalid or expired refresh token.' });
      return;
    }
    const db = getCpDb();
    const stored = db.refreshTokens.find((t) => t.tokenId === payload.jti && !t.revoked);
    if (!stored) {
      res.status(401).json({ error: 'Session revoked.' });
      return;
    }
    const user = db.users.find((u) => u.id === payload.sub);
    if (!user) {
      res.status(401).json({ error: 'Account not found.' });
      return;
    }
    if (user.accountStatus === 'SUSPENDED' || user.accountStatus === 'BLOCKED') {
      res.status(403).json({ error: `Account is ${user.accountStatus.toLowerCase()}.` });
      return;
    }
    stored.revoked = true;
    const access = cpSignToken({ sub: user.id, email: user.email, role: user.role || 'USER', type: 'cp_access' }, CP_ACCESS_TTL_SEC);
    const nextRefresh = cpSignToken({ sub: user.id, email: user.email, role: user.role || 'USER', type: 'cp_refresh' }, CP_REFRESH_TTL_SEC);
    db.refreshTokens.push({
      tokenId: nextRefresh.jti,
      userId: user.id,
      expiresAt: new Date(nextRefresh.exp * 1000).toISOString(),
      revoked: false,
      createdAt: new Date().toISOString(),
    });
    saveCpDb(db);
    res.json({ accessToken: access.token, refreshToken: nextRefresh.token });
  });

  cp.post('/auth/logout', (req, res) => {
    const { refreshToken } = req.body ?? {};
    if (typeof refreshToken === 'string') {
      const payload = cpVerifyToken(refreshToken, 'cp_refresh');
      if (payload) {
        const db = getCpDb();
        const stored = db.refreshTokens.find((t) => t.tokenId === payload.jti);
        if (stored) {
          stored.revoked = true;
          saveCpDb(db);
        }
      }
    }
    res.json({ success: true });
  });

  cp.post('/auth/forgot-password', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    if (!email) {
      res.status(400).json({ error: 'Email address is required.' });
      return;
    }
    res.json({
      message:
        'Password recovery emails require an SMTP provider configured on the standalone CareerPilot Spring Boot backend. For local preview, create a new account or reset via Settings.',
    });
  });

  cp.get('/auth/me', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const user = db.users.find((u) => u.id === req.cpUser?.sub);
    if (!user) {
      res.status(401).json({ error: 'Account not found.' });
      return;
    }
    res.json(toPublicUser(user));
  });

  cp.put('/settings/profile', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const user = db.users.find((u) => u.id === req.cpUser?.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const body = req.body ?? {};
    const p = body.profile ?? {};
    const prefs = body.preferences ?? {};

    if (typeof body.fullName === 'string' && body.fullName.trim().length >= 2) {
      user.fullName = body.fullName.trim().slice(0, 100);
    }

    for (const urlKey of ['portfolioUrl', 'linkedinUrl', 'githubUrl']) {
      if (typeof p[urlKey] === 'string' && !cpIsSafeUrl(p[urlKey])) {
        res.status(400).json({ error: `Invalid URL for ${urlKey}.` });
        return;
      }
    }

    user.profile = {
      ...user.profile,
      headline: typeof p.headline === 'string' ? p.headline.trim().slice(0, 180) : user.profile.headline,
      bio: typeof p.bio === 'string' ? p.bio.trim().slice(0, 2000) : user.profile.bio,
      skills: p.skills !== undefined ? asStringArray(p.skills) : user.profile.skills,
      experienceYears:
        p.experienceYears !== undefined
          ? Math.max(0, Math.min(60, Number(p.experienceYears) || 0))
          : user.profile.experienceYears,
      education: typeof p.education === 'string' ? p.education.trim().slice(0, 240) : user.profile.education,
      preferredRoles:
        p.preferredRoles !== undefined ? asStringArray(p.preferredRoles) : user.profile.preferredRoles,
      locations: p.locations !== undefined ? asStringArray(p.locations) : user.profile.locations,
      expectedSalaryMin:
        p.expectedSalaryMin === null || p.expectedSalaryMin === ''
          ? null
          : p.expectedSalaryMin !== undefined
          ? Math.max(0, Number(p.expectedSalaryMin) || 0)
          : user.profile.expectedSalaryMin,
      expectedSalaryMax:
        p.expectedSalaryMax === null || p.expectedSalaryMax === ''
          ? null
          : p.expectedSalaryMax !== undefined
          ? Math.max(0, Number(p.expectedSalaryMax) || 0)
          : user.profile.expectedSalaryMax,
      salaryCurrency:
        typeof p.salaryCurrency === 'string' && p.salaryCurrency.trim()
          ? p.salaryCurrency.trim().toUpperCase().slice(0, 6)
          : user.profile.salaryCurrency,
      workMode: VALID_WORK_MODES.has(p.workMode) ? p.workMode : user.profile.workMode,
      portfolioUrl: typeof p.portfolioUrl === 'string' ? p.portfolioUrl.trim() : user.profile.portfolioUrl,
      linkedinUrl: typeof p.linkedinUrl === 'string' ? p.linkedinUrl.trim() : user.profile.linkedinUrl,
      githubUrl: typeof p.githubUrl === 'string' ? p.githubUrl.trim() : user.profile.githubUrl,
    };

    user.preferences = {
      ...user.preferences,
      emailAlerts: typeof prefs.emailAlerts === 'boolean' ? prefs.emailAlerts : user.preferences.emailAlerts,
      matchAlerts: typeof prefs.matchAlerts === 'boolean' ? prefs.matchAlerts : user.preferences.matchAlerts,
      interviewReminders:
        typeof prefs.interviewReminders === 'boolean'
          ? prefs.interviewReminders
          : user.preferences.interviewReminders,
      followUpReminders:
        typeof prefs.followUpReminders === 'boolean'
          ? prefs.followUpReminders
          : user.preferences.followUpReminders,
      minAlertScore:
        prefs.minAlertScore !== undefined
          ? Math.max(0, Math.min(100, Number(prefs.minAlertScore) || 0))
          : user.preferences.minAlertScore,
      aiReviewRequired:
        typeof prefs.aiReviewRequired === 'boolean'
          ? prefs.aiReviewRequired
          : user.preferences.aiReviewRequired,
    };

    user.updatedAt = new Date().toISOString();
    const rescored = recomputeUserJobMatches(user.id);
    if (rescored > 0) {
      appendAgentLog(
        db,
        user.id,
        'job_matching',
        'COMPLETED',
        `Recalculated compatibility scores for ${rescored} tracked job(s) after profile update.`,
        12
      );
    }
    appendAudit(db, user.id, 'PROFILE_UPDATE', user.email, 'SUCCESS', 'Candidate profile & preferences updated.');
    saveCpDb(db);
    res.json(toPublicUser(user));
  });

  cp.post('/auth/change-password', requireCpUser, (req: CPRequest, res) => {
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 8) {
      res.status(400).json({ error: 'Current password and new password (min 8 chars) are required.' });
      return;
    }
    const db = getCpDb();
    const user = db.users.find((u) => u.id === req.cpUser?.sub);
    if (!user || !cpVerifyPassword(currentPassword, user.passwordHash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    user.passwordHash = cpHashPassword(newPassword);
    user.updatedAt = new Date().toISOString();
    db.refreshTokens.forEach((t) => {
      if (t.userId === user.id) t.revoked = true;
    });
    appendAudit(db, user.id, 'PASSWORD_CHANGE', user.email, 'SUCCESS', 'Password updated and sessions revoked.');
    saveCpDb(db);
    res.json({ message: 'Password updated successfully.' });
  });

  cp.get('/settings/export', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    const user = db.users.find((u) => u.id === uid);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({
      exportedAt: new Date().toISOString(),
      account: toPublicUser(user),
      searchProfiles: db.searchProfiles.filter((x) => x.userId === uid),
      jobs: db.jobs.filter((x) => x.userId === uid),
      resumes: db.resumes.filter((x) => x.userId === uid),
      coverLetters: db.coverLetters.filter((x) => x.userId === uid),
      assistantMessages: db.assistantMessages.filter((x) => x.userId === uid),
      applications: db.applications.filter((x) => x.userId === uid),
      companies: db.companies.filter((x) => x.userId === uid),
      interviews: db.interviews.filter((x) => x.userId === uid),
      careerGoals: db.careerGoals.filter((x) => x.userId === uid),
      notifications: db.notifications.filter((x) => x.userId === uid),
      auditLogs: db.auditLogs.filter((x) => x.userId === uid),
    });
  });

  cp.delete('/settings/account', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    db.users = db.users.filter((u) => u.id !== uid);
    db.refreshTokens = db.refreshTokens.filter((t) => t.userId !== uid);
    db.jobs = db.jobs.filter((x) => x.userId !== uid);
    db.searchProfiles = db.searchProfiles.filter((x) => x.userId !== uid);
    db.resumes = db.resumes.filter((x) => x.userId !== uid);
    db.coverLetters = db.coverLetters.filter((x) => x.userId !== uid);
    db.assistantMessages = db.assistantMessages.filter((x) => x.userId !== uid);
    db.applications = db.applications.filter((x) => x.userId !== uid);
    db.approvals = db.approvals.filter((x) => x.userId !== uid);
    db.automationConfigs = db.automationConfigs.filter((x) => x.userId !== uid);
    db.agentLogs = db.agentLogs.filter((x) => x.userId !== uid);
    db.notifications = db.notifications.filter((x) => x.userId !== uid);
    db.companies = db.companies.filter((x) => x.userId !== uid);
    db.interviews = db.interviews.filter((x) => x.userId !== uid);
    db.careerGoals = db.careerGoals.filter((x) => x.userId !== uid);
    db.integrations = db.integrations.filter((x) => x.userId !== uid);
    db.auditLogs = db.auditLogs.filter((x) => x.userId !== uid);
    saveCpDb(db);
    res.json({ success: true, message: 'Your CareerPilot AI account and data have been permanently deleted.' });
  });

  // --- Overview ---
  cp.get('/overview', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    ensureUserDefaults(db, uid);
    const jobs = db.jobs.filter((j) => j.userId === uid);
    const apps = db.applications.filter((a) => a.userId === uid);
    const interviews = db.interviews.filter((i) => i.userId === uid);
    const approvals = db.approvals.filter((a) => a.userId === uid && a.status === 'PENDING');
    const notifications = db.notifications.filter((n) => n.userId === uid && !n.read);
    const profiles = db.searchProfiles.filter((p) => p.userId === uid && p.enabled);
    const auto = db.automationConfigs.find((c) => c.userId === uid)!;

    res.json({
      metrics: {
        jobsDiscovered: jobs.length,
        relevantMatches: jobs.filter((j) => j.match.score >= 60).length,
        savedJobs: jobs.filter((j) => j.saved).length,
        applicationsSubmitted: apps.filter((a) =>
          ['APPLIED', 'ASSESSMENT', 'INTERVIEW', 'OFFERED'].includes(a.status)
        ).length,
        interviewsScheduled: interviews.filter((i) => i.status === 'SCHEDULED').length,
        pendingApprovals: approvals.length,
        unreadNotifications: notifications.length,
        activeProfiles: profiles.length,
      },
      recentJobs: [...jobs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6),
      upcomingInterviews: interviews
        .filter((i) => i.status === 'SCHEDULED')
        .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
        .slice(0, 5),
      recentAgentLogs: db.agentLogs.filter((l) => l.userId === uid).slice(0, 8),
      automationMode: auto.mode,
      automationPaused: auto.pauseAll,
    });
  });

  // --- Jobs ---
  cp.get('/jobs', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    const q = String(req.query.q || '').trim().toLowerCase();
    const workMode = String(req.query.workMode || '').trim().toUpperCase();
    const empType = String(req.query.employmentType || '').trim().toUpperCase();
    const savedOnly = req.query.saved === 'true';
    const minScore = Number(req.query.minScore) || 0;

    let items = db.jobs.filter((j) => j.userId === uid);
    if (q) {
      items = items.filter(
        (j) =>
          j.title.toLowerCase().includes(q) ||
          j.company.toLowerCase().includes(q) ||
          j.location.toLowerCase().includes(q) ||
          j.requiredSkills.some((s) => s.toLowerCase().includes(q))
      );
    }
    if (workMode && VALID_WORK_MODES.has(workMode as CPWorkMode)) {
      items = items.filter((j) => j.workMode === workMode);
    }
    if (empType && VALID_EMP_TYPES.has(empType as CPEmploymentType)) {
      items = items.filter((j) => j.employmentType === empType);
    }
    if (savedOnly) items = items.filter((j) => j.saved);
    if (minScore > 0) items = items.filter((j) => j.match.score >= minScore);

    items.sort((a, b) => b.match.score - a.match.score || b.createdAt.localeCompare(a.createdAt));
    res.json(items);
  });

  cp.get('/jobs/:id', requireCpUser, (req: CPRequest, res) => {
    const job = getCpDb().jobs.find((j) => j.id === req.params.id && j.userId === req.cpUser!.sub);
    if (!job) {
      res.status(404).json({ error: 'Job not found.' });
      return;
    }
    res.json(job);
  });

  cp.post('/jobs/import-manual', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    const user = db.users.find((u) => u.id === uid);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const b = req.body ?? {};
    const title = typeof b.title === 'string' ? b.title.trim() : '';
    const company = typeof b.company === 'string' ? b.company.trim() : '';
    if (!title || !company) {
      res.status(400).json({ error: 'Job title and company name are required.' });
      return;
    }
    const appUrl = typeof b.applicationUrl === 'string' ? b.applicationUrl.trim() : '';
    if (appUrl && !cpIsSafeUrl(appUrl)) {
      res.status(400).json({ error: 'Application URL must be http(s).' });
      return;
    }
    const description = cpStripHtml(typeof b.description === 'string' ? b.description : '').slice(0, 12000);
    const reqSkills = asStringArray(b.requiredSkills);
    const finalSkills = reqSkills.length > 0 ? reqSkills : extractSkillsFromText(`${title}\n${description}`);
    const ts = new Date().toISOString();

    const start = Date.now();
    const job: CPJob = {
      id: cpId('job'),
      userId: uid,
      externalSource: typeof b.externalSource === 'string' && b.externalSource.trim() ? b.externalSource.trim() : 'manual',
      externalId: cpId('ext'),
      title: title.slice(0, 160),
      company: company.slice(0, 140),
      location: typeof b.location === 'string' && b.location.trim() ? b.location.trim() : 'Not specified',
      workMode: VALID_WORK_MODES.has(b.workMode) ? b.workMode : 'ANY',
      employmentType: VALID_EMP_TYPES.has(b.employmentType) ? b.employmentType : 'FULL_TIME',
      experienceLevel: VALID_EXP_LEVELS.has(b.experienceLevel) ? b.experienceLevel : 'ANY',
      experienceMinYears: b.experienceMinYears !== '' && b.experienceMinYears != null ? Number(b.experienceMinYears) : null,
      experienceMaxYears: b.experienceMaxYears !== '' && b.experienceMaxYears != null ? Number(b.experienceMaxYears) : null,
      salaryMin: b.salaryMin !== '' && b.salaryMin != null ? Number(b.salaryMin) : null,
      salaryMax: b.salaryMax !== '' && b.salaryMax != null ? Number(b.salaryMax) : null,
      salaryCurrency: typeof b.salaryCurrency === 'string' && b.salaryCurrency.trim() ? b.salaryCurrency.trim().toUpperCase().slice(0, 6) : user.profile.salaryCurrency || 'INR',
      description,
      requiredSkills: finalSkills,
      preferredSkills: asStringArray(b.preferredSkills),
      applicationUrl: appUrl,
      postedAt: typeof b.postedAt === 'string' && b.postedAt ? b.postedAt : ts.slice(0, 10),
      saved: Boolean(b.saved),
      match: {
        score: 0,
        matchedSkills: [],
        missingSkills: [],
        roleMatch: false,
        locationMatch: false,
        workModeMatch: false,
        experienceMatch: true,
        salaryMatch: null,
        explanation: [],
      },
      createdAt: ts,
      updatedAt: ts,
    };
    job.match = computeJobMatch(job, user.profile);
    db.jobs.unshift(job);
    appendAgentLog(
      db,
      uid,
      'job_analysis',
      'COMPLETED',
      `Analyzed "${job.title}" at ${job.company}: ${finalSkills.length} skill(s) extracted, ${job.match.score}% match.`,
      Date.now() - start
    );
    if (job.match.score >= user.preferences.minAlertScore && user.preferences.matchAlerts) {
      db.notifications.unshift({
        id: cpId('ntf'),
        userId: uid,
        category: 'MATCH',
        title: `Strong match (${job.match.score}%): ${job.title}`,
        message: `${job.company} aligns with ${job.match.matchedSkills.length} skill(s) in your profile.`,
        read: false,
        relatedPath: `/careerpilot/jobs/${job.id}`,
        createdAt: ts,
      });
    }
    saveCpDb(db);
    res.status(201).json(job);
  });

  cp.post('/jobs/sync-ats', requireCpUser, async (req: CPRequest, res) => {
    const db = getCpDb();
    const user = db.users.find((u) => u.id === req.cpUser!.sub);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const provider = req.body?.provider === 'lever' ? 'lever' : 'greenhouse';
    const slug = typeof req.body?.slug === 'string' ? req.body.slug.trim() : '';
    if (!cpIsValidAtsSlug(slug)) {
      res.status(400).json({ error: 'Enter a valid alphanumeric board slug (e.g. stripe, databricks).' });
      return;
    }
    const started = Date.now();
    const result = await syncAtsBoardForUser(user, provider, slug);
    const integration = db.integrations.find((i) => i.userId === user.id && i.provider === provider);
    if (integration && !result.error) {
      integration.connected = true;
      integration.configSlug = slug;
      integration.lastSyncAt = new Date().toISOString();
      integration.statusLabel = `Connected (${slug})`;
    }
    appendAgentLog(
      db,
      user.id,
      'job_discovery',
      result.error ? 'FAILED' : 'COMPLETED',
      result.error
        ? `ATS sync (${provider}:${slug}) failed.`
        : `ATS sync (${provider}:${slug}) fetched ${result.fetched}, added ${result.added}, skipped ${result.skipped} duplicates.`,
      Date.now() - started,
      result.error || null
    );
    saveCpDb(db);
    if (result.error) {
      res.status(502).json({ error: result.error, result });
      return;
    }
    res.json(result);
  });

  cp.patch('/jobs/:id/save', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const job = db.jobs.find((j) => j.id === req.params.id && j.userId === req.cpUser!.sub);
    if (!job) {
      res.status(404).json({ error: 'Job not found.' });
      return;
    }
    job.saved = req.body?.saved !== undefined ? Boolean(req.body.saved) : !job.saved;
    job.updatedAt = new Date().toISOString();
    saveCpDb(db);
    res.json(job);
  });

  cp.delete('/jobs/:id', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const idx = db.jobs.findIndex((j) => j.id === req.params.id && j.userId === req.cpUser!.sub);
    if (idx === -1) {
      res.status(404).json({ error: 'Job not found.' });
      return;
    }
    db.jobs.splice(idx, 1);
    saveCpDb(db);
    res.json({ success: true });
  });

  // --- Search Profiles & Scheduler ---
  cp.get('/search-profiles', requireCpUser, (req: CPRequest, res) => {
    res.json(getCpDb().searchProfiles.filter((p) => p.userId === req.cpUser!.sub));
  });

  cp.post('/search-profiles', requireCpUser, (req: CPRequest, res) => {
    const b = req.body ?? {};
    const name = typeof b.name === 'string' ? b.name.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Profile name is required.' });
      return;
    }
    const freq: CPScheduleFrequency = VALID_FREQS.has(b.frequency) ? b.frequency : '6h';
    const customMins = Number(b.customIntervalMinutes) || 60;
    const enabled = b.enabled !== false;
    const ts = new Date().toISOString();
    const profile: CPSearchProfile = {
      id: cpId('sp'),
      userId: req.cpUser!.sub,
      name: name.slice(0, 100),
      jobTitles: asStringArray(b.jobTitles),
      relatedTitles: asStringArray(b.relatedTitles),
      skills: asStringArray(b.skills),
      experienceMinYears: Math.max(0, Number(b.experienceMinYears) || 0),
      experienceMaxYears: Math.max(0, Number(b.experienceMaxYears) || 5),
      locations: asStringArray(b.locations),
      countries: asStringArray(b.countries),
      remotePreferences: Array.isArray(b.remotePreferences) && b.remotePreferences.length > 0
        ? b.remotePreferences.filter((m: CPWorkMode) => VALID_WORK_MODES.has(m))
        : ['ANY'],
      employmentTypes: Array.isArray(b.employmentTypes) && b.employmentTypes.length > 0
        ? b.employmentTypes.filter((t: CPEmploymentType) => VALID_EMP_TYPES.has(t))
        : ['FULL_TIME'],
      salaryMin: b.salaryMin != null && b.salaryMin !== '' ? Number(b.salaryMin) : null,
      salaryMax: b.salaryMax != null && b.salaryMax !== '' ? Number(b.salaryMax) : null,
      salaryCurrency: typeof b.salaryCurrency === 'string' && b.salaryCurrency.trim() ? b.salaryCurrency.trim().toUpperCase().slice(0, 6) : 'INR',
      educationRequirement: typeof b.educationRequirement === 'string' ? b.educationRequirement.trim() : '',
      excludedCompanies: asStringArray(b.excludedCompanies),
      excludedLocations: asStringArray(b.excludedLocations),
      minMatchScore: Math.max(0, Math.min(100, Number(b.minMatchScore) || 50)),
      frequency: freq,
      customIntervalMinutes: Math.max(15, Math.min(43200, customMins)),
      enabled,
      lastRunAt: null,
      nextRunAt: enabled ? computeNextRunIso(freq, customMins) : null,
      createdAt: ts,
      updatedAt: ts,
    };
    const db = getCpDb();
    db.searchProfiles.unshift(profile);
    saveCpDb(db);
    res.status(201).json(profile);
  });

  cp.put('/search-profiles/:id', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const p = db.searchProfiles.find((x) => x.id === req.params.id && x.userId === req.cpUser!.sub);
    if (!p) {
      res.status(404).json({ error: 'Search profile not found.' });
      return;
    }
    const b = req.body ?? {};
    if (typeof b.name === 'string' && b.name.trim()) p.name = b.name.trim().slice(0, 100);
    if (b.jobTitles !== undefined) p.jobTitles = asStringArray(b.jobTitles);
    if (b.relatedTitles !== undefined) p.relatedTitles = asStringArray(b.relatedTitles);
    if (b.skills !== undefined) p.skills = asStringArray(b.skills);
    if (b.experienceMinYears !== undefined) p.experienceMinYears = Math.max(0, Number(b.experienceMinYears) || 0);
    if (b.experienceMaxYears !== undefined) p.experienceMaxYears = Math.max(0, Number(b.experienceMaxYears) || 0);
    if (b.locations !== undefined) p.locations = asStringArray(b.locations);
    if (b.countries !== undefined) p.countries = asStringArray(b.countries);
    if (b.excludedCompanies !== undefined) p.excludedCompanies = asStringArray(b.excludedCompanies);
    if (b.excludedLocations !== undefined) p.excludedLocations = asStringArray(b.excludedLocations);
    if (b.educationRequirement !== undefined) p.educationRequirement = String(b.educationRequirement || '').trim();
    if (b.salaryCurrency !== undefined) p.salaryCurrency = String(b.salaryCurrency || 'INR').toUpperCase().slice(0, 6);
    if (b.salaryMin !== undefined) p.salaryMin = b.salaryMin === '' || b.salaryMin === null ? null : Number(b.salaryMin);
    if (b.salaryMax !== undefined) p.salaryMax = b.salaryMax === '' || b.salaryMax === null ? null : Number(b.salaryMax);
    if (b.minMatchScore !== undefined) p.minMatchScore = Math.max(0, Math.min(100, Number(b.minMatchScore) || 0));
    if (b.frequency && VALID_FREQS.has(b.frequency)) p.frequency = b.frequency;
    if (b.customIntervalMinutes !== undefined) {
      p.customIntervalMinutes = Math.max(15, Math.min(43200, Number(b.customIntervalMinutes) || 60));
    }
    if (typeof b.enabled === 'boolean') p.enabled = b.enabled;
    p.nextRunAt = p.enabled ? computeNextRunIso(p.frequency, p.customIntervalMinutes) : null;
    p.updatedAt = new Date().toISOString();
    saveCpDb(db);
    res.json(p);
  });

  cp.post('/search-profiles/:id/run', requireCpUser, async (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    const p = db.searchProfiles.find((x) => x.id === req.params.id && x.userId === uid);
    const user = db.users.find((u) => u.id === uid);
    if (!p || !user) {
      res.status(404).json({ error: 'Search profile not found.' });
      return;
    }
    const start = Date.now();
    // Run connected ATS feeds first
    let totalAdded = 0;
    const connectedAts = db.integrations.filter(
      (i) => i.userId === uid && i.connected && i.configSlug && (i.provider === 'greenhouse' || i.provider === 'lever')
    );
    for (const i of connectedAts) {
      const r = await syncAtsBoardForUser(user, i.provider as 'greenhouse' | 'lever', i.configSlug);
      totalAdded += r.added;
    }
    const matched = db.jobs.filter(
      (j) =>
        j.userId === uid &&
        j.match.score >= p.minMatchScore &&
        !p.excludedCompanies.some((c) => j.company.toLowerCase().includes(c.toLowerCase())) &&
        !p.excludedLocations.some((l) => j.location.toLowerCase().includes(l.toLowerCase()))
    ).length;

    const ts = new Date().toISOString();
    p.lastRunAt = ts;
    p.nextRunAt = p.enabled ? computeNextRunIso(p.frequency, p.customIntervalMinutes) : null;
    p.updatedAt = ts;

    appendAgentLog(
      db,
      uid,
      'orchestrator',
      'COMPLETED',
      `Search profile "${p.name}" executed: ${totalAdded} new listing(s) synced, ${matched} role(s) meet >=${p.minMatchScore}% match.`,
      Date.now() - start
    );
    saveCpDb(db);
    res.json({ profile: p, addedFromAts: totalAdded, matchedCount: matched });
  });

  cp.delete('/search-profiles/:id', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const idx = db.searchProfiles.findIndex((x) => x.id === req.params.id && x.userId === req.cpUser!.sub);
    if (idx === -1) {
      res.status(404).json({ error: 'Search profile not found.' });
      return;
    }
    db.searchProfiles.splice(idx, 1);
    saveCpDb(db);
    res.json({ success: true });
  });

  // --- Resume Studio ---
  cp.get('/resumes', requireCpUser, (req: CPRequest, res) => {
    const items = getCpDb()
      .resumes.filter((r) => r.userId === req.cpUser!.sub)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json(items);
  });

  cp.post('/resumes/upload', requireCpUser, (req: CPRequest, res) => {
    resumeUpload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Resume upload failed.' });
        return;
      }
      const db = getCpDb();
      const uid = req.cpUser!.sub;
      const file = req.file;
      const pastedText = typeof req.body?.rawText === 'string' ? req.body.rawText : '';
      const rawText = (
        pastedText.trim() ||
        (file ? extractTextFromBuffer(file.buffer, file.mimetype, file.originalname) : '')
      ).slice(0, 60000);
      const title =
        typeof req.body?.title === 'string' && req.body.title.trim()
          ? req.body.title.trim()
          : file?.originalname || 'Master Resume';
      const extractedSkills = extractSkillsFromText(rawText);
      const userResumes = db.resumes.filter((r) => r.userId === uid);
      const isMaster = req.body?.isMaster === 'true' || userResumes.length === 0;
      if (isMaster) {
        userResumes.forEach((r) => (r.isMaster = false));
      }
      const ts = new Date().toISOString();
      const record = {
        id: cpId('res'),
        userId: uid,
        title: title.slice(0, 140),
        fileName: file?.originalname || 'pasted-resume.txt',
        mimeType: file?.mimetype || 'text/plain',
        sizeBytes: file?.size || Buffer.byteLength(rawText, 'utf8'),
        isMaster,
        targetJobId: typeof req.body?.targetJobId === 'string' && req.body.targetJobId ? req.body.targetJobId : null,
        targetRole: typeof req.body?.targetRole === 'string' ? req.body.targetRole.trim() : '',
        rawText,
        extractedSkills,
        extractedEducation: [],
        extractedExperience: [],
        coverLetter: typeof req.body?.coverLetter === 'string' ? req.body.coverLetter : '',
        atsScore: null as number | null,
        atsMatchedKeywords: [] as string[],
        atsMissingKeywords: [] as string[],
        versionNumber: userResumes.length + 1,
        reviewStatus: 'DRAFT' as const,
        createdAt: ts,
        updatedAt: ts,
      };
      db.resumes.unshift(record);
      appendAgentLog(
        db,
        uid,
        'resume_agent',
        'COMPLETED',
        `Parsed "${record.title}" (v${record.versionNumber}): extracted ${extractedSkills.length} skill keyword(s).`,
        18
      );
      saveCpDb(db);
      res.status(201).json(record);
    });
  });

  cp.post('/resumes/:id/analyze-ats', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    const resume = db.resumes.find((r) => r.id === req.params.id && r.userId === uid);
    if (!resume) {
      res.status(404).json({ error: 'Resume version not found.' });
      return;
    }
    let targetText = typeof req.body?.jobDescription === 'string' ? req.body.jobDescription : '';
    if (req.body?.jobId) {
      const job = db.jobs.find((j) => j.id === req.body.jobId && j.userId === uid);
      if (job) {
        targetText = `${job.title}\n${job.requiredSkills.join(', ')}\n${job.description}`;
        resume.targetJobId = job.id;
        resume.targetRole = `${job.title} @ ${job.company}`;
      }
    }
    if (!targetText.trim()) {
      res.status(400).json({ error: 'Select a job or paste a job description to run ATS keyword analysis.' });
      return;
    }
    const ats = analyzeAtsKeywords(resume.rawText, targetText);
    resume.atsScore = ats.score;
    resume.atsMatchedKeywords = ats.matched;
    resume.atsMissingKeywords = ats.missing;
    resume.updatedAt = new Date().toISOString();
    appendAgentLog(
      db,
      uid,
      'resume_agent',
      'COMPLETED',
      `ATS analysis for "${resume.title}": ${ats.score}% keyword match (${ats.matched.length} matched, ${ats.missing.length} missing).`,
      14
    );
    saveCpDb(db);
    res.json(resume);
  });

  cp.patch('/resumes/:id', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    const resume = db.resumes.find((r) => r.id === req.params.id && r.userId === uid);
    if (!resume) {
      res.status(404).json({ error: 'Resume version not found.' });
      return;
    }
    const b = req.body ?? {};
    if (typeof b.title === 'string' && b.title.trim()) resume.title = b.title.trim().slice(0, 140);
    if (typeof b.rawText === 'string') {
      resume.rawText = b.rawText.slice(0, 60000);
      resume.extractedSkills = extractSkillsFromText(resume.rawText);
    }
    if (typeof b.coverLetter === 'string') resume.coverLetter = b.coverLetter.slice(0, 20000);
    if (['DRAFT', 'REVIEWED', 'APPROVED'].includes(b.reviewStatus)) resume.reviewStatus = b.reviewStatus;
    if (b.isMaster === true) {
      db.resumes.filter((r) => r.userId === uid).forEach((r) => (r.isMaster = false));
      resume.isMaster = true;
    }
    resume.updatedAt = new Date().toISOString();
    saveCpDb(db);
    res.json(resume);
  });

  cp.delete('/resumes/:id', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const idx = db.resumes.findIndex((r) => r.id === req.params.id && r.userId === req.cpUser!.sub);
    if (idx === -1) {
      res.status(404).json({ error: 'Resume not found.' });
      return;
    }
    db.resumes.splice(idx, 1);
    saveCpDb(db);
    res.json({ success: true });
  });

  // --- Applications Pipeline ---
  cp.get('/applications', requireCpUser, (req: CPRequest, res) => {
    const items = getCpDb()
      .applications.filter((a) => a.userId === req.cpUser!.sub)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    res.json(items);
  });

  cp.post('/applications', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    ensureUserDefaults(db, uid);
    const auto = db.automationConfigs.find((c) => c.userId === uid)!;
    const b = req.body ?? {};
    const jobTitle = typeof b.jobTitle === 'string' ? b.jobTitle.trim() : '';
    const company = typeof b.company === 'string' ? b.company.trim() : '';
    if (!jobTitle || !company) {
      res.status(400).json({ error: 'Job title and company are required.' });
      return;
    }
    const appUrl = typeof b.applicationUrl === 'string' ? b.applicationUrl.trim() : '';
    if (appUrl && !cpIsSafeUrl(appUrl)) {
      res.status(400).json({ error: 'Invalid application URL.' });
      return;
    }

    // Duplicate prevention
    if (auto.blockDuplicateApplications) {
      const dup = db.applications.find(
        (a) =>
          a.userId === uid &&
          ((b.jobId && a.jobId === b.jobId) ||
            (a.jobTitle.toLowerCase() === jobTitle.toLowerCase() &&
              a.company.toLowerCase() === company.toLowerCase()))
      );
      if (dup) {
        appendAudit(db, uid, 'APP_DUPLICATE_BLOCKED', `${jobTitle} @ ${company}`, 'BLOCKED', 'Prevented duplicate application.');
        saveCpDb(db);
        res.status(409).json({ error: `Duplicate prevented: an application for "${jobTitle}" at ${company} already exists.` });
        return;
      }
    }

    const status: CPApplicationStatus = VALID_APP_STATUSES.has(b.status) ? b.status : 'SAVED';
    const ts = new Date().toISOString();
    const appRec: CPApplication = {
      id: cpId('app'),
      userId: uid,
      jobId: typeof b.jobId === 'string' && b.jobId ? b.jobId : null,
      jobTitle: jobTitle.slice(0, 160),
      company: company.slice(0, 140),
      location: typeof b.location === 'string' ? b.location.trim() : '',
      source: typeof b.source === 'string' ? b.source.trim() : 'manual',
      applicationUrl: appUrl,
      status,
      resumeVersionId: typeof b.resumeVersionId === 'string' && b.resumeVersionId ? b.resumeVersionId : null,
      coverLetter: typeof b.coverLetter === 'string' ? b.coverLetter.slice(0, 12000) : '',
      matchScore: b.matchScore != null ? Number(b.matchScore) : null,
      notes: typeof b.notes === 'string' ? b.notes.slice(0, 4000) : '',
      followUpDate: typeof b.followUpDate === 'string' && b.followUpDate ? b.followUpDate : null,
      appliedAt: status === 'APPLIED' ? ts : null,
      history: [{ status, note: 'Application record created.', at: ts }],
      createdAt: ts,
      updatedAt: ts,
    };
    db.applications.unshift(appRec);

    // Verification & Approval Queue in Assisted mode
    if (status === 'PREPARED' && auto.mode !== 'MANUAL') {
      db.approvals.unshift({
        id: cpId('apr'),
        userId: uid,
        applicationId: appRec.id,
        jobId: appRec.jobId,
        jobTitle: appRec.jobTitle,
        company: appRec.company,
        actionType: 'PREPARE_APPLICATION',
        status: 'PENDING',
        summary: `Review application package for ${appRec.jobTitle} at ${appRec.company} before submitting externally.`,
        checks: [
          { label: 'Application URL verified', passed: Boolean(appUrl), detail: appUrl || 'Add official application URL' },
          { label: 'Duplicate check passed', passed: true, detail: 'No matching submission found' },
          { label: 'Resume attached', passed: Boolean(appRec.resumeVersionId), detail: appRec.resumeVersionId ? 'Resume linked' : 'Attach a tailored resume version' },
        ],
        createdAt: ts,
        decidedAt: null,
      });
    }

    appendAgentLog(db, uid, 'tracking_agent', 'COMPLETED', `Tracked "${appRec.jobTitle}" at ${appRec.company} as ${status}.`, 8);
    saveCpDb(db);
    res.status(201).json(appRec);
  });

  cp.patch('/applications/:id', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const a = db.applications.find((x) => x.id === req.params.id && x.userId === req.cpUser!.sub);
    if (!a) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    const b = req.body ?? {};
    const ts = new Date().toISOString();
    if (b.status && VALID_APP_STATUSES.has(b.status) && b.status !== a.status) {
      a.status = b.status;
      if (b.status === 'APPLIED' && !a.appliedAt) a.appliedAt = ts;
      a.history.unshift({
        status: b.status,
        note: typeof b.statusNote === 'string' && b.statusNote.trim() ? b.statusNote.trim() : `Moved to ${b.status}.`,
        at: ts,
      });
      db.notifications.unshift({
        id: cpId('ntf'),
        userId: a.userId,
        category: 'APPLICATION',
        title: `${a.company} updated to ${b.status}`,
        message: `${a.jobTitle} status changed.`,
        read: false,
        relatedPath: '/careerpilot/applications',
        createdAt: ts,
      });
    }
    if (typeof b.notes === 'string') a.notes = b.notes.slice(0, 4000);
    if (typeof b.coverLetter === 'string') a.coverLetter = b.coverLetter.slice(0, 12000);
    if (b.followUpDate !== undefined) a.followUpDate = b.followUpDate || null;
    if (b.resumeVersionId !== undefined) a.resumeVersionId = b.resumeVersionId || null;
    a.updatedAt = ts;
    saveCpDb(db);
    res.json(a);
  });

  cp.delete('/applications/:id', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const idx = db.applications.findIndex((x) => x.id === req.params.id && x.userId === req.cpUser!.sub);
    if (idx === -1) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    db.applications.splice(idx, 1);
    saveCpDb(db);
    res.json({ success: true });
  });

  // --- AI Agents ---
  cp.get('/agents', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    const user = db.users.find((u) => u.id === uid);
    const logs = db.agentLogs.filter((l) => l.userId === uid);
    const agents = AGENT_DEFINITIONS.map((def) => {
      const aLogs = logs.filter((l) => l.agentId === def.id);
      const latest = aLogs[0];
      const enabled = def.id === 'quality_security' || !user?.disabledAgentIds.includes(def.id);
      return {
        ...def,
        enabled,
        status: !enabled ? 'PAUSED' : latest?.status === 'FAILED' ? 'ERROR' : latest ? 'COMPLETED' : 'IDLE',
        runsCount: aLogs.length,
        lastRunAt: latest?.createdAt || null,
        lastDurationMs: latest?.durationMs ?? null,
        lastError: latest?.errorMessage || null,
      };
    });
    res.json({ agents, logs: logs.slice(0, 60) });
  });

  cp.patch('/agents/:id/toggle', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    const user = db.users.find((u) => u.id === uid);
    const agentId = req.params.id as CPAgentId;
    if (!user || !AGENT_DEFINITIONS.some((a) => a.id === agentId)) {
      res.status(404).json({ error: 'Agent not found.' });
      return;
    }
    if (agentId === 'quality_security') {
      res.status(400).json({ error: 'Quality & Security Agent must remain active.' });
      return;
    }
    const enable = Boolean(req.body?.enabled);
    user.disabledAgentIds = enable
      ? user.disabledAgentIds.filter((x) => x !== agentId)
      : Array.from(new Set([...user.disabledAgentIds, agentId]));
    appendAudit(db, uid, 'AGENT_TOGGLE', agentId, 'SUCCESS', enable ? 'Agent enabled.' : 'Agent paused.');
    saveCpDb(db);
    res.json({ id: agentId, enabled: enable });
  });

  // --- Automation Center ---
  cp.get('/automation', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    ensureUserDefaults(db, uid);
    saveCpDb(db);
    res.json({
      config: db.automationConfigs.find((c) => c.userId === uid),
      approvals: db.approvals.filter((a) => a.userId === uid).slice(0, 50),
      auditLogs: db.auditLogs.filter((l) => l.userId === uid).slice(0, 50),
    });
  });

  cp.put('/automation', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    ensureUserDefaults(db, uid);
    const cfg = db.automationConfigs.find((c) => c.userId === uid)!;
    const b = req.body ?? {};
    if (b.mode && VALID_MODES.has(b.mode)) cfg.mode = b.mode;
    if (b.dailyApplicationLimit !== undefined) {
      cfg.dailyApplicationLimit = Math.max(1, Math.min(100, Number(b.dailyApplicationLimit) || 10));
    }
    if (b.minMatchScoreRequired !== undefined) {
      cfg.minMatchScoreRequired = Math.max(0, Math.min(100, Number(b.minMatchScoreRequired) || 60));
    }
    if (typeof b.pauseAll === 'boolean') cfg.pauseAll = b.pauseAll;
    if (typeof b.requireManualApprovalForExternal === 'boolean') {
      cfg.requireManualApprovalForExternal = b.requireManualApprovalForExternal;
    }
    if (typeof b.blockDuplicateApplications === 'boolean') {
      cfg.blockDuplicateApplications = b.blockDuplicateApplications;
    }
    cfg.updatedAt = new Date().toISOString();
    appendAudit(
      db,
      uid,
      cfg.pauseAll ? 'AUTOMATION_EMERGENCY_PAUSE' : 'AUTOMATION_CONFIG_UPDATE',
      cfg.mode,
      'SUCCESS',
      cfg.pauseAll ? 'All automation paused.' : `Mode set to ${cfg.mode}, daily cap ${cfg.dailyApplicationLimit}.`
    );
    saveCpDb(db);
    res.json(cfg);
  });

  cp.post('/automation/approvals/:id/decide', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    const apr = db.approvals.find((a) => a.id === req.params.id && a.userId === uid);
    if (!apr) {
      res.status(404).json({ error: 'Approval request not found.' });
      return;
    }
    const decision = req.body?.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    apr.status = decision;
    apr.decidedAt = new Date().toISOString();
    appendAudit(
      db,
      uid,
      `APPROVAL_${decision}`,
      `${apr.jobTitle} @ ${apr.company}`,
      'SUCCESS',
      decision === 'APPROVED'
        ? 'Approved for user review/submission (external auto-submit requires connected ATS integration).'
        : 'Rejected by user.'
    );
    saveCpDb(db);
    res.json(apr);
  });

  // --- Notifications ---
  cp.get('/notifications', requireCpUser, (req: CPRequest, res) => {
    res.json(
      getCpDb()
        .notifications.filter((n) => n.userId === req.cpUser!.sub)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    );
  });

  cp.patch('/notifications/:id/read', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const n = db.notifications.find((x) => x.id === req.params.id && x.userId === req.cpUser!.sub);
    if (!n) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    n.read = req.body?.read !== false;
    saveCpDb(db);
    res.json(n);
  });

  cp.post('/notifications/read-all', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    db.notifications
      .filter((n) => n.userId === req.cpUser!.sub)
      .forEach((n) => (n.read = true));
    saveCpDb(db);
    res.json({ success: true });
  });

  cp.delete('/notifications/:id', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const idx = db.notifications.findIndex((x) => x.id === req.params.id && x.userId === req.cpUser!.sub);
    if (idx === -1) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    db.notifications.splice(idx, 1);
    saveCpDb(db);
    res.json({ success: true });
  });

  // --- Companies ---
  cp.get('/companies', requireCpUser, (req: CPRequest, res) => {
    res.json(getCpDb().companies.filter((c) => c.userId === req.cpUser!.sub));
  });

  cp.post('/companies', requireCpUser, (req: CPRequest, res) => {
    const b = req.body ?? {};
    const name = typeof b.name === 'string' ? b.name.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Company name is required.' });
      return;
    }
    if ((b.website && !cpIsSafeUrl(b.website)) || (b.careerPageUrl && !cpIsSafeUrl(b.careerPageUrl))) {
      res.status(400).json({ error: 'Website and career URLs must use http(s).' });
      return;
    }
    const ts = new Date().toISOString();
    const company = {
      id: cpId('cmp'),
      userId: req.cpUser!.sub,
      name: name.slice(0, 140),
      website: String(b.website || '').trim(),
      careerPageUrl: String(b.careerPageUrl || '').trim(),
      industry: String(b.industry || '').trim(),
      location: String(b.location || '').trim(),
      size: String(b.size || '').trim(),
      notes: String(b.notes || '').slice(0, 4000),
      researchSummary: String(b.researchSummary || '').slice(0, 4000),
      createdAt: ts,
      updatedAt: ts,
    };
    const db = getCpDb();
    db.companies.unshift(company);
    saveCpDb(db);
    res.status(201).json(company);
  });

  cp.delete('/companies/:id', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const idx = db.companies.findIndex((c) => c.id === req.params.id && c.userId === req.cpUser!.sub);
    if (idx === -1) {
      res.status(404).json({ error: 'Company not found.' });
      return;
    }
    db.companies.splice(idx, 1);
    saveCpDb(db);
    res.json({ success: true });
  });

  // --- Interview Hub ---
  cp.get('/interviews', requireCpUser, (req: CPRequest, res) => {
    res.json(
      getCpDb()
        .interviews.filter((i) => i.userId === req.cpUser!.sub)
        .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
    );
  });

  cp.post('/interviews', requireCpUser, (req: CPRequest, res) => {
    const b = req.body ?? {};
    const company = typeof b.company === 'string' ? b.company.trim() : '';
    const role = typeof b.role === 'string' ? b.role.trim() : '';
    if (!company || !role) {
      res.status(400).json({ error: 'Company and role are required.' });
      return;
    }
    if (b.meetingUrl && !cpIsSafeUrl(b.meetingUrl)) {
      res.status(400).json({ error: 'Meeting URL must be http(s).' });
      return;
    }
    const ts = new Date().toISOString();
    const rec = {
      id: cpId('intv'),
      userId: req.cpUser!.sub,
      applicationId: typeof b.applicationId === 'string' && b.applicationId ? b.applicationId : null,
      company: company.slice(0, 140),
      role: role.slice(0, 160),
      round: String(b.round || 'Technical Screen').trim(),
      scheduledAt: String(b.scheduledAt || ts),
      durationMinutes: Math.max(15, Math.min(240, Number(b.durationMinutes) || 45)),
      meetingUrl: String(b.meetingUrl || '').trim(),
      status: 'SCHEDULED' as const,
      prepNotes: String(b.prepNotes || '').slice(0, 4000),
      questions: Array.isArray(b.questions) ? b.questions : [],
      createdAt: ts,
      updatedAt: ts,
    };
    const db = getCpDb();
    db.interviews.unshift(rec);
    db.notifications.unshift({
      id: cpId('ntf'),
      userId: req.cpUser!.sub,
      category: 'INTERVIEW',
      title: `Interview scheduled: ${rec.company}`,
      message: `${rec.round} for ${rec.role}.`,
      read: false,
      relatedPath: '/careerpilot/interviews',
      createdAt: ts,
    });
    saveCpDb(db);
    res.status(201).json(rec);
  });

  cp.patch('/interviews/:id', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const rec = db.interviews.find((i) => i.id === req.params.id && i.userId === req.cpUser!.sub);
    if (!rec) {
      res.status(404).json({ error: 'Interview not found.' });
      return;
    }
    const b = req.body ?? {};
    if (['SCHEDULED', 'COMPLETED', 'CANCELLED'].includes(b.status)) rec.status = b.status;
    if (typeof b.prepNotes === 'string') rec.prepNotes = b.prepNotes.slice(0, 4000);
    if (Array.isArray(b.questions)) rec.questions = b.questions.slice(0, 40);
    rec.updatedAt = new Date().toISOString();
    saveCpDb(db);
    res.json(rec);
  });

  cp.delete('/interviews/:id', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const idx = db.interviews.findIndex((i) => i.id === req.params.id && i.userId === req.cpUser!.sub);
    if (idx === -1) {
      res.status(404).json({ error: 'Interview not found.' });
      return;
    }
    db.interviews.splice(idx, 1);
    saveCpDb(db);
    res.json({ success: true });
  });

  // --- Career Growth & Real Skill-Gap Analysis ---
  cp.get('/growth', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    const user = db.users.find((u) => u.id === uid);
    const jobs = db.jobs.filter((j) => j.userId === uid);
    const userSkillsLower = new Set((user?.profile.skills || []).map((s) => s.toLowerCase()));

    const missingMap = new Map<string, number>();
    const matchedMap = new Map<string, number>();
    for (const job of jobs) {
      const seen = new Set<string>();
      for (const s of [...job.requiredSkills, ...job.preferredSkills]) {
        const key = s.trim();
        if (!key || seen.has(key.toLowerCase())) continue;
        seen.add(key.toLowerCase());
        if (userSkillsLower.has(key.toLowerCase())) {
          matchedMap.set(key, (matchedMap.get(key) || 0) + 1);
        } else {
          missingMap.set(key, (missingMap.get(key) || 0) + 1);
        }
      }
    }

    const total = jobs.length || 1;
    res.json({
      userSkills: user?.profile.skills || [],
      totalJobsAnalyzed: jobs.length,
      topMissingSkills: [...missingMap.entries()]
        .map(([skill, demandCount]) => ({
          skill,
          demandCount,
          percentage: jobs.length ? Math.round((demandCount / total) * 100) : 0,
        }))
        .sort((a, b) => b.demandCount - a.demandCount)
        .slice(0, 12),
      matchedSkillCounts: [...matchedMap.entries()]
        .map(([skill, demandCount]) => ({ skill, demandCount }))
        .sort((a, b) => b.demandCount - a.demandCount)
        .slice(0, 12),
      goals: db.careerGoals.filter((g) => g.userId === uid),
    });
  });

  cp.post('/growth/goals', requireCpUser, (req: CPRequest, res) => {
    const b = req.body ?? {};
    const skill = typeof b.skill === 'string' ? b.skill.trim() : '';
    if (!skill) {
      res.status(400).json({ error: 'Skill name is required.' });
      return;
    }
    const ts = new Date().toISOString();
    const goal = {
      id: cpId('gl'),
      userId: req.cpUser!.sub,
      skill: skill.slice(0, 100),
      category: String(b.category || 'Technical').trim(),
      priority: (['HIGH', 'MEDIUM', 'LOW'].includes(b.priority) ? b.priority : 'MEDIUM') as 'HIGH' | 'MEDIUM' | 'LOW',
      status: (['NOT_STARTED', 'LEARNING', 'COMPLETED'].includes(b.status) ? b.status : 'NOT_STARTED') as 'NOT_STARTED' | 'LEARNING' | 'COMPLETED',
      progress: Math.max(0, Math.min(100, Number(b.progress) || 0)),
      targetDate: String(b.targetDate || ''),
      notes: String(b.notes || '').slice(0, 1000),
      createdAt: ts,
      updatedAt: ts,
    };
    const db = getCpDb();
    db.careerGoals.unshift(goal);
    saveCpDb(db);
    res.status(201).json(goal);
  });

  cp.patch('/growth/goals/:id', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const g = db.careerGoals.find((x) => x.id === req.params.id && x.userId === req.cpUser!.sub);
    if (!g) {
      res.status(404).json({ error: 'Goal not found.' });
      return;
    }
    const b = req.body ?? {};
    if (['NOT_STARTED', 'LEARNING', 'COMPLETED'].includes(b.status)) g.status = b.status;
    if (['HIGH', 'MEDIUM', 'LOW'].includes(b.priority)) g.priority = b.priority;
    if (b.progress !== undefined) g.progress = Math.max(0, Math.min(100, Number(b.progress) || 0));
    if (typeof b.notes === 'string') g.notes = b.notes.slice(0, 1000);
    g.updatedAt = new Date().toISOString();
    saveCpDb(db);
    res.json(g);
  });

  cp.delete('/growth/goals/:id', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const idx = db.careerGoals.findIndex((x) => x.id === req.params.id && x.userId === req.cpUser!.sub);
    if (idx === -1) {
      res.status(404).json({ error: 'Goal not found.' });
      return;
    }
    db.careerGoals.splice(idx, 1);
    saveCpDb(db);
    res.json({ success: true });
  });

  // --- Analytics (computed strictly from actual user DB records) ---
  cp.get('/analytics', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    const jobs = db.jobs.filter((j) => j.userId === uid);
    const apps = db.applications.filter((a) => a.userId === uid);

    const statusCounts: Record<CPApplicationStatus, number> = {
      SAVED: 0,
      PREPARED: 0,
      APPLIED: 0,
      ASSESSMENT: 0,
      INTERVIEW: 0,
      OFFERED: 0,
      REJECTED: 0,
    };
    const monthMap = new Map<string, number>();
    for (const a of apps) {
      statusCounts[a.status] = (statusCounts[a.status] || 0) + 1;
      const month = (a.appliedAt || a.createdAt).slice(0, 7);
      monthMap.set(month, (monthMap.get(month) || 0) + 1);
    }

    const buckets = [
      { bucket: '0–39%', min: 0, max: 39, count: 0 },
      { bucket: '40–59%', min: 40, max: 59, count: 0 },
      { bucket: '60–79%', min: 60, max: 79, count: 0 },
      { bucket: '80–100%', min: 80, max: 100, count: 0 },
    ];
    const sourceMap = new Map<string, { jobs: number; sum: number }>();
    for (const j of jobs) {
      const b = buckets.find((x) => j.match.score >= x.min && j.match.score <= x.max);
      if (b) b.count++;
      const s = sourceMap.get(j.externalSource) || { jobs: 0, sum: 0 };
      s.jobs++;
      s.sum += j.match.score;
      sourceMap.set(j.externalSource, s);
    }

    const appliedTotal = statusCounts.APPLIED + statusCounts.ASSESSMENT + statusCounts.INTERVIEW + statusCounts.OFFERED + statusCounts.REJECTED;
    const interviewTotal = statusCounts.INTERVIEW + statusCounts.OFFERED;
    const payload: CPAnalyticsData = {
      applicationsByStatus: Object.entries(statusCounts).map(([status, count]) => ({
        status: status as CPApplicationStatus,
        count,
      })),
      applicationsOverTime: [...monthMap.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, count]) => ({ month, count })),
      matchDistribution: buckets.map(({ bucket, count }) => ({ bucket, count })),
      sourcePerformance: [...sourceMap.entries()].map(([source, v]) => ({
        source,
        jobs: v.jobs,
        avgMatch: v.jobs ? Math.round(v.sum / v.jobs) : 0,
      })),
      conversionRates: {
        savedToApplied: apps.length ? Math.round((appliedTotal / apps.length) * 100) : 0,
        appliedToInterview: appliedTotal ? Math.round((interviewTotal / appliedTotal) * 100) : 0,
        interviewToOffer: interviewTotal ? Math.round((statusCounts.OFFERED / interviewTotal) * 100) : 0,
      },
    };
    res.json(payload);
  });

  // --- Integrations ---
  cp.get('/integrations', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    ensureUserDefaults(db, uid);
    saveCpDb(db);
    res.json(db.integrations.filter((i) => i.userId === uid));
  });

  cp.patch('/integrations/:provider', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    ensureUserDefaults(db, uid);
    const rec = db.integrations.find((i) => i.userId === uid && i.provider === req.params.provider);
    if (!rec) {
      res.status(404).json({ error: 'Integration not found.' });
      return;
    }
    if (!rec.supportedInCurrentEnv) {
      res.status(400).json({ error: `${rec.displayName} requires credentials on the standalone Java Spring Boot backend.` });
      return;
    }
    const action = req.body?.action;
    if (action === 'disconnect') {
      rec.connected = false;
      rec.configSlug = '';
      rec.statusLabel = 'Disconnected';
      appendAudit(db, uid, 'INTEGRATION_DISCONNECT', rec.provider, 'SUCCESS', `Disconnected ${rec.displayName}.`);
    } else {
      const slug = typeof req.body?.configSlug === 'string' ? req.body.configSlug.trim() : '';
      if (!cpIsValidAtsSlug(slug)) {
        res.status(400).json({ error: 'Provide a valid alphanumeric board slug.' });
        return;
      }
      rec.connected = true;
      rec.configSlug = slug;
      rec.statusLabel = `Connected (${slug})`;
      appendAudit(db, uid, 'INTEGRATION_CONNECT', rec.provider, 'SUCCESS', `Configured slug "${slug}".`);
    }
    saveCpDb(db);
    res.json(rec);
  });

  // --- Cover Letter Studio (strictly factual, grounded in real user profile/resume/job) ---
  cp.get('/cover-letters', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    res.json(
      db.coverLetters
        .filter((c) => c.userId === req.cpUser!.sub)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    );
  });

  cp.post('/cover-letters/draft', requireCpUser, (req: CPRequest, res) => {
    const started = Date.now();
    const db = getCpDb();
    const uid = req.cpUser!.sub;
    const user = db.users.find((u) => u.id === uid);
    if (!user) {
      res.status(401).json({ error: 'Account not found.' });
      return;
    }

    const b = req.body ?? {};
    const jobId = typeof b.jobId === 'string' && b.jobId ? b.jobId : null;
    const resumeVersionId = typeof b.resumeVersionId === 'string' && b.resumeVersionId ? b.resumeVersionId : null;
    const tone = (['PROFESSIONAL', 'CONCISE', 'ENTHUSIASTIC'].includes(b.tone)
      ? b.tone
      : 'PROFESSIONAL') as 'PROFESSIONAL' | 'CONCISE' | 'ENTHUSIASTIC';

    const job = jobId ? db.jobs.find((j) => j.id === jobId && j.userId === uid) : undefined;
    const resume = resumeVersionId
      ? db.resumes.find((r) => r.id === resumeVersionId && r.userId === uid)
      : db.resumes.find((r) => r.userId === uid && r.isMaster) || db.resumes.find((r) => r.userId === uid);

    const company = (typeof b.company === 'string' && b.company.trim()) || job?.company || 'the hiring team';
    const roleTitle = (typeof b.roleTitle === 'string' && b.roleTitle.trim()) || job?.title || 'Software Engineer';

    // Strictly intersect actual user/resume skills with job requirements — never invent skills
    const knownSkills = Array.from(
      new Set([...(user.profile.skills || []), ...(resume?.extractedSkills || [])].map((s) => s.trim()).filter(Boolean))
    );
    const knownLower = new Set(knownSkills.map((s) => s.toLowerCase()));
    const jobSkills = job ? [...job.requiredSkills, ...job.preferredSkills] : [];
    const matchedSkills = jobSkills.filter((s, idx, arr) => {
      const low = s.toLowerCase();
      return knownLower.has(low) && arr.findIndex((x) => x.toLowerCase() === low) === idx;
    });
    const highlightSkills = matchedSkills.length > 0 ? matchedSkills.slice(0, 6) : knownSkills.slice(0, 6);

    const opening =
      tone === 'CONCISE'
        ? `I am writing to apply for the ${roleTitle} position at ${company}.`
        : tone === 'ENTHUSIASTIC'
        ? `I am excited to submit my application for the ${roleTitle} role at ${company}.`
        : `I am pleased to apply for the ${roleTitle} position at ${company}.`;

    const backgroundParts: string[] = [];
    if (user.profile.headline) {
      backgroundParts.push(user.profile.headline);
    }
    if (user.profile.experienceYears > 0) {
      backgroundParts.push(`with ${user.profile.experienceYears} year(s) of stated experience`);
    }
    if (user.profile.education) {
      backgroundParts.push(`and education in ${user.profile.education}`);
    }

    const skillsLine =
      highlightSkills.length > 0
        ? `My verified background includes ${highlightSkills.join(', ')}.`
        : `Please add skills to your profile or upload a resume so I can tailor technical highlights without inventing qualifications.`;

    const expSnippet =
      resume?.extractedExperience?.length
        ? `Selected experience highlights from my resume include:\n- ${resume.extractedExperience.slice(0, 2).join('\n- ')}`
        : user.profile.bio
        ? user.profile.bio.slice(0, 420)
        : '';

    const links = [user.profile.portfolioUrl, user.profile.githubUrl, user.profile.linkedinUrl].filter(Boolean);
    const linksLine = links.length ? `Relevant links: ${links.join(' | ')}` : '';

    const content = [
      `Dear ${company} Hiring Team,`,
      '',
      `${opening}${backgroundParts.length ? ` As ${backgroundParts.join(' ')}, I would welcome the opportunity to contribute to your engineering team.` : ''}`,
      '',
      skillsLine,
      ...(expSnippet ? ['', expSnippet] : []),
      ...(job && job.match.missingSkills.length > 0
        ? [
            '',
            `Note for review (not claimed in this letter): this posting also mentions ${job.match.missingSkills.slice(0, 4).join(', ')}.`,
          ]
        : []),
      '',
      tone === 'CONCISE'
        ? 'Thank you for your time and consideration. I look forward to hearing from you.'
        : 'Thank you for reviewing my application. I would appreciate the opportunity to discuss how my background aligns with this role.',
      ...(linksLine ? ['', linksLine] : []),
      '',
      'Sincerely,',
      user.fullName,
      user.email,
    ].join('\n');

    const ts = new Date().toISOString();
    const record = {
      id: cpId('cl'),
      userId: uid,
      jobId: job?.id || null,
      resumeVersionId: resume?.id || null,
      title: `${roleTitle} — ${company}`.slice(0, 180),
      company: company.slice(0, 160),
      roleTitle: roleTitle.slice(0, 160),
      tone,
      content,
      reviewStatus: 'DRAFT' as const,
      usedSkills: highlightSkills,
      createdAt: ts,
      updatedAt: ts,
    };

    db.coverLetters.unshift(record);
    appendAgentLog(
      db,
      uid,
      'resume_agent',
      'COMPLETED',
      `Drafted factual cover letter for ${roleTitle} at ${company} (${highlightSkills.length} verified skill(s) referenced).`,
      Date.now() - started
    );
    appendAudit(db, uid, 'COVER_LETTER_DRAFT', record.id, 'SUCCESS', `Created draft for ${company}.`);
    saveCpDb(db);
    res.status(201).json(record);
  });

  cp.patch('/cover-letters/:id', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const rec = db.coverLetters.find((c) => c.id === req.params.id && c.userId === req.cpUser!.sub);
    if (!rec) {
      res.status(404).json({ error: 'Cover letter not found.' });
      return;
    }
    const b = req.body ?? {};
    if (typeof b.title === 'string' && b.title.trim()) rec.title = b.title.trim().slice(0, 180);
    if (typeof b.content === 'string') rec.content = b.content.slice(0, 12000);
    if (['DRAFT', 'REVIEWED', 'APPROVED'].includes(b.reviewStatus)) rec.reviewStatus = b.reviewStatus;
    rec.updatedAt = new Date().toISOString();
    saveCpDb(db);
    res.json(rec);
  });

  cp.delete('/cover-letters/:id', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    const idx = db.coverLetters.findIndex((c) => c.id === req.params.id && c.userId === req.cpUser!.sub);
    if (idx === -1) {
      res.status(404).json({ error: 'Cover letter not found.' });
      return;
    }
    db.coverLetters.splice(idx, 1);
    saveCpDb(db);
    res.json({ success: true });
  });

  // --- Master Orchestrator AI Assistant (strictly grounded in real DB state) ---
  cp.get('/assistant/history', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    res.json(
      db.assistantMessages
        .filter((m) => m.userId === req.cpUser!.sub)
        .slice(-50)
    );
  });

  cp.delete('/assistant/history', requireCpUser, (req: CPRequest, res) => {
    const db = getCpDb();
    db.assistantMessages = db.assistantMessages.filter((m) => m.userId !== req.cpUser!.sub);
    saveCpDb(db);
    res.json({ success: true });
  });

  cp.post('/assistant/ask', requireCpUser, (req: CPRequest, res) => {
    const started = Date.now();
    const prompt = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!prompt || prompt.length > 2000) {
      res.status(400).json({ error: 'Please enter a message (1–2000 characters).' });
      return;
    }

    const db = getCpDb();
    const uid = req.cpUser!.sub;
    const user = db.users.find((u) => u.id === uid);
    const jobs = db.jobs.filter((j) => j.userId === uid);
    const apps = db.applications.filter((a) => a.userId === uid);
    const approvals = db.approvals.filter((a) => a.userId === uid && a.status === 'PENDING');
    const interviews = db.interviews.filter((i) => i.userId === uid && i.status === 'SCHEDULED');
    const resumes = db.resumes.filter((r) => r.userId === uid);
    const coverLetters = db.coverLetters.filter((c) => c.userId === uid);
    const lower = prompt.toLowerCase();

    let agentId: 'orchestrator' | 'job_matching' | 'career_growth' | 'tracking_agent' | 'interview_agent' | 'resume_agent' = 'orchestrator';
    let agentName = 'Master Orchestrator Agent';
    let relatedPath = '/careerpilot';
    let reply = '';

    if (lower.includes('skill') || lower.includes('gap') || lower.includes('learn') || lower.includes('roadmap')) {
      agentId = 'career_growth';
      agentName = 'Career Growth Agent';
      relatedPath = '/careerpilot/growth';
      const userSkillsLower = new Set((user?.profile.skills || []).map((s) => s.toLowerCase()));
      const missingCounts = new Map<string, number>();
      for (const j of jobs) {
        for (const s of [...j.requiredSkills, ...j.preferredSkills]) {
          if (!userSkillsLower.has(s.toLowerCase())) {
            missingCounts.set(s, (missingCounts.get(s) || 0) + 1);
          }
        }
      }
      const topMissing = [...missingCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
      reply = jobs.length === 0
        ? 'No jobs are imported yet, so I cannot compute skill gaps without real postings. Import jobs or connect a Greenhouse/Lever feed in Integrations first.'
        : topMissing.length === 0
        ? `Across ${jobs.length} tracked job(s), your listed skills cover every extracted requirement.`
        : `Across ${jobs.length} tracked job(s), your most frequently missing skills are:\n` +
          topMissing.map(([skill, count]) => `- ${skill} (requested in ${count} posting${count === 1 ? '' : 's'})`).join('\n') +
          `\n\nYou can track these as learning goals inside Career Growth.`;
    } else if (lower.includes('match') || lower.includes('recommend') || lower.includes('top job') || lower.includes('best job')) {
      agentId = 'job_matching';
      agentName = 'Job Matching Agent';
      relatedPath = '/careerpilot/jobs';
      const topJobs = [...jobs].sort((a, b) => b.match.score - a.match.score).slice(0, 5);
      reply = topJobs.length === 0
        ? 'You currently have 0 discovered jobs. Add jobs manually or sync a Greenhouse/Lever board under Find Jobs.'
        : `Top matched opportunities based on your real profile (${user?.profile.skills.length || 0} skills):\n` +
          topJobs.map((j) => `- ${j.title} at ${j.company} — ${j.match.score}% match (${j.location || 'Location unspecified'})`).join('\n');
    } else if (lower.includes('application') || lower.includes('status') || lower.includes('approval') || lower.includes('pending')) {
      agentId = 'tracking_agent';
      agentName = 'Tracking Agent';
      relatedPath = approvals.length > 0 ? '/careerpilot/automation' : '/careerpilot/applications';
      const byStatus = apps.reduce<Record<string, number>>((acc, a) => {
        acc[a.status] = (acc[a.status] || 0) + 1;
        return acc;
      }, {});
      reply =
        `Applications tracked: ${apps.length}\n` +
        (Object.keys(byStatus).length
          ? Object.entries(byStatus).map(([k, v]) => `- ${k}: ${v}`).join('\n')
          : '- No applications started yet.') +
        `\nPending approval requests: ${approvals.length}` +
        (approvals.length ? ' — review them in Automation Center before any submission.' : '.');
    } else if (lower.includes('interview') || lower.includes('prep')) {
      agentId = 'interview_agent';
      agentName = 'Interview Agent';
      relatedPath = '/careerpilot/interviews';
      reply = interviews.length === 0
        ? 'No scheduled interviews found. Once you add an interview in Interview Hub, I can summarize upcoming rounds and prep notes.'
        : `You have ${interviews.length} upcoming interview(s):\n` +
          interviews.slice(0, 4).map((i) => `- ${i.role} at ${i.company} (${i.round}) — ${i.scheduledAt.slice(0, 16).replace('T', ' ')}`).join('\n');
    } else if (lower.includes('resume') || lower.includes('cover letter') || lower.includes('ats')) {
      agentId = 'resume_agent';
      agentName = 'Resume Agent';
      relatedPath = lower.includes('cover') ? '/careerpilot/cover-letters' : '/careerpilot/resumes';
      reply =
        `Uploaded resume versions: ${resumes.length}\nCover letter drafts: ${coverLetters.length}\n\n` +
        'All generated drafts strictly reference skills and experience present in your real profile/resume and require your review before use.';
    } else {
      reply =
        `Here is your current live workspace summary (deterministic engine — no fabricated data):\n` +
        `- Tracked jobs: ${jobs.length}\n` +
        `- Applications: ${apps.length} (${approvals.length} pending approval)\n` +
        `- Resumes: ${resumes.length} | Cover letters: ${coverLetters.length}\n` +
        `- Scheduled interviews: ${interviews.length}\n\n` +
        'Ask me about: "top job matches", "skill gaps", "application status", "upcoming interviews", or "resume & cover letters".';
    }

    const ts = new Date().toISOString();
    const userMsg = {
      id: cpId('msg'),
      userId: uid,
      role: 'USER' as const,
      content: prompt,
      createdAt: ts,
    };
    const botMsg = {
      id: cpId('msg'),
      userId: uid,
      role: 'ASSISTANT' as const,
      content: reply,
      agentId,
      agentName,
      relatedPath,
      createdAt: new Date().toISOString(),
    };
    db.assistantMessages.push(userMsg, botMsg);
    if (db.assistantMessages.length > 200) {
      db.assistantMessages = db.assistantMessages.slice(-200);
    }
    appendAgentLog(
      db,
      uid,
      agentId,
      'COMPLETED',
      `Responded to assistant prompt routed to ${agentName}.`,
      Date.now() - started
    );
    saveCpDb(db);
    res.json({ userMessage: userMsg, assistantMessage: botMsg });
  });

  app.use('/api/careerpilot', cp);
}
