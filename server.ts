import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { generateId, getDb, saveDb, sortByOrder } from './server/db.ts';
import {
  ACCESS_TTL_SEC,
  checkLoginRateLimit,
  clearFailedLogins,
  hashPassword,
  isValidSafeUrl,
  recordFailedLogin,
  REFRESH_TTL_SEC,
  signToken,
  verifyPassword,
  verifyToken,
  type JwtPayload,
} from './server/security.ts';
import {
  clampSyncInterval,
  isValidLeetCodeUsername,
  normalizeLeetCodeUsername,
  startLeetCodeScheduler,
  synchronizeLeetCodeProfile,
} from './server/leetcodeService.ts';
import { registerContentRoutes } from './server/contentRoutes.ts';
import { registerCareerPilotRoutes } from './server/careerPilotRoutes.ts';
import { registerCareerPilotAdminRoutes } from './server/careerPilotAdminRoutes.ts';
import {
  ANIMATION_SECTION_KEYS,
  buildPresetSettings,
  normalizeAnimationSettings,
  VALID_ANIMATION_TYPES,
  VALID_INTENSITIES,
  VALID_PRESETS,
  VALID_TRIGGERS,
} from './src/data/animationDefaults.ts';
import type {
  AchievementItem,
  CertificationItem,
  EducationItem,
  ExperienceItem,
  FileMetadata,
  GithubActivityResponse,
  GithubRepo,
  LeetCodeProfile,
  PortfolioPayload,
  ProjectItem,
  PublicLeetCodeProfile,
  ResumeRecord,
  SkillItem,
  SoftSkillItem,
  SocialLinkItem,
} from './src/types/portfolio.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Trust reverse proxy headers cleanly for rate-limit IP identification
app.set('trust proxy', 1);

app.use(express.json({ limit: '2mb' }));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.path.startsWith('/api')) {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});

// Configurable CORS for separated deployments
const allowedOrigins = (process.env.CORS_ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
  }
  next();
});

// Upload storage (validated MIME types & max 15MB matching Spring multipart config)
const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOADS_DIR));

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_DOC_MIME = new Set(['application/pdf']);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
      const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.pdf'].includes(ext) ? ext : '';
      cb(null, `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${safeExt}`);
    },
  }),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIME.has(file.mimetype) || ALLOWED_DOC_MIME.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WebP, GIF images and PDF documents are allowed.'));
    }
  },
});

interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = auth.slice(7).trim();
  const payload = verifyToken(token, 'access');
  if (!payload || payload.role !== 'ADMIN') {
    res.status(401).json({ error: 'Invalid or expired access token.' });
    return;
  }
  req.user = payload;
  next();
}

function toPublicLeetCodeProfile(lc: LeetCodeProfile): PublicLeetCodeProfile | null {
  if (!lc || !lc.enabled) return null;
  return {
    username: lc.username,
    profileUrl: lc.profileUrl,
    totalSolved: lc.totalSolved,
    easySolved: lc.easySolved,
    mediumSolved: lc.mediumSolved,
    hardSolved: lc.hardSolved,
    contestRating: lc.contestRating,
    globalRanking: lc.globalRanking,
    topPercentage: lc.topPercentage,
    attendedContests: lc.attendedContests,
    maxStreak: lc.maxStreak,
    activeDays: lc.activeDays,
    reputation: lc.reputation,
    lastSyncedAt: lc.lastSyncedAt,
    updatedAt: lc.updatedAt,
  };
}

function buildPublicPayload(): PortfolioPayload {
  const db = getDb();
  const activeResume =
    db.resumes.find((r) => r.isActive && r.published) ||
    db.resumes.find((r) => r.published) ||
    null;

  return {
    profile: {
      ...db.profile,
      resumeUrl: activeResume ? activeResume.fileUrl : db.profile.resumeUrl,
      resumeUpdatedAt: activeResume ? activeResume.uploadDate : db.profile.resumeUpdatedAt,
    },
    activeResume,
    experiences: sortByOrder(db.experiences.filter((x) => x.published)),
    education: sortByOrder(db.education.filter((x) => x.published)),
    projects: sortByOrder(db.projects.filter((x) => x.published)),
    skills: sortByOrder(db.skills.filter((x) => x.published)),
    softSkills: sortByOrder(db.softSkills.filter((x) => x.published)),
    certifications: sortByOrder(db.certifications.filter((x) => x.published)),
    achievements: sortByOrder(db.achievements.filter((x) => x.published)),
    socialLinks: sortByOrder(db.socialLinks.filter((x) => x.published)),
    leetcodeProfile: toPublicLeetCodeProfile(db.leetcodeProfile),
    animationSettings: db.animationSettings,
    settings: db.settings,
  };
}

// ---------- Health ----------
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'vinay-portfolio-api', timestamp: new Date().toISOString() });
});

// ---------- Public Portfolio Read-Only Endpoints ----------
app.get('/api/public/portfolio', (_req, res) => {
  res.json(buildPublicPayload());
});

app.get('/api/public/profile', (_req, res) => {
  res.json(buildPublicPayload().profile);
});

app.get('/api/public/resume', (_req, res) => {
  res.json(buildPublicPayload().activeResume);
});

app.get('/api/public/experiences', (_req, res) => {
  res.json(buildPublicPayload().experiences);
});

app.get('/api/public/education', (_req, res) => {
  res.json(buildPublicPayload().education);
});

app.get('/api/public/projects', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  const list = buildPublicPayload().projects;
  if (category && category !== 'All Projects') {
    res.json(
      list.filter(
        (p) =>
          p.category.toLowerCase() === category.toLowerCase() ||
          p.technologies.some((t) => t.toLowerCase() === category.toLowerCase())
      )
    );
    return;
  }
  res.json(list);
});

app.get('/api/public/projects/:id', (req, res) => {
  const found = buildPublicPayload().projects.find((p) => p.id === req.params.id);
  if (!found) {
    res.status(404).json({ error: 'Published project not found.' });
    return;
  }
  res.json(found);
});

app.get('/api/public/skills', (_req, res) => {
  res.json(buildPublicPayload().skills);
});

app.get('/api/public/soft-skills', (_req, res) => {
  res.json(buildPublicPayload().softSkills);
});

app.get('/api/public/certifications', (_req, res) => {
  res.json(buildPublicPayload().certifications);
});

app.get('/api/public/achievements', (_req, res) => {
  res.json(buildPublicPayload().achievements);
});

app.get('/api/public/social-links', (_req, res) => {
  res.json(buildPublicPayload().socialLinks);
});

app.get('/api/public/settings', (_req, res) => {
  res.json(buildPublicPayload().settings);
});

app.get('/api/public/leetcode', (_req, res) => {
  const db = getDb();
  const publicProfile = toPublicLeetCodeProfile(db.leetcodeProfile);
  res.json({
    enabled: Boolean(publicProfile),
    profile: publicProfile,
  });
});

app.get('/api/public/animation-settings', (_req, res) => {
  res.json(getDb().animationSettings);
});

// OpenAPI 3.0 specification describing public & protected endpoints
app.get('/api/docs/openapi.json', (_req, res) => {
  res.json({
    openapi: '3.0.3',
    info: {
      title: 'Vinay Kumar Portfolio API',
      version: '2.0.0',
      description: 'Dynamic portfolio API including LeetCode integration and admin management.',
    },
    paths: {
      '/api/public/leetcode': {
        get: {
          tags: ['LeetCode (Public)'],
          summary: 'Get enabled public LeetCode profile statistics',
          responses: { '200': { description: 'Public LeetCode profile or null when disabled' } },
        },
      },
      '/api/admin/leetcode': {
        get: {
          tags: ['LeetCode (Admin)'],
          summary: 'Get full LeetCode profile and sync history',
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'LeetCode profile + syncHistory' }, '401': { description: 'Unauthorized' } },
        },
        put: {
          tags: ['LeetCode (Admin)'],
          summary: 'Create or update LeetCode profile, stats, visibility, and auto-sync settings',
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Updated LeetCode profile' }, '400': { description: 'Validation error' } },
        },
      },
      '/api/admin/leetcode/sync': {
        post: {
          tags: ['LeetCode (Admin)'],
          summary: 'Manually trigger live sync from LeetCode GraphQL API',
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Sync result and updated profile' }, '401': { description: 'Unauthorized' } },
        },
      },
      '/api/admin/leetcode/visibility': {
        patch: {
          tags: ['LeetCode (Admin)'],
          summary: 'Enable or disable public visibility of the LeetCode section',
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Updated profile' }, '401': { description: 'Unauthorized' } },
        },
      },
      '/api/admin/leetcode/history': {
        delete: {
          tags: ['LeetCode (Admin)'],
          summary: 'Clear LeetCode synchronization log history',
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'History cleared' }, '401': { description: 'Unauthorized' } },
        },
      },
      '/api/public/animation-settings': {
        get: {
          tags: ['Animations (Public)'],
          summary: 'Get active animation settings',
          responses: { '200': { description: 'Animation settings configuration' } },
        },
      },
      '/api/admin/animation-settings': {
        get: {
          tags: ['Animations (Admin)'],
          summary: 'Get animation settings for admin editor',
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Animation settings' }, '401': { description: 'Unauthorized' } },
        },
        put: {
          tags: ['Animations (Admin)'],
          summary: 'Validate and save animation settings',
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Saved animation settings' }, '400': { description: 'Validation error' } },
        },
      },
      '/api/admin/animation-settings/global': {
        patch: {
          tags: ['Animations (Admin)'],
          summary: 'Update global animation toggle flags',
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Updated animation settings' }, '401': { description: 'Unauthorized' } },
        },
      },
      '/api/admin/animation-settings/reset': {
        post: {
          tags: ['Animations (Admin)'],
          summary: 'Reset animation settings to Professional preset defaults',
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Reset animation settings' }, '401': { description: 'Unauthorized' } },
        },
      },
    },
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
    },
  });
});

// Live GitHub Activity Proxy with 15-minute cache and graceful honest fallback
let githubCache: { username: string; expiresAt: number; payload: GithubActivityResponse } | null = null;

app.get('/api/public/github', async (_req, res) => {
  const db = getDb();
  const username = (db.settings.githubUsername || 'vi362').replace(/[^a-zA-Z0-9-]/g, '');
  if (githubCache && githubCache.username === username && githubCache.expiresAt > Date.now()) {
    res.json(githubCache.payload);
    return;
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'vinay-kumar-portfolio',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const [userResp, reposResp] = await Promise.all([
      fetch(`https://api.github.com/users/${username}`, { headers, signal: controller.signal }),
      fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=12`, {
        headers,
        signal: controller.signal,
      }),
    ]);
    clearTimeout(timer);

    if (!userResp.ok || !reposResp.ok) {
      throw new Error(`GitHub API responded with ${userResp.status}/${reposResp.status}`);
    }

    const userJson = (await userResp.json()) as NonNullable<GithubActivityResponse['profile']>;
    const reposJson = (await reposResp.json()) as GithubRepo[];

    const payload: GithubActivityResponse = {
      available: true,
      source: 'live',
      profile: {
        login: userJson.login,
        html_url: userJson.html_url,
        name: userJson.name,
        bio: userJson.bio,
        avatar_url: userJson.avatar_url,
        public_repos: userJson.public_repos,
        followers: userJson.followers,
        following: userJson.following,
        location: userJson.location,
      },
      repos: reposJson.filter((r) => !r.fork).slice(0, 6),
      fetchedAt: new Date().toISOString(),
    };
    githubCache = { username, expiresAt: Date.now() + 15 * 60 * 1000, payload };
    res.json(payload);
  } catch {
    const fallback: GithubActivityResponse = {
      available: false,
      source: 'fallback',
      message: 'Live GitHub metrics are temporarily unavailable from this environment. Visit the profile directly on GitHub.',
      profile: null,
      repos: [],
      fetchedAt: new Date().toISOString(),
    };
    githubCache = { username, expiresAt: Date.now() + 2 * 60 * 1000, payload: fallback };
    res.json(fallback);
  }
});

// Public Contact Submission (persisted so Admin can review messages)
app.post('/api/public/contact', (req, res) => {
  const { name, email, subject, message } = req.body ?? {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim() : '';
  const cleanSubject = typeof subject === 'string' ? subject.trim() : '';
  const cleanMessage = typeof message === 'string' ? message.trim() : '';

  if (cleanName.length < 2 || cleanName.length > 120) {
    res.status(400).json({ error: 'Please provide a valid name (2–120 characters).' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  if (cleanSubject.length < 2 || cleanSubject.length > 160) {
    res.status(400).json({ error: 'Please provide a subject (2–160 characters).' });
    return;
  }
  if (cleanMessage.length < 10 || cleanMessage.length > 3000) {
    res.status(400).json({ error: 'Please enter a message (10–3000 characters).' });
    return;
  }

  const db = getDb();
  const entry = {
    id: generateId('msg'),
    name: cleanName,
    email: cleanEmail,
    subject: cleanSubject,
    message: cleanMessage,
    read: false,
    createdAt: new Date().toISOString(),
  };
  db.messages.unshift(entry);
  saveDb(db);
  res.status(201).json({ success: true, id: entry.id, message: 'Your message has been saved and delivered to the owner inbox.' });
});

// ---------- Authentication Endpoints ----------
app.get('/api/auth/setup-status', (_req, res) => {
  const db = getDb();
  res.json({
    initialized: db.adminUsers.length > 0,
    suggestedEmail: db.profile.email || 'kvinay7221@gmail.com',
  });
});

app.post('/api/auth/setup', (req, res) => {
  const db = getDb();
  if (db.adminUsers.length > 0) {
    res.status(403).json({ error: 'Admin account is already initialized.' });
    return;
  }
  const { email, password, displayName } = req.body ?? {};
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanPassword = typeof password === 'string' ? password : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Valid owner email is required.' });
    return;
  }
  if (cleanPassword.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }

  const ts = new Date().toISOString();
  const user = {
    id: generateId('admin'),
    email: cleanEmail,
    displayName: typeof displayName === 'string' && displayName.trim() ? displayName.trim() : db.profile.fullName,
    role: 'ADMIN' as const,
    passwordHash: hashPassword(cleanPassword),
    createdAt: ts,
    updatedAt: ts,
  };
  db.adminUsers.push(user);

  const access = signToken({ sub: user.id, email: user.email, role: 'ADMIN', type: 'access' }, ACCESS_TTL_SEC);
  const refresh = signToken({ sub: user.id, email: user.email, role: 'ADMIN', type: 'refresh' }, REFRESH_TTL_SEC);
  db.refreshTokens.push({
    tokenId: refresh.jti,
    userId: user.id,
    expiresAt: new Date(refresh.exp * 1000).toISOString(),
    revoked: false,
    createdAt: ts,
  });
  saveDb(db);

  res.status(201).json({
    accessToken: access.token,
    refreshToken: refresh.token,
    user: { id: user.id, email: user.email, displayName: user.displayName, role: user.role },
  });
});

app.post('/api/auth/login', (req, res) => {
  const clientIp = req.ip || 'unknown';
  const rate = checkLoginRateLimit(clientIp);
  if (!rate.allowed) {
    res.status(429).json({
      error: `Too many failed sign-in attempts. Please wait ${rate.retryAfterSec} seconds and try again.`,
    });
    return;
  }

  const { email, password } = req.body ?? {};
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanPassword = typeof password === 'string' ? password : '';
  const db = getDb();
  const user = db.adminUsers.find((u) => u.email.toLowerCase() === cleanEmail);

  // Generic error message prevents account enumeration
  if (!user || !verifyPassword(cleanPassword, user.passwordHash)) {
    recordFailedLogin(clientIp);
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  clearFailedLogins(clientIp);
  const access = signToken({ sub: user.id, email: user.email, role: 'ADMIN', type: 'access' }, ACCESS_TTL_SEC);
  const refresh = signToken({ sub: user.id, email: user.email, role: 'ADMIN', type: 'refresh' }, REFRESH_TTL_SEC);
  db.refreshTokens.push({
    tokenId: refresh.jti,
    userId: user.id,
    expiresAt: new Date(refresh.exp * 1000).toISOString(),
    revoked: false,
    createdAt: new Date().toISOString(),
  });
  saveDb(db);

  res.json({
    accessToken: access.token,
    refreshToken: refresh.token,
    user: { id: user.id, email: user.email, displayName: user.displayName, role: user.role },
  });
});

app.post('/api/auth/refresh', (req, res) => {
  const { refreshToken } = req.body ?? {};
  if (typeof refreshToken !== 'string') {
    res.status(401).json({ error: 'Refresh token missing.' });
    return;
  }
  const payload = verifyToken(refreshToken, 'refresh');
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired refresh token.' });
    return;
  }
  const db = getDb();
  const stored = db.refreshTokens.find((t) => t.tokenId === payload.jti && !t.revoked);
  if (!stored) {
    res.status(401).json({ error: 'Refresh session revoked.' });
    return;
  }
  const user = db.adminUsers.find((u) => u.id === payload.sub);
  if (!user) {
    res.status(401).json({ error: 'Account unavailable.' });
    return;
  }
  // Rotate refresh token
  stored.revoked = true;
  const access = signToken({ sub: user.id, email: user.email, role: 'ADMIN', type: 'access' }, ACCESS_TTL_SEC);
  const nextRefresh = signToken({ sub: user.id, email: user.email, role: 'ADMIN', type: 'refresh' }, REFRESH_TTL_SEC);
  db.refreshTokens.push({
    tokenId: nextRefresh.jti,
    userId: user.id,
    expiresAt: new Date(nextRefresh.exp * 1000).toISOString(),
    revoked: false,
    createdAt: new Date().toISOString(),
  });
  saveDb(db);
  res.json({ accessToken: access.token, refreshToken: nextRefresh.token });
});

app.post('/api/auth/logout', (req, res) => {
  const { refreshToken } = req.body ?? {};
  if (typeof refreshToken === 'string') {
    const payload = verifyToken(refreshToken, 'refresh');
    if (payload) {
      const db = getDb();
      const stored = db.refreshTokens.find((t) => t.tokenId === payload.jti);
      if (stored) {
        stored.revoked = true;
        saveDb(db);
      }
    }
  }
  res.json({ success: true });
});

app.get('/api/auth/me', requireAdmin, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const user = db.adminUsers.find((u) => u.id === req.user?.sub);
  if (!user) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }
  res.json({ id: user.id, email: user.email, displayName: user.displayName, role: user.role });
});

app.post('/api/auth/change-password', requireAdmin, (req: AuthenticatedRequest, res) => {
  const { currentPassword, newPassword } = req.body ?? {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 8) {
    res.status(400).json({ error: 'Current password and a new password (min 8 chars) are required.' });
    return;
  }
  const db = getDb();
  const user = db.adminUsers.find((u) => u.id === req.user?.sub);
  if (!user || !verifyPassword(currentPassword, user.passwordHash)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  user.passwordHash = hashPassword(newPassword);
  user.updatedAt = new Date().toISOString();
  // Revoke all active refresh sessions
  db.refreshTokens.forEach((t) => {
    if (t.userId === user.id) t.revoked = true;
  });
  saveDb(db);
  res.json({ success: true, message: 'Password updated successfully.' });
});

// ---------- Protected Admin Endpoints ----------
app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
  const db = getDb();
  const all = [
    ...db.projects.map((x) => ({ id: x.id, module: 'Projects', title: x.title, published: x.published, updatedAt: x.updatedAt })),
    ...db.experiences.map((x) => ({ id: x.id, module: 'Experience', title: `${x.jobTitle} · ${x.companyName}`, published: x.published, updatedAt: x.updatedAt })),
    ...db.education.map((x) => ({ id: x.id, module: 'Education', title: x.degree, published: x.published, updatedAt: x.updatedAt })),
    ...db.certifications.map((x) => ({ id: x.id, module: 'Certificates', title: x.title, published: x.published, updatedAt: x.updatedAt })),
    ...db.achievements.map((x) => ({ id: x.id, module: 'Achievements', title: x.title, published: x.published, updatedAt: x.updatedAt })),
    ...db.skills.map((x) => ({ id: x.id, module: 'Skills', title: x.name, published: x.published, updatedAt: x.updatedAt })),
  ];

  const publishedCount = all.filter((x) => x.published).length;
  const draftCount = all.length - publishedCount;
  const recentUpdates = [...all]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 8)
    .map((x) => ({
      id: x.id,
      module: x.module,
      title: x.title,
      status: x.published ? ('PUBLISHED' as const) : ('DRAFT' as const),
      updatedAt: x.updatedAt,
    }));

  res.json({
    totals: {
      projects: db.projects.length,
      experiences: db.experiences.length,
      education: db.education.length,
      certifications: db.certifications.length,
      achievements: db.achievements.length,
      skills: db.skills.length,
      softSkills: db.softSkills.length,
      socialLinks: db.socialLinks.length,
      resumes: db.resumes.length,
      messages: db.messages.length,
      unreadMessages: db.messages.filter((m) => !m.read).length,
    },
    publishedCount,
    draftCount,
    recentUpdates,
  });
});

// Generic file upload endpoint
app.post('/api/admin/upload', requireAdmin, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      res.status(400).json({ error: err.message || 'File upload failed.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'No file selected.' });
      return;
    }
    const category = (['profile', 'cover', 'resume', 'project', 'certificate', 'achievement', 'general'].includes(
      String(req.body?.category)
    )
      ? String(req.body.category)
      : 'general') as FileMetadata['category'];

    const url = `/uploads/${req.file.filename}`;
    const db = getDb();
    const meta: FileMetadata = {
      id: generateId('file'),
      originalName: req.file.originalname,
      storedName: req.file.filename,
      url,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      category,
      createdAt: new Date().toISOString(),
    };
    db.files.unshift(meta);
    saveDb(db);
    res.status(201).json(meta);
  });
});

// Profile
app.get('/api/admin/profile', requireAdmin, (_req, res) => {
  res.json(getDb().profile);
});

app.put('/api/admin/profile', requireAdmin, (req, res) => {
  const db = getDb();
  const body = req.body ?? {};
  const urlFields = ['linkedinUrl', 'githubUrl', 'portfolioUrl', 'profileImageUrl', 'coverImageUrl', 'resumeUrl'];
  for (const field of urlFields) {
    if (typeof body[field] === 'string' && !isValidSafeUrl(body[field])) {
      res.status(400).json({ error: `Invalid URL provided for ${field}.` });
      return;
    }
  }
  db.profile = {
    ...db.profile,
    fullName: typeof body.fullName === 'string' ? body.fullName.trim() : db.profile.fullName,
    professionalTitle: typeof body.professionalTitle === 'string' ? body.professionalTitle.trim() : db.profile.professionalTitle,
    stackHeadline: typeof body.stackHeadline === 'string' ? body.stackHeadline.trim() : db.profile.stackHeadline,
    heroHeadline: typeof body.heroHeadline === 'string' ? body.heroHeadline.trim() : db.profile.heroHeadline,
    shortIntro: typeof body.shortIntro === 'string' ? body.shortIntro.trim() : db.profile.shortIntro,
    aboutSubtitle:
      typeof body.aboutSubtitle === 'string'
        ? body.aboutSubtitle.trim()
        : (db.profile.aboutSubtitle ?? 'Computer Science & Engineering'),
    aboutMe: typeof body.aboutMe === 'string' ? body.aboutMe.trim() : db.profile.aboutMe,
    detailedBio: typeof body.detailedBio === 'string' ? body.detailedBio.trim() : db.profile.detailedBio,
    email: typeof body.email === 'string' ? body.email.trim() : db.profile.email,
    phone: typeof body.phone === 'string' ? body.phone.trim() : db.profile.phone,
    location: typeof body.location === 'string' ? body.location.trim() : db.profile.location,
    linkedinUrl: typeof body.linkedinUrl === 'string' ? body.linkedinUrl.trim() : db.profile.linkedinUrl,
    githubUrl: typeof body.githubUrl === 'string' ? body.githubUrl.trim() : db.profile.githubUrl,
    portfolioUrl: typeof body.portfolioUrl === 'string' ? body.portfolioUrl.trim() : db.profile.portfolioUrl,
    profileImageUrl: typeof body.profileImageUrl === 'string' ? body.profileImageUrl.trim() : db.profile.profileImageUrl,
    coverImageUrl: typeof body.coverImageUrl === 'string' ? body.coverImageUrl.trim() : db.profile.coverImageUrl,
    availabilityStatus: typeof body.availabilityStatus === 'string' ? body.availabilityStatus.trim() : db.profile.availabilityStatus,
    resumeUrl: typeof body.resumeUrl === 'string' ? body.resumeUrl.trim() : db.profile.resumeUrl,
    resumeUpdatedAt: typeof body.resumeUpdatedAt === 'string' ? body.resumeUpdatedAt.trim() : db.profile.resumeUpdatedAt,
    updatedAt: new Date().toISOString(),
  };
  saveDb(db);
  res.json(db.profile);
});

app.delete('/api/admin/profile/image', requireAdmin, (req, res) => {
  const db = getDb();
  const target = req.query.kind === 'cover' ? 'coverImageUrl' : 'profileImageUrl';
  db.profile[target] = '';
  db.profile.updatedAt = new Date().toISOString();
  saveDb(db);
  res.json(db.profile);
});

// Resumes
app.get('/api/admin/resumes', requireAdmin, (_req, res) => {
  res.json([...getDb().resumes].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
});

app.post('/api/admin/resumes', requireAdmin, (req, res) => {
  const body = req.body ?? {};
  if (!body.title || !body.fileUrl || !isValidSafeUrl(body.fileUrl)) {
    res.status(400).json({ error: 'Valid resume title and URL are required.' });
    return;
  }
  const db = getDb();
  const ts = new Date().toISOString();
  const makeActive = Boolean(body.isActive);
  if (makeActive) {
    db.resumes.forEach((r) => (r.isActive = false));
  }
  const record: ResumeRecord = {
    id: generateId('res'),
    title: String(body.title).trim(),
    fileUrl: String(body.fileUrl).trim(),
    sourceType: body.sourceType === 'UPLOAD' ? 'UPLOAD' : 'EXTERNAL_LINK',
    fileName: String(body.fileName || 'resume.pdf'),
    fileSizeBytes: Number(body.fileSizeBytes) || 0,
    uploadDate: String(body.uploadDate || ts.slice(0, 10)),
    isActive: makeActive || db.resumes.length === 0,
    published: body.published !== false,
    notes: String(body.notes || ''),
    createdAt: ts,
    updatedAt: ts,
  };
  db.resumes.unshift(record);
  if (record.isActive) {
    db.profile.resumeUrl = record.fileUrl;
    db.profile.resumeUpdatedAt = record.uploadDate;
    db.profile.updatedAt = ts;
  }
  saveDb(db);
  res.status(201).json(record);
});

app.put('/api/admin/resumes/:id/activate', requireAdmin, (req, res) => {
  const db = getDb();
  const target = db.resumes.find((r) => r.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'Resume not found.' });
    return;
  }
  const ts = new Date().toISOString();
  db.resumes.forEach((r) => (r.isActive = r.id === target.id));
  target.published = true;
  target.updatedAt = ts;
  db.profile.resumeUrl = target.fileUrl;
  db.profile.resumeUpdatedAt = target.uploadDate;
  db.profile.updatedAt = ts;
  saveDb(db);
  res.json(target);
});

app.delete('/api/admin/resumes/:id', requireAdmin, (req, res) => {
  const db = getDb();
  const idx = db.resumes.findIndex((r) => r.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Resume not found.' });
    return;
  }
  db.resumes.splice(idx, 1);
  if (!db.resumes.some((r) => r.isActive) && db.resumes.length > 0) {
    db.resumes[0].isActive = true;
    db.profile.resumeUrl = db.resumes[0].fileUrl;
    db.profile.resumeUpdatedAt = db.resumes[0].uploadDate;
  }
  saveDb(db);
  res.json({ success: true });
});

// Helper factory for standard CRUD modules
function registerCrudRoutes<T extends { id: string; displayOrder: number; published: boolean; createdAt: string; updatedAt: string }>(
  basePath: string,
  prefix: string,
  getList: () => T[],
  requiredField: keyof T,
  label: string
) {
  app.get(basePath, requireAdmin, (_req, res) => {
    res.json(sortByOrder(getList()));
  });

  app.get(`${basePath}/:id`, requireAdmin, (req, res) => {
    const item = getList().find((x) => x.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: `${label} not found.` });
      return;
    }
    res.json(item);
  });

  app.post(basePath, requireAdmin, (req, res) => {
    const body = req.body ?? {};
    if (!body[requiredField] || !String(body[requiredField]).trim()) {
      res.status(400).json({ error: `${String(requiredField)} is required.` });
      return;
    }
    const db = getDb();
    const list = getList();
    const ts = new Date().toISOString();
    const item = {
      ...body,
      id: generateId(prefix),
      displayOrder: typeof body.displayOrder === 'number' ? body.displayOrder : list.length + 1,
      published: body.published !== false,
      createdAt: ts,
      updatedAt: ts,
    } as T;
    list.push(item);
    saveDb(db);
    res.status(201).json(item);
  });

  app.put(`${basePath}/:id`, requireAdmin, (req, res) => {
    const db = getDb();
    const list = getList();
    const idx = list.findIndex((x) => x.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: `${label} not found.` });
      return;
    }
    const existing = list[idx];
    const updated = {
      ...existing,
      ...req.body,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    } as T;
    list[idx] = updated;
    saveDb(db);
    res.json(updated);
  });

  app.patch(`${basePath}/:id/publish`, requireAdmin, (req, res) => {
    const db = getDb();
    const item = getList().find((x) => x.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: `${label} not found.` });
      return;
    }
    item.published = Boolean(req.body?.published);
    item.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json(item);
  });

  app.delete(`${basePath}/:id`, requireAdmin, (req, res) => {
    const db = getDb();
    const list = getList();
    const idx = list.findIndex((x) => x.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: `${label} not found.` });
      return;
    }
    list.splice(idx, 1);
    saveDb(db);
    res.json({ success: true });
  });
}

registerCrudRoutes<ExperienceItem>('/api/admin/experiences', 'exp', () => getDb().experiences, 'jobTitle', 'Experience');
registerCrudRoutes<EducationItem>('/api/admin/education', 'edu', () => getDb().education, 'degree', 'Education');
registerCrudRoutes<ProjectItem>('/api/admin/projects', 'proj', () => getDb().projects, 'title', 'Project');
registerCrudRoutes<SkillItem>('/api/admin/skills', 'sk', () => getDb().skills, 'name', 'Skill');
registerCrudRoutes<SoftSkillItem>('/api/admin/soft-skills', 'ss', () => getDb().softSkills, 'name', 'Soft Skill');
registerCrudRoutes<CertificationItem>('/api/admin/certifications', 'cert', () => getDb().certifications, 'title', 'Certification');
registerCrudRoutes<AchievementItem>('/api/admin/achievements', 'ach', () => getDb().achievements, 'title', 'Achievement');
registerCrudRoutes<SocialLinkItem>('/api/admin/social-links', 'soc', () => getDb().socialLinks, 'platform', 'Social Link');

// Settings
app.get('/api/admin/settings', requireAdmin, (_req, res) => {
  res.json(getDb().settings);
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const db = getDb();
  db.settings = {
    ...db.settings,
    ...req.body,
    id: db.settings.id,
    updatedAt: new Date().toISOString(),
  };
  githubCache = null;
  saveDb(db);
  res.json(db.settings);
});

// Messages Inbox
app.get('/api/admin/messages', requireAdmin, (_req, res) => {
  res.json(getDb().messages);
});

app.patch('/api/admin/messages/:id/read', requireAdmin, (req, res) => {
  const db = getDb();
  const msg = db.messages.find((m) => m.id === req.params.id);
  if (!msg) {
    res.status(404).json({ error: 'Message not found.' });
    return;
  }
  msg.read = req.body?.read !== false;
  saveDb(db);
  res.json(msg);
});

app.delete('/api/admin/messages/:id', requireAdmin, (req, res) => {
  const db = getDb();
  const idx = db.messages.findIndex((m) => m.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Message not found.' });
    return;
  }
  db.messages.splice(idx, 1);
  saveDb(db);
  res.json({ success: true });
});

// LeetCode Management (Protected Admin Endpoints)
function parseOptionalNullableNumber(
  value: unknown,
  fieldLabel: string,
  { min = 0, integer = false }: { min?: number; integer?: boolean } = {}
): { ok: true; value: number | null } | { ok: false; error: string } {
  if (value === null || value === '' || value === undefined) {
    return { ok: true, value: null };
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < min) {
    return { ok: false, error: `${fieldLabel} must be a number >= ${min}.` };
  }
  return { ok: true, value: integer ? Math.round(num) : Math.round(num * 100) / 100 };
}

function parseRequiredNonNegativeInt(
  value: unknown,
  fieldLabel: string,
  fallback: number
): { ok: true; value: number } | { ok: false; error: string } {
  if (value === undefined) {
    return { ok: true, value: fallback };
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    return { ok: false, error: `${fieldLabel} must be a non-negative integer.` };
  }
  return { ok: true, value: Math.round(num) };
}

app.get('/api/admin/leetcode', requireAdmin, (_req, res) => {
  const db = getDb();
  res.json({
    profile: db.leetcodeProfile,
    syncHistory: db.leetcodeSyncLogs,
  });
});

app.put('/api/admin/leetcode', requireAdmin, (req, res) => {
  const db = getDb();
  const body = req.body ?? {};
  const current = db.leetcodeProfile;

  const rawUsername = typeof body.username === 'string' ? body.username : current.username;
  const username = normalizeLeetCodeUsername(rawUsername);
  if (!isValidLeetCodeUsername(username)) {
    res.status(400).json({ error: 'LeetCode username must be 1–80 alphanumeric, underscore, or hyphen characters.' });
    return;
  }

  const rawProfileUrl =
    typeof body.profileUrl === 'string' && body.profileUrl.trim()
      ? body.profileUrl.trim()
      : `https://leetcode.com/u/${username}/`;
  if (!isValidSafeUrl(rawProfileUrl)) {
    res.status(400).json({ error: 'Invalid LeetCode profile URL.' });
    return;
  }

  const easyRes = parseRequiredNonNegativeInt(body.easySolved, 'Easy solved', current.easySolved);
  const medRes = parseRequiredNonNegativeInt(body.mediumSolved, 'Medium solved', current.mediumSolved);
  const hardRes = parseRequiredNonNegativeInt(body.hardSolved, 'Hard solved', current.hardSolved);
  const totalRes = parseRequiredNonNegativeInt(body.totalSolved, 'Total solved', current.totalSolved);
  const streakRes = parseRequiredNonNegativeInt(body.maxStreak, 'Maximum streak', current.maxStreak);
  const activeRes = parseRequiredNonNegativeInt(body.activeDays, 'Active coding days', current.activeDays);
  const contestsRes = parseRequiredNonNegativeInt(body.attendedContests, 'Attended contests', current.attendedContests);
  const repRes = parseRequiredNonNegativeInt(body.reputation, 'Reputation', current.reputation);

  for (const r of [easyRes, medRes, hardRes, totalRes, streakRes, activeRes, contestsRes, repRes]) {
    if (!r.ok) {
      res.status(400).json({ error: r.error });
      return;
    }
  }

  const ratingRes =
    body.contestRating !== undefined
      ? parseOptionalNullableNumber(body.contestRating, 'Contest rating', { min: 0 })
      : ({ ok: true, value: current.contestRating } as const);
  const rankingRes =
    body.globalRanking !== undefined
      ? parseOptionalNullableNumber(body.globalRanking, 'Global ranking', { min: 1, integer: true })
      : ({ ok: true, value: current.globalRanking } as const);
  const topPctRes =
    body.topPercentage !== undefined
      ? parseOptionalNullableNumber(body.topPercentage, 'Top percentage', { min: 0 })
      : ({ ok: true, value: current.topPercentage } as const);

  for (const r of [ratingRes, rankingRes, topPctRes]) {
    if (!r.ok) {
      res.status(400).json({ error: r.error });
      return;
    }
  }

  const easySolved = (easyRes as { ok: true; value: number }).value;
  const mediumSolved = (medRes as { ok: true; value: number }).value;
  const hardSolved = (hardRes as { ok: true; value: number }).value;
  const totalSolved = (totalRes as { ok: true; value: number }).value;
  if (totalSolved < easySolved + mediumSolved + hardSolved) {
    res.status(400).json({
      error: 'Total solved cannot be less than the sum of Easy, Medium, and Hard counts.',
    });
    return;
  }

  db.leetcodeProfile = {
    ...current,
    username,
    profileUrl: rawProfileUrl,
    totalSolved,
    easySolved,
    mediumSolved,
    hardSolved,
    contestRating: (ratingRes as { ok: true; value: number | null }).value,
    globalRanking: (rankingRes as { ok: true; value: number | null }).value,
    topPercentage: (topPctRes as { ok: true; value: number | null }).value,
    attendedContests: (contestsRes as { ok: true; value: number }).value,
    maxStreak: (streakRes as { ok: true; value: number }).value,
    activeDays: (activeRes as { ok: true; value: number }).value,
    reputation: (repRes as { ok: true; value: number }).value,
    enabled: typeof body.enabled === 'boolean' ? body.enabled : current.enabled,
    autoSyncEnabled: typeof body.autoSyncEnabled === 'boolean' ? body.autoSyncEnabled : current.autoSyncEnabled,
    syncIntervalMinutes:
      body.syncIntervalMinutes !== undefined
        ? clampSyncInterval(body.syncIntervalMinutes, current.syncIntervalMinutes)
        : current.syncIntervalMinutes,
    updatedAt: new Date().toISOString(),
  };

  saveDb(db);
  res.json({ profile: db.leetcodeProfile, syncHistory: db.leetcodeSyncLogs });
});

app.patch('/api/admin/leetcode/visibility', requireAdmin, (req, res) => {
  const db = getDb();
  if (typeof req.body?.enabled !== 'boolean') {
    res.status(400).json({ error: 'Boolean "enabled" field is required.' });
    return;
  }
  db.leetcodeProfile = {
    ...db.leetcodeProfile,
    enabled: req.body.enabled,
    updatedAt: new Date().toISOString(),
  };
  saveDb(db);
  res.json({ profile: db.leetcodeProfile, syncHistory: db.leetcodeSyncLogs });
});

app.post('/api/admin/leetcode/sync', requireAdmin, async (_req, res) => {
  const result = await synchronizeLeetCodeProfile('MANUAL');
  res.json({
    profile: result.profile,
    log: result.log,
    syncHistory: getDb().leetcodeSyncLogs,
  });
});

app.delete('/api/admin/leetcode/history', requireAdmin, (_req, res) => {
  const db = getDb();
  db.leetcodeSyncLogs = [];
  saveDb(db);
  res.json({ success: true, syncHistory: [] });
});

// Animation Settings Management (Protected Admin Endpoints)
app.get('/api/admin/animation-settings', requireAdmin, (_req, res) => {
  res.json(getDb().animationSettings);
});

app.put('/api/admin/animation-settings', requireAdmin, (req, res) => {
  const db = getDb();
  const body = req.body ?? {};
  if (body.preset !== undefined && !VALID_PRESETS.has(body.preset)) {
    res.status(400).json({ error: 'Invalid animation preset.' });
    return;
  }
  if (body.sections && typeof body.sections === 'object') {
    for (const key of ANIMATION_SECTION_KEYS) {
      const sec = body.sections[key];
      if (!sec) continue;
      if (sec.animationType !== undefined && !VALID_ANIMATION_TYPES.has(sec.animationType)) {
        res.status(400).json({ error: `Invalid animation type for section "${key}".` });
        return;
      }
      if (sec.trigger !== undefined && !VALID_TRIGGERS.has(sec.trigger)) {
        res.status(400).json({ error: `Invalid animation trigger for section "${key}".` });
        return;
      }
      if (sec.intensity !== undefined && !VALID_INTENSITIES.has(sec.intensity)) {
        res.status(400).json({ error: `Invalid animation intensity for section "${key}".` });
        return;
      }
      if (sec.duration !== undefined && (Number(sec.duration) < 0 || Number(sec.duration) > 1500)) {
        res.status(400).json({ error: `Duration for "${key}" must be between 0 and 1500 ms.` });
        return;
      }
      if (sec.delay !== undefined && (Number(sec.delay) < 0 || Number(sec.delay) > 1200)) {
        res.status(400).json({ error: `Delay for "${key}" must be between 0 and 1200 ms.` });
        return;
      }
      if (sec.stagger !== undefined && (Number(sec.stagger) < 0 || Number(sec.stagger) > 300)) {
        res.status(400).json({ error: `Stagger for "${key}" must be between 0 and 300 ms.` });
        return;
      }
    }
  }

  db.animationSettings = normalizeAnimationSettings(
    {
      ...body,
      updatedAt: new Date().toISOString(),
    },
    db.animationSettings
  );
  saveDb(db);
  res.json(db.animationSettings);
});

app.patch('/api/admin/animation-settings/global', requireAdmin, (req, res) => {
  const db = getDb();
  db.animationSettings = normalizeAnimationSettings(
    {
      ...db.animationSettings,
      global: { ...db.animationSettings.global, ...(req.body ?? {}) },
      updatedAt: new Date().toISOString(),
    },
    db.animationSettings
  );
  saveDb(db);
  res.json(db.animationSettings);
});

app.post('/api/admin/animation-settings/reset', requireAdmin, (_req, res) => {
  const db = getDb();
  db.animationSettings = buildPresetSettings('PROFESSIONAL', new Date().toISOString());
  saveDb(db);
  res.json(db.animationSettings);
});

// Export Flyway MySQL 8 schema file for Spring Boot migration
app.get('/api/admin/export-sql', requireAdmin, (req, res) => {
  const filename =
    req.query.version === 'v7'
      ? 'V7__careerpilot_admin_center.sql'
      : req.query.version === 'v6'
      ? 'V6__careerpilot_postgres_schema.sql'
      : req.query.version === 'v5'
      ? 'V5__careerpilot_settings.sql'
      : req.query.version === 'v4'
      ? 'V4__blog_learning_activity.sql'
      : req.query.version === 'v3'
      ? 'V3__animation_settings.sql'
      : req.query.version === 'v2'
      ? 'V2__leetcode_profile.sql'
      : 'V1__init_vinay_portfolio.sql';
  const sqlPath = path.resolve(process.cwd(), 'db', filename);
  if (!fs.existsSync(sqlPath)) {
    res.status(404).json({ error: 'Schema file not found.' });
    return;
  }
  res.setHeader('Content-Type', 'application/sql; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.sendFile(sqlPath);
});

// Blog, Learning Journey, Learning Analytics, Skills Roadmap, Developer Updates & Media Library
registerContentRoutes(app, requireAdmin);

// Isolated CareerPilot AI application + portfolio-enforced hidden access gate
registerCareerPilotRoutes(app, requireAdmin);
// Level 2 CareerPilot AI Super Admin Control Center (/api/v1/admin)
registerCareerPilotAdminRoutes(app);

// API 404 handler
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vinay Kumar Portfolio API & Web running on http://localhost:${PORT}`);
    startLeetCodeScheduler();
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
