import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import type { CPAdminDashboardData, CPAdminUserSummary } from '../src/types/careerpilotAdmin.ts';
import {
  ALL_ADMIN_PERMISSIONS,
  appendAdminAudit,
  appendSecurityEvent,
  cpAdminId,
  getCpAdminDb,
  getRolePermissions,
  isCpMaintenanceActive,
  saveCpAdminDb,
} from './careerPilotAdminDb.ts';
import {
  cpId,
  DEFAULT_USER_PREFERENCES,
  DEFAULT_USER_PROFILE,
  ensureUserDefaults,
  getCpDb,
  saveCpDb,
  type CPUserRecord,
} from './careerPilotDb.ts';
import {
  CP_ACCESS_TTL_SEC,
  CP_REFRESH_TTL_SEC,
  cpEncryptSecret,
  cpHashPassword,
  cpIsSafeUrl,
  cpIsValidAtsSlug,
  cpMaskSecret,
  cpSignToken,
  cpVerifyToken,
  type CPJwtPayload,
} from './careerPilotSecurity.ts';

interface CPAdminRequest extends Request {
  cpAdmin?: CPJwtPayload & { role: string; permissions: string[] };
}

function getUserRole(user: CPUserRecord): string {
  return user.role || 'USER';
}

function countActiveSuperAdmins(): number {
  return getCpDb().users.filter(
    (u) => getUserRole(u) === 'SUPER_ADMIN' && (u.accountStatus || 'ACTIVE') === 'ACTIVE'
  ).length;
}

function requireCpAdminAuth(req: CPAdminRequest, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    res.status(401).json({ error: 'CareerPilot admin authentication required.' });
    return;
  }
  const payload = cpVerifyToken(auth.slice(7).trim(), 'cp_access');
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired access token.' });
    return;
  }
  const user = getCpDb().users.find((u) => u.id === payload.sub);
  if (!user) {
    res.status(401).json({ error: 'Account unavailable.' });
    return;
  }
  if ((user.accountStatus || 'ACTIVE') !== 'ACTIVE') {
    res.status(403).json({ error: 'Administrator account is not active.' });
    return;
  }
  const role = getUserRole(user);
  if (role === 'USER') {
    res.status(403).json({ error: 'Administrator role required.' });
    return;
  }
  const permissions = getRolePermissions(role);
  req.cpAdmin = { ...payload, role, permissions };
  next();
}

function requirePerm(permission: string) {
  return (req: CPAdminRequest, res: Response, next: NextFunction): void => {
    const admin = req.cpAdmin;
    if (!admin) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (admin.role !== 'SUPER_ADMIN' && !admin.permissions.includes(permission)) {
      const adb = getCpAdminDb();
      appendAdminAudit(adb, {
        adminId: admin.sub,
        adminEmail: admin.email,
        adminRole: admin.role,
        action: 'PERMISSION_DENIED',
        module: permission.split('_')[0] || 'ADMIN',
        resourceId: req.path,
        ipAddress: req.ip || '',
        result: 'DENIED',
        reason: `Missing required permission ${permission}`,
      });
      saveCpAdminDb(adb);
      res.status(403).json({ error: `Permission denied: requires ${permission}.` });
      return;
    }
    next();
  };
}

function toSafeProvider(p: ReturnType<typeof getCpAdminDb>['aiProviders'][number]) {
  return {
    id: p.id,
    providerKey: p.providerKey,
    displayName: p.displayName,
    apiEndpoint: p.apiEndpoint,
    hasApiKey: Boolean(p.encryptedApiKey),
    keyPreview: cpMaskSecret(p.encryptedApiKey),
    enabled: p.enabled,
    isDefault: p.isDefault,
    isFallback: p.isFallback,
    status: p.status,
    lastTestedAt: p.lastTestedAt,
    lastError: p.lastError,
    updatedAt: p.updatedAt,
  };
}

function toSafeIntegration(i: ReturnType<typeof getCpAdminDb>['integrations'][number]) {
  return {
    id: i.id,
    displayName: i.displayName,
    category: i.category,
    enabled: i.enabled,
    status: i.status,
    endpointUrl: i.endpointUrl,
    hasCredential: Boolean(i.encryptedCredential),
    credentialPreview: cpMaskSecret(i.encryptedCredential),
    lastCheckedAt: i.lastCheckedAt,
    lastError: i.lastError,
    notes: i.notes,
    updatedAt: i.updatedAt,
  };
}

function csvEscape(val: unknown): string {
  const s = val === null || val === undefined ? '' : typeof val === 'string' ? val : JSON.stringify(val);
  return `"${s.replace(/"/g, '""')}"`;
}

export function registerCareerPilotAdminRoutes(app: Express): void {
  const r = express.Router();

  // --- First-Run Super Admin Bootstrap (only when zero SUPER_ADMIN accounts exist) ---
  r.get('/setup-status', (_req, res) => {
    res.json({ initialized: countActiveSuperAdmins() > 0 });
  });

  r.post('/bootstrap', (req, res) => {
    if (countActiveSuperAdmins() > 0) {
      res.status(403).json({ error: 'A Super Admin account is already initialized.' });
      return;
    }
    const { email, password, fullName } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPass = typeof password === 'string' ? password : '';
    const cleanName = typeof fullName === 'string' && fullName.trim() ? fullName.trim() : 'Super Admin';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Valid email is required.' });
      return;
    }
    if (cleanPass.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }
    const db = getCpDb();
    let user = db.users.find((u) => u.email === cleanEmail);
    const ts = new Date().toISOString();
    if (user) {
      user.role = 'SUPER_ADMIN';
      user.accountStatus = 'ACTIVE';
      user.emailVerified = true;
      user.updatedAt = ts;
      user.passwordHash = cpHashPassword(cleanPass);
    } else {
      user = {
        id: cpId('cpu'),
        email: cleanEmail,
        fullName: cleanName.slice(0, 100),
        passwordHash: cpHashPassword(cleanPass),
        role: 'SUPER_ADMIN',
        accountStatus: 'ACTIVE',
        emailVerified: true,
        lastLoginAt: ts,
        profile: structuredClone(DEFAULT_USER_PROFILE),
        preferences: structuredClone(DEFAULT_USER_PREFERENCES),
        disabledAgentIds: [],
        createdAt: ts,
        updatedAt: ts,
      };
      db.users.push(user);
    }
    ensureUserDefaults(db, user.id);
    const access = cpSignToken({ sub: user.id, email: user.email, role: 'SUPER_ADMIN', type: 'cp_access' }, CP_ACCESS_TTL_SEC);
    const refresh = cpSignToken({ sub: user.id, email: user.email, role: 'SUPER_ADMIN', type: 'cp_refresh' }, CP_REFRESH_TTL_SEC);
    db.refreshTokens.push({
      tokenId: refresh.jti,
      userId: user.id,
      expiresAt: new Date(refresh.exp * 1000).toISOString(),
      revoked: false,
      createdAt: ts,
    });
    saveCpDb(db);

    const adb = getCpAdminDb();
    appendAdminAudit(adb, {
      adminId: user.id,
      adminEmail: user.email,
      adminRole: 'SUPER_ADMIN',
      action: 'SUPER_ADMIN_BOOTSTRAP',
      module: 'AUTH',
      resourceId: user.id,
      ipAddress: req.ip || '',
      reason: 'Initial Super Admin created.',
    });
    appendSecurityEvent(adb, user.id, 'SUPER_ADMIN_BOOTSTRAP', 'WARNING', req.ip || '', `Initialized Super Admin ${user.email}`);
    saveCpAdminDb(adb);

    res.status(201).json({
      accessToken: access.token,
      refreshToken: refresh.token,
      admin: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: 'SUPER_ADMIN',
        permissions: getRolePermissions('SUPER_ADMIN'),
      },
    });
  });

  // All remaining /api/v1/admin/* endpoints require CareerPilot admin RBAC
  r.use(requireCpAdminAuth);

  r.get('/me', (req: CPAdminRequest, res) => {
    const user = getCpDb().users.find((u) => u.id === req.cpAdmin!.sub);
    if (!user) {
      res.status(404).json({ error: 'Admin account not found.' });
      return;
    }
    res.json({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: req.cpAdmin!.role,
      permissions: req.cpAdmin!.permissions,
    });
  });

  // --- Dashboard ---
  r.get('/dashboard', requirePerm('DASHBOARD_VIEW'), (_req, res) => {
    const db = getCpDb();
    const adb = getCpAdminDb();
    const today = new Date().toISOString().slice(0, 10);
    const statusMap = new Map<string, number>();
    for (const a of db.applications) {
      statusMap.set(a.status, (statusMap.get(a.status) || 0) + 1);
    }
    const tokens = db.agentLogs.reduce((acc, l) => acc + (l.tokensUsed || 0), 0);
    const maint = isCpMaintenanceActive();
    const alerts: CPAdminDashboardData['alerts'] = [];
    if (maint.active) alerts.push({ level: 'warning', message: 'CareerPilot internal maintenance mode is currently active.' });
    if (adb.automationPolicy.globalPause) alerts.push({ level: 'warning', message: 'Global automation emergency pause is active.' });
    const failedRuns = db.agentLogs.filter((l) => l.status === 'FAILED').length;
    if (failedRuns > 0) alerts.push({ level: 'error', message: `${failedRuns} failed agent execution(s) recorded.` });
    if (!adb.aiProviders.some((p) => p.enabled && p.encryptedApiKey)) {
      alerts.push({ level: 'info', message: 'No external AI provider API key is configured; deterministic engine is active.' });
    }

    const payload: CPAdminDashboardData = {
      metrics: {
        totalUsers: db.users.length,
        activeUsers: db.users.filter((u) => (u.accountStatus || 'ACTIVE') === 'ACTIVE').length,
        suspendedUsers: db.users.filter((u) => (u.accountStatus || 'ACTIVE') !== 'ACTIVE').length,
        totalJobs: db.jobs.length,
        jobsToday: db.jobs.filter((j) => j.createdAt.slice(0, 10) === today).length,
        jobsMatched: db.jobs.filter((j) => j.match.score >= adb.matchingConfig.minMatchThreshold).length,
        applicationsPrepared: db.applications.filter((a) => a.status === 'SAVED' || a.status === 'PREPARED').length,
        applicationsSubmitted: db.applications.filter((a) => ['APPLIED', 'ASSESSMENT', 'INTERVIEW', 'OFFERED', 'REJECTED'].includes(a.status)).length,
        interviews: db.interviews.length,
        offers: db.applications.filter((a) => a.status === 'OFFERED').length,
        activeAgents: adb.agentConfigs.filter((a) => a.enabled && a.status !== 'PAUSED' && a.status !== 'STOPPED').length,
        failedAgentRuns: failedRuns,
        activeJobConnectors: adb.jobSources.filter((s) => s.enabled && s.supportedInCurrentEnv).length,
        totalTokensUsed: tokens,
        estimatedAiSpend: 0,
        totalResumes: db.resumes.length,
        totalCoverLetters: db.coverLetters.length,
      },
      health: {
        database: { status: 'UP', detail: 'Isolated JSON runtime store (PostgreSQL V6/V7 blueprint ready).' },
        redis: { status: 'NOT_CONFIGURED', detail: 'Optional distributed cache for Java Spring Boot deployment.' },
        queue: { status: 'NOT_CONFIGURED', detail: 'Optional RabbitMQ broker for async Spring Boot tasks.' },
        maintenanceActive: maint.active,
      },
      recentAudits: adb.auditLogs.slice(0, 10),
      recentAgentRuns: db.agentLogs.slice(0, 10).map((l) => ({
        id: l.id,
        agentName: l.agentName,
        status: l.status,
        summary: l.summary,
        durationMs: l.durationMs,
        createdAt: l.createdAt,
      })),
      jobSources: adb.jobSources.map((s) => ({
        id: s.id,
        displayName: s.displayName,
        status: s.status,
        enabled: s.enabled,
      })),
      applicationBreakdown: [...statusMap.entries()].map(([status, count]) => ({ status, count })),
      alerts,
    };
    res.json(payload);
  });

  r.get('/dashboard/activity', requirePerm('DASHBOARD_VIEW'), (_req, res) => {
    const adb = getCpAdminDb();
    res.json({ audits: adb.auditLogs.slice(0, 50), securityEvents: adb.securityEvents.slice(0, 30) });
  });

  r.get('/dashboard/metrics', requirePerm('DASHBOARD_VIEW'), (_req, res) => {
    const db = getCpDb();
    res.json({
      users: db.users.length,
      jobs: db.jobs.length,
      resumes: db.resumes.length,
      coverLetters: db.coverLetters.length,
      applications: db.applications.length,
      interviews: db.interviews.length,
      agentLogs: db.agentLogs.length,
    });
  });

  // --- Users & Admin Management ---
  function buildUserSummary(u: CPUserRecord): CPAdminUserSummary {
    const db = getCpDb();
    return {
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      role: getUserRole(u),
      accountStatus: u.accountStatus || 'ACTIVE',
      emailVerified: Boolean(u.emailVerified),
      createdAt: u.createdAt,
      lastLoginAt: u.lastLoginAt || null,
      activeSessions: db.refreshTokens.filter((t) => t.userId === u.id && !t.revoked).length,
      usage: {
        jobsCount: db.jobs.filter((x) => x.userId === u.id).length,
        resumesCount: db.resumes.filter((x) => x.userId === u.id).length,
        applicationsCount: db.applications.filter((x) => x.userId === u.id).length,
        coverLettersCount: db.coverLetters.filter((x) => x.userId === u.id).length,
        agentRunsCount: db.agentLogs.filter((x) => x.userId === u.id).length,
      },
    };
  }

  r.get('/users', requirePerm('USER_VIEW'), (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const roleFilter = typeof req.query.role === 'string' ? req.query.role : '';
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
    let users = getCpDb().users.map(buildUserSummary);
    if (q) users = users.filter((u) => u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
    if (roleFilter) users = users.filter((u) => u.role === roleFilter);
    if (statusFilter) users = users.filter((u) => u.accountStatus === statusFilter);
    res.json(users);
  });

  r.get('/users/:id', requirePerm('USER_VIEW'), (req, res) => {
    const user = getCpDb().users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json(buildUserSummary(user));
  });

  r.patch('/users/:id', requirePerm('USER_UPDATE'), (req: CPAdminRequest, res) => {
    const db = getCpDb();
    const adb = getCpAdminDb();
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const prev = { fullName: user.fullName, role: getUserRole(user), emailVerified: Boolean(user.emailVerified) };
    const b = req.body ?? {};
    if (typeof b.fullName === 'string' && b.fullName.trim().length >= 2) {
      user.fullName = b.fullName.trim().slice(0, 100);
    }
    if (typeof b.emailVerified === 'boolean') {
      user.emailVerified = b.emailVerified;
    }
    if (typeof b.role === 'string' && b.role !== getUserRole(user)) {
      if (req.cpAdmin!.role !== 'SUPER_ADMIN') {
        res.status(403).json({ error: 'Only Super Admin can change account roles.' });
        return;
      }
      const validRole = b.role === 'USER' || adb.roles.some((x) => x.name === b.role);
      if (!validRole) {
        res.status(400).json({ error: 'Invalid role specified.' });
        return;
      }
      if (getUserRole(user) === 'SUPER_ADMIN' && b.role !== 'SUPER_ADMIN' && countActiveSuperAdmins() <= 1) {
        res.status(400).json({ error: 'Cannot demote the last active Super Admin.' });
        return;
      }
      user.role = b.role;
    }
    user.updatedAt = new Date().toISOString();
    saveCpDb(db);
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'USER_UPDATE',
      module: 'USERS',
      resourceId: user.id,
      previousConfig: prev,
      newConfig: { fullName: user.fullName, role: getUserRole(user), emailVerified: Boolean(user.emailVerified) },
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(buildUserSummary(user));
  });

  r.post('/users/:id/suspend', requirePerm('USER_SUSPEND'), (req: CPAdminRequest, res) => {
    const db = getCpDb();
    const adb = getCpAdminDb();
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (getUserRole(user) === 'SUPER_ADMIN' && countActiveSuperAdmins() <= 1) {
      res.status(400).json({ error: 'Cannot suspend the last active Super Admin.' });
      return;
    }
    const status = req.body?.block === true ? 'BLOCKED' : 'SUSPENDED';
    user.accountStatus = status;
    user.updatedAt = new Date().toISOString();
    db.refreshTokens.forEach((t) => { if (t.userId === user.id) t.revoked = true; });
    saveCpDb(db);
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: status === 'BLOCKED' ? 'USER_BLOCK' : 'USER_SUSPEND',
      module: 'USERS',
      resourceId: user.id,
      newConfig: { accountStatus: status },
      ipAddress: req.ip || '',
      reason: String(req.body?.reason || ''),
    });
    saveCpAdminDb(adb);
    res.json(buildUserSummary(user));
  });

  r.post('/users/:id/reactivate', requirePerm('USER_SUSPEND'), (req: CPAdminRequest, res) => {
    const db = getCpDb();
    const adb = getCpAdminDb();
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    user.accountStatus = 'ACTIVE';
    user.updatedAt = new Date().toISOString();
    saveCpDb(db);
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'USER_REACTIVATE',
      module: 'USERS',
      resourceId: user.id,
      newConfig: { accountStatus: 'ACTIVE' },
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(buildUserSummary(user));
  });

  r.post('/users/:id/revoke-sessions', requirePerm('USER_SUSPEND'), (req: CPAdminRequest, res) => {
    const db = getCpDb();
    const adb = getCpAdminDb();
    let count = 0;
    db.refreshTokens.forEach((t) => {
      if (t.userId === req.params.id && !t.revoked) {
        t.revoked = true;
        count++;
      }
    });
    saveCpDb(db);
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'USER_REVOKE_SESSIONS',
      module: 'USERS',
      resourceId: req.params.id,
      newConfig: { revokedSessions: count },
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json({ success: true, revokedSessions: count });
  });

  // --- Roles & Permissions ---
  r.get('/permissions', requirePerm('DASHBOARD_VIEW'), (_req, res) => {
    res.json(ALL_ADMIN_PERMISSIONS);
  });

  r.get('/roles', requirePerm('DASHBOARD_VIEW'), (_req, res) => {
    res.json(getCpAdminDb().roles);
  });

  r.post('/roles', requirePerm('ROLE_MANAGE'), (req: CPAdminRequest, res) => {
    const b = req.body ?? {};
    const name = typeof b.name === 'string' ? b.name.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_') : '';
    if (!name || name === 'USER') {
      res.status(400).json({ error: 'Valid role name is required.' });
      return;
    }
    const adb = getCpAdminDb();
    if (adb.roles.some((x) => x.name === name)) {
      res.status(409).json({ error: 'Role name already exists.' });
      return;
    }
    const validCodes = new Set(ALL_ADMIN_PERMISSIONS.map((p) => p.code));
    const perms = Array.isArray(b.permissions) ? b.permissions.filter((p: string) => validCodes.has(p)) : [];
    const role = {
      id: cpAdminId('role'),
      name,
      label: String(b.label || name).trim().slice(0, 100),
      description: String(b.description || '').trim().slice(0, 255),
      isSystem: false,
      permissions: perms,
      updatedAt: new Date().toISOString(),
    };
    adb.roles.push(role);
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'ROLE_CREATE',
      module: 'ROLES',
      resourceId: role.id,
      newConfig: role,
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.status(201).json(role);
  });

  r.post('/roles/:id/permissions', requirePerm('ROLE_MANAGE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const role = adb.roles.find((x) => x.id === req.params.id);
    if (!role) {
      res.status(404).json({ error: 'Role not found.' });
      return;
    }
    if (role.name === 'SUPER_ADMIN') {
      res.status(400).json({ error: 'SUPER_ADMIN always retains full permissions.' });
      return;
    }
    const prev = [...role.permissions];
    const validCodes = new Set(ALL_ADMIN_PERMISSIONS.map((p) => p.code));
    role.permissions = Array.isArray(req.body?.permissions)
      ? req.body.permissions.filter((p: string) => validCodes.has(p))
      : role.permissions;
    role.updatedAt = new Date().toISOString();
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'ROLE_PERMISSIONS_UPDATE',
      module: 'ROLES',
      resourceId: role.id,
      previousConfig: prev,
      newConfig: role.permissions,
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(role);
  });

  r.delete('/roles/:id', requirePerm('ROLE_MANAGE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const idx = adb.roles.findIndex((x) => x.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Role not found.' });
      return;
    }
    const role = adb.roles[idx];
    if (role.isSystem) {
      res.status(400).json({ error: 'System roles cannot be deleted.' });
      return;
    }
    if (getCpDb().users.some((u) => getUserRole(u) === role.name)) {
      res.status(400).json({ error: 'Cannot delete a role currently assigned to users.' });
      return;
    }
    adb.roles.splice(idx, 1);
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'ROLE_DELETE',
      module: 'ROLES',
      resourceId: role.id,
      previousConfig: role,
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json({ success: true });
  });

  // --- Dynamic Configuration Engine ---
  r.get('/settings', requirePerm('DASHBOARD_VIEW'), (_req, res) => {
    res.json(getCpAdminDb().settings);
  });

  r.get('/settings/:key/history', requirePerm('DASHBOARD_VIEW'), (req, res) => {
    res.json(
      getCpAdminDb().settingVersions
        .filter((v) => v.settingKey === req.params.key)
        .sort((a, b) => b.versionNumber - a.versionNumber)
    );
  });

  r.put('/settings/:key', requirePerm('SYSTEM_CONFIG_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const setting = adb.settings.find((s) => s.key === req.params.key);
    if (!setting) {
      res.status(404).json({ error: 'Setting key not found.' });
      return;
    }
    const nextVal = req.body?.value;
    if (setting.dataType === 'BOOLEAN' && typeof nextVal !== 'boolean') {
      res.status(400).json({ error: `${setting.key} requires a boolean value.` });
      return;
    }
    if (setting.dataType === 'NUMBER' && (typeof nextVal !== 'number' || !Number.isFinite(nextVal))) {
      res.status(400).json({ error: `${setting.key} requires a numeric value.` });
      return;
    }
    const prev = setting.value;
    setting.value = nextVal;
    if (typeof req.body?.enabled === 'boolean') setting.enabled = req.body.enabled;
    setting.currentVersion += 1;
    setting.modifiedBy = req.cpAdmin!.email;
    setting.updatedAt = new Date().toISOString();
    adb.settingVersions.unshift({
      id: cpAdminId('sv'),
      settingKey: setting.key,
      versionNumber: setting.currentVersion,
      value: nextVal,
      changedBy: req.cpAdmin!.email,
      reason: String(req.body?.reason || 'Updated via Admin Control Center'),
      createdAt: setting.updatedAt,
    });
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'SETTING_UPDATE',
      module: 'CONFIG',
      resourceId: setting.key,
      previousConfig: { value: prev },
      newConfig: { value: nextVal, version: setting.currentVersion },
      ipAddress: req.ip || '',
      reason: String(req.body?.reason || ''),
    });
    saveCpAdminDb(adb);
    res.json(setting);
  });

  r.post('/settings/:key/rollback', requirePerm('SYSTEM_CONFIG_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const setting = adb.settings.find((s) => s.key === req.params.key);
    const targetVer = Number(req.body?.versionNumber);
    const ver = adb.settingVersions.find((v) => v.settingKey === req.params.key && v.versionNumber === targetVer);
    if (!setting || !ver) {
      res.status(404).json({ error: 'Setting version not found.' });
      return;
    }
    const prev = setting.value;
    setting.value = ver.value;
    setting.currentVersion += 1;
    setting.modifiedBy = req.cpAdmin!.email;
    setting.updatedAt = new Date().toISOString();
    adb.settingVersions.unshift({
      id: cpAdminId('sv'),
      settingKey: setting.key,
      versionNumber: setting.currentVersion,
      value: ver.value,
      changedBy: req.cpAdmin!.email,
      reason: `Rolled back to v${targetVer}`,
      createdAt: setting.updatedAt,
    });
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'SETTING_ROLLBACK',
      module: 'CONFIG',
      resourceId: setting.key,
      previousConfig: { value: prev },
      newConfig: { value: ver.value, rolledBackTo: targetVer },
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(setting);
  });

  // --- Feature Flags ---
  r.get('/features', requirePerm('DASHBOARD_VIEW'), (_req, res) => {
    res.json(getCpAdminDb().featureFlags);
  });

  r.post('/features', requirePerm('FEATURE_FLAG_UPDATE'), (req: CPAdminRequest, res) => {
    const b = req.body ?? {};
    const key = typeof b.featureKey === 'string' ? b.featureKey.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_') : '';
    if (!key) {
      res.status(400).json({ error: 'Feature key is required.' });
      return;
    }
    const adb = getCpAdminDb();
    if (adb.featureFlags.some((f) => f.featureKey === key)) {
      res.status(409).json({ error: 'Feature key already exists.' });
      return;
    }
    const flag = {
      id: cpAdminId('ff'),
      featureKey: key,
      featureName: String(b.featureName || key).trim().slice(0, 120),
      description: String(b.description || '').trim().slice(0, 255),
      enabled: Boolean(b.enabled),
      environment: (['production', 'staging', 'development'].includes(b.environment) ? b.environment : 'production') as 'production' | 'staging' | 'development',
      conditions: String(b.conditions || 'All authenticated users').slice(0, 200),
      updatedBy: req.cpAdmin!.email,
      updatedAt: new Date().toISOString(),
    };
    adb.featureFlags.push(flag);
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'FEATURE_FLAG_CREATE',
      module: 'FEATURES',
      resourceId: flag.featureKey,
      newConfig: flag,
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.status(201).json(flag);
  });

  r.put('/features/:id', requirePerm('FEATURE_FLAG_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const flag = adb.featureFlags.find((f) => f.id === req.params.id);
    if (!flag) {
      res.status(404).json({ error: 'Feature flag not found.' });
      return;
    }
    const prev = { enabled: flag.enabled, conditions: flag.conditions };
    if (typeof req.body?.enabled === 'boolean') flag.enabled = req.body.enabled;
    if (typeof req.body?.description === 'string') flag.description = req.body.description.slice(0, 255);
    if (typeof req.body?.conditions === 'string') flag.conditions = req.body.conditions.slice(0, 200);
    flag.updatedBy = req.cpAdmin!.email;
    flag.updatedAt = new Date().toISOString();
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'FEATURE_FLAG_UPDATE',
      module: 'FEATURES',
      resourceId: flag.featureKey,
      previousConfig: prev,
      newConfig: { enabled: flag.enabled, conditions: flag.conditions },
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(flag);
  });

  // --- AI Providers, Models & Budgets ---
  r.get('/ai/providers', requirePerm('AI_CONFIG_VIEW'), (_req, res) => {
    res.json(getCpAdminDb().aiProviders.map(toSafeProvider));
  });

  r.put('/ai/providers/:id', requirePerm('AI_CONFIG_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const p = adb.aiProviders.find((x) => x.id === req.params.id);
    if (!p) {
      res.status(404).json({ error: 'AI provider not found.' });
      return;
    }
    const b = req.body ?? {};
    if (typeof b.apiEndpoint === 'string' && !cpIsSafeUrl(b.apiEndpoint)) {
      res.status(400).json({ error: 'Invalid API endpoint URL.' });
      return;
    }
    if (typeof b.apiEndpoint === 'string') p.apiEndpoint = b.apiEndpoint.trim();
    if (typeof b.apiKey === 'string' && b.apiKey.trim()) {
      p.encryptedApiKey = cpEncryptSecret(b.apiKey);
      p.status = 'CONFIGURED';
    }
    if (b.clearApiKey === true) {
      p.encryptedApiKey = '';
      p.status = 'NOT_CONFIGURED';
      p.enabled = false;
    }
    if (typeof b.enabled === 'boolean') p.enabled = b.enabled;
    if (b.isDefault === true) {
      adb.aiProviders.forEach((x) => { x.isDefault = x.id === p.id; });
    }
    if (b.isFallback === true) {
      adb.aiProviders.forEach((x) => { x.isFallback = x.id === p.id; });
    }
    p.updatedAt = new Date().toISOString();
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'AI_PROVIDER_UPDATE',
      module: 'AI',
      resourceId: p.providerKey,
      newConfig: { enabled: p.enabled, isDefault: p.isDefault, isFallback: p.isFallback, apiKeyRotated: Boolean(b.apiKey) },
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(toSafeProvider(p));
  });

  r.post('/ai/providers/:id/test', requirePerm('AI_CONFIG_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const p = adb.aiProviders.find((x) => x.id === req.params.id);
    if (!p) {
      res.status(404).json({ error: 'AI provider not found.' });
      return;
    }
    p.lastTestedAt = new Date().toISOString();
    if (!p.encryptedApiKey) {
      p.status = 'NOT_CONFIGURED';
      p.lastError = 'No encrypted API key stored. Configure a key before testing live provider calls.';
    } else {
      p.status = 'CONFIGURED';
      p.lastError = null;
    }
    saveCpAdminDb(adb);
    res.json({
      provider: toSafeProvider(p),
      message: p.encryptedApiKey
        ? 'Encrypted credential verified locally. External live LLM call requires the standalone Spring AI backend.'
        : 'API key not configured.',
    });
  });

  r.get('/ai/models', requirePerm('AI_CONFIG_VIEW'), (_req, res) => {
    res.json(getCpAdminDb().aiModels);
  });

  r.post('/ai/models', requirePerm('AI_CONFIG_UPDATE'), (req: CPAdminRequest, res) => {
    const b = req.body ?? {};
    if (!b.modelName || !b.providerKey) {
      res.status(400).json({ error: 'Provider key and model name are required.' });
      return;
    }
    const adb = getCpAdminDb();
    const model = {
      id: cpAdminId('mdl'),
      providerKey: String(b.providerKey).trim(),
      modelName: String(b.modelName).trim(),
      modelType: (b.modelType === 'EMBEDDING' ? 'EMBEDDING' : 'CHAT') as 'CHAT' | 'EMBEDDING',
      enabled: Boolean(b.enabled),
      contextLimit: Math.max(1024, Number(b.contextLimit) || 128000),
      maxOutputTokens: Math.max(128, Number(b.maxOutputTokens) || 4096),
      defaultTemperature: Math.max(0, Math.min(2, Number(b.defaultTemperature) || 0.2)),
      timeoutMs: Math.max(1000, Number(b.timeoutMs) || 30000),
      maxRetries: Math.max(0, Math.min(5, Number(b.maxRetries) || 2)),
      inputCostPer1k: Math.max(0, Number(b.inputCostPer1k) || 0),
      outputCostPer1k: Math.max(0, Number(b.outputCostPer1k) || 0),
      updatedAt: new Date().toISOString(),
    };
    adb.aiModels.push(model);
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'AI_MODEL_CREATE',
      module: 'AI',
      resourceId: model.modelName,
      newConfig: model,
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.status(201).json(model);
  });

  r.put('/ai/models/:id', requirePerm('AI_CONFIG_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const m = adb.aiModels.find((x) => x.id === req.params.id);
    if (!m) {
      res.status(404).json({ error: 'Model not found.' });
      return;
    }
    const b = req.body ?? {};
    if (typeof b.enabled === 'boolean') m.enabled = b.enabled;
    if (b.contextLimit !== undefined) m.contextLimit = Math.max(1024, Number(b.contextLimit) || m.contextLimit);
    if (b.maxOutputTokens !== undefined) m.maxOutputTokens = Math.max(128, Number(b.maxOutputTokens) || m.maxOutputTokens);
    if (b.defaultTemperature !== undefined) m.defaultTemperature = Math.max(0, Math.min(2, Number(b.defaultTemperature)));
    m.updatedAt = new Date().toISOString();
    saveCpAdminDb(adb);
    res.json(m);
  });

  r.get('/ai/budgets', requirePerm('AI_CONFIG_VIEW'), (_req, res) => {
    res.json(getCpAdminDb().aiBudget);
  });

  r.put('/ai/budgets', requirePerm('AI_CONFIG_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const b = req.body ?? {};
    const prev = { ...adb.aiBudget };
    adb.aiBudget = {
      dailyTokenLimit: Math.max(0, Number(b.dailyTokenLimit ?? adb.aiBudget.dailyTokenLimit)),
      monthlyTokenLimit: Math.max(0, Number(b.monthlyTokenLimit ?? adb.aiBudget.monthlyTokenLimit)),
      dailySpendLimit: Math.max(0, Number(b.dailySpendLimit ?? adb.aiBudget.dailySpendLimit)),
      monthlySpendLimit: Math.max(0, Number(b.monthlySpendLimit ?? adb.aiBudget.monthlySpendLimit)),
      perUserDailyTokens: Math.max(0, Number(b.perUserDailyTokens ?? adb.aiBudget.perUserDailyTokens)),
      warningThresholdPct: Math.max(1, Math.min(100, Number(b.warningThresholdPct ?? adb.aiBudget.warningThresholdPct))),
      hardLimitEnabled: typeof b.hardLimitEnabled === 'boolean' ? b.hardLimitEnabled : adb.aiBudget.hardLimitEnabled,
      updatedAt: new Date().toISOString(),
    };
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'AI_BUDGET_UPDATE',
      module: 'AI',
      previousConfig: prev,
      newConfig: adb.aiBudget,
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(adb.aiBudget);
  });

  // --- Agents Control & Execution Monitoring ---
  r.get('/agents', requirePerm('AGENT_VIEW'), (_req, res) => {
    res.json(getCpAdminDb().agentConfigs);
  });

  r.put('/agents/:id', requirePerm('AGENT_CONTROL'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const a = adb.agentConfigs.find((x) => x.id === req.params.id);
    if (!a) {
      res.status(404).json({ error: 'Agent not found.' });
      return;
    }
    const b = req.body ?? {};
    const prev = { enabled: a.enabled, modelName: a.modelName, priority: a.priority, maxRetries: a.maxRetries };
    if (typeof b.enabled === 'boolean') a.enabled = b.enabled;
    if (typeof b.providerKey === 'string') a.providerKey = b.providerKey.trim();
    if (typeof b.modelName === 'string') a.modelName = b.modelName.trim();
    if (b.priority !== undefined) a.priority = Math.max(1, Math.min(10, Number(b.priority) || a.priority));
    if (b.maxRetries !== undefined) a.maxRetries = Math.max(0, Math.min(5, Number(b.maxRetries) || a.maxRetries));
    if (b.dailyRunLimit !== undefined) a.dailyRunLimit = Math.max(1, Number(b.dailyRunLimit) || a.dailyRunLimit);
    if (typeof b.scheduleCron === 'string') a.scheduleCron = b.scheduleCron.trim();
    a.updatedAt = new Date().toISOString();
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'AGENT_UPDATE',
      module: 'AGENTS',
      resourceId: a.id,
      previousConfig: prev,
      newConfig: { enabled: a.enabled, modelName: a.modelName, priority: a.priority },
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(a);
  });

  for (const action of ['start', 'pause', 'resume', 'stop', 'restart'] as const) {
    r.post(`/agents/:id/${action}`, requirePerm('AGENT_CONTROL'), (req: CPAdminRequest, res) => {
      const adb = getCpAdminDb();
      const a = adb.agentConfigs.find((x) => x.id === req.params.id);
      if (!a) {
        res.status(404).json({ error: 'Agent not found.' });
        return;
      }
      if (action === 'pause') a.status = 'PAUSED';
      else if (action === 'stop') a.status = 'STOPPED';
      else {
        a.enabled = true;
        a.status = 'IDLE';
      }
      a.updatedAt = new Date().toISOString();
      appendAdminAudit(adb, {
        adminId: req.cpAdmin!.sub,
        adminEmail: req.cpAdmin!.email,
        adminRole: req.cpAdmin!.role,
        action: `AGENT_${action.toUpperCase()}`,
        module: 'AGENTS',
        resourceId: a.id,
        newConfig: { status: a.status, enabled: a.enabled },
        ipAddress: req.ip || '',
      });
      saveCpAdminDb(adb);
      res.json(a);
    });
  }

  r.get('/agents/runs', requirePerm('AGENT_VIEW'), (_req, res) => {
    res.json(getCpDb().agentLogs.slice(0, 100));
  });

  // --- Job Sources ---
  r.get('/job-sources', requirePerm('JOB_SOURCE_VIEW'), (_req, res) => {
    const adb = getCpAdminDb();
    res.json({ sources: adb.jobSources, logs: adb.jobSourceSyncLogs.slice(0, 50) });
  });

  r.put('/job-sources/:id', requirePerm('JOB_SOURCE_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const s = adb.jobSources.find((x) => x.id === req.params.id);
    if (!s) {
      res.status(404).json({ error: 'Job source not found.' });
      return;
    }
    const b = req.body ?? {};
    if (typeof b.enabled === 'boolean') s.enabled = b.enabled;
    if (b.pollingIntervalMinutes !== undefined) s.pollingIntervalMinutes = Math.max(15, Number(b.pollingIntervalMinutes) || 60);
    if (b.resultLimit !== undefined) s.resultLimit = Math.max(1, Math.min(200, Number(b.resultLimit) || 50));
    if (b.retryLimit !== undefined) s.retryLimit = Math.max(0, Math.min(5, Number(b.retryLimit) || 2));
    if (typeof b.dedupEnabled === 'boolean') s.dedupEnabled = b.dedupEnabled;
    if (typeof b.testSlug === 'string') s.testSlug = b.testSlug.trim().slice(0, 80);
    s.updatedAt = new Date().toISOString();
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'JOB_SOURCE_UPDATE',
      module: 'JOB_SOURCES',
      resourceId: s.id,
      newConfig: { enabled: s.enabled, pollingIntervalMinutes: s.pollingIntervalMinutes },
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(s);
  });

  r.post('/job-sources/:id/test', requirePerm('JOB_SOURCE_UPDATE'), async (req: CPAdminRequest, res) => {
    const started = Date.now();
    const adb = getCpAdminDb();
    const s = adb.jobSources.find((x) => x.id === req.params.id);
    if (!s) {
      res.status(404).json({ error: 'Job source not found.' });
      return;
    }
    if (!s.supportedInCurrentEnv) {
      adb.jobSourceSyncLogs.unshift({
        id: cpAdminId('jsl'),
        sourceId: s.id,
        status: 'UNSUPPORTED',
        itemsFetched: 0,
        itemsAdded: 0,
        durationMs: Date.now() - started,
        errorMessage: 'Connector not implemented/configured in this runtime environment.',
        createdAt: new Date().toISOString(),
      });
      saveCpAdminDb(adb);
      res.json({ ok: false, source: s, message: `${s.displayName} is not connected in this environment.` });
      return;
    }
    const slug = (typeof req.body?.slug === 'string' ? req.body.slug.trim() : s.testSlug).toLowerCase();
    if (!cpIsValidAtsSlug(slug)) {
      res.status(400).json({ error: 'Provide a valid alphanumeric ATS board slug to test.' });
      return;
    }
    try {
      const url =
        s.id === 'greenhouse'
          ? `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(slug)}/jobs`
          : `https://api.lever.co/v0/postings/${encodeURIComponent(slug)}?mode=json&limit=5`;
      const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = (await resp.json()) as { jobs?: unknown[] } | unknown[];
      const count = Array.isArray(json) ? json.length : Array.isArray(json.jobs) ? json.jobs.length : 0;
      s.status = 'CONNECTED';
      s.testSlug = slug;
      s.lastSyncAt = new Date().toISOString();
      s.lastError = null;
      adb.jobSourceSyncLogs.unshift({
        id: cpAdminId('jsl'),
        sourceId: s.id,
        status: 'SUCCESS',
        itemsFetched: count,
        itemsAdded: 0,
        durationMs: Date.now() - started,
        errorMessage: null,
        createdAt: new Date().toISOString(),
      });
      saveCpAdminDb(adb);
      res.json({ ok: true, source: s, message: `Connected to ${s.displayName} (${slug}) — ${count} live listing(s) reachable.` });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Request failed';
      s.status = 'ERROR';
      s.lastError = msg;
      adb.jobSourceSyncLogs.unshift({
        id: cpAdminId('jsl'),
        sourceId: s.id,
        status: 'FAILED',
        itemsFetched: 0,
        itemsAdded: 0,
        durationMs: Date.now() - started,
        errorMessage: msg,
        createdAt: new Date().toISOString(),
      });
      saveCpAdminDb(adb);
      res.json({ ok: false, source: s, message: `Connection failed: ${msg}` });
    }
  });

  // --- Explainable Matching Weights ---
  r.get('/matching/config', requirePerm('DASHBOARD_VIEW'), (_req, res) => {
    res.json(getCpAdminDb().matchingConfig);
  });

  r.put('/matching/config', requirePerm('MATCHING_UPDATE'), (req: CPAdminRequest, res) => {
    const b = req.body ?? {};
    const cfg = {
      technicalSkillsPct: Math.round(Number(b.technicalSkillsPct ?? 0)),
      experiencePct: Math.round(Number(b.experiencePct ?? 0)),
      roleRelevancePct: Math.round(Number(b.roleRelevancePct ?? 0)),
      locationPct: Math.round(Number(b.locationPct ?? 0)),
      employmentPrefPct: Math.round(Number(b.employmentPrefPct ?? 0)),
      otherPrefPct: Math.round(Number(b.otherPrefPct ?? 0)),
      minMatchThreshold: Math.max(0, Math.min(100, Math.round(Number(b.minMatchThreshold ?? 60)))),
      updatedAt: new Date().toISOString(),
    };
    const values = [cfg.technicalSkillsPct, cfg.experiencePct, cfg.roleRelevancePct, cfg.locationPct, cfg.employmentPrefPct, cfg.otherPrefPct];
    if (values.some((v) => !Number.isFinite(v) || v < 0)) {
      res.status(400).json({ error: 'All weights must be non-negative integers.' });
      return;
    }
    const sum = values.reduce((a, c) => a + c, 0);
    if (sum !== 100) {
      res.status(400).json({ error: `Scoring weights must total exactly 100% (currently ${sum}%).` });
      return;
    }
    const adb = getCpAdminDb();
    const prev = { ...adb.matchingConfig };
    adb.matchingConfig = cfg;
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'MATCHING_WEIGHTS_UPDATE',
      module: 'MATCHING',
      previousConfig: prev,
      newConfig: cfg,
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(cfg);
  });

  // --- Prompt Management & Immutable Versioning ---
  r.get('/prompts', requirePerm('DASHBOARD_VIEW'), (_req, res) => {
    res.json(getCpAdminDb().prompts);
  });

  r.post('/prompts/:id/versions', requirePerm('PROMPT_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const p = adb.prompts.find((x) => x.id === req.params.id);
    if (!p) {
      res.status(404).json({ error: 'Prompt not found.' });
      return;
    }
    const text = typeof req.body?.systemPrompt === 'string' ? req.body.systemPrompt.trim() : '';
    if (text.length < 10) {
      res.status(400).json({ error: 'System prompt must be at least 10 characters.' });
      return;
    }
    const nextNum = Math.max(0, ...p.versions.map((v) => v.versionNumber)) + 1;
    p.versions.unshift({
      versionNumber: nextNum,
      status: 'APPROVED',
      systemPrompt: text.slice(0, 8000),
      variables: Array.isArray(req.body?.variables) ? req.body.variables.map(String) : [],
      changeNote: String(req.body?.changeNote || '').slice(0, 240),
      createdBy: req.cpAdmin!.email,
      createdAt: new Date().toISOString(),
    });
    p.updatedAt = new Date().toISOString();
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'PROMPT_VERSION_CREATE',
      module: 'PROMPTS',
      resourceId: `${p.id}:v${nextNum}`,
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.status(201).json(p);
  });

  r.post('/prompts/:id/activate', requirePerm('PROMPT_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const p = adb.prompts.find((x) => x.id === req.params.id);
    const verNum = Number(req.body?.versionNumber);
    const ver = p?.versions.find((v) => v.versionNumber === verNum);
    if (!p || !ver) {
      res.status(404).json({ error: 'Prompt version not found.' });
      return;
    }
    const prevVer = p.activeVersion;
    p.versions.forEach((v) => {
      if (v.status === 'ACTIVE') v.status = 'ARCHIVED';
    });
    ver.status = 'ACTIVE';
    p.activeVersion = verNum;
    p.updatedAt = new Date().toISOString();
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'PROMPT_ACTIVATE',
      module: 'PROMPTS',
      resourceId: p.id,
      previousConfig: { activeVersion: prevVer },
      newConfig: { activeVersion: verNum },
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(p);
  });

  // --- Automation Policies ---
  r.get('/automation/policies', requirePerm('DASHBOARD_VIEW'), (_req, res) => {
    res.json(getCpAdminDb().automationPolicy);
  });

  r.put('/automation/policies', requirePerm('AUTOMATION_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const prev = { ...adb.automationPolicy };
    const b = req.body ?? {};
    adb.automationPolicy = {
      globalPause: typeof b.globalPause === 'boolean' ? b.globalPause : adb.automationPolicy.globalPause,
      defaultMode: (['MANUAL', 'ASSISTED', 'AUTOMATIC'].includes(b.defaultMode) ? b.defaultMode : adb.automationPolicy.defaultMode) as 'MANUAL' | 'ASSISTED' | 'AUTOMATIC',
      autoDiscoveryEnabled: typeof b.autoDiscoveryEnabled === 'boolean' ? b.autoDiscoveryEnabled : adb.automationPolicy.autoDiscoveryEnabled,
      autoAnalysisEnabled: typeof b.autoAnalysisEnabled === 'boolean' ? b.autoAnalysisEnabled : adb.automationPolicy.autoAnalysisEnabled,
      autoMatchingEnabled: typeof b.autoMatchingEnabled === 'boolean' ? b.autoMatchingEnabled : adb.automationPolicy.autoMatchingEnabled,
      autoResumeTailorEnabled: typeof b.autoResumeTailorEnabled === 'boolean' ? b.autoResumeTailorEnabled : adb.automationPolicy.autoResumeTailorEnabled,
      autoCoverLetterEnabled: typeof b.autoCoverLetterEnabled === 'boolean' ? b.autoCoverLetterEnabled : adb.automationPolicy.autoCoverLetterEnabled,
      autoSubmissionEnabled: typeof b.autoSubmissionEnabled === 'boolean' ? b.autoSubmissionEnabled : adb.automationPolicy.autoSubmissionEnabled,
      dailyJobLimit: Math.max(1, Number(b.dailyJobLimit ?? adb.automationPolicy.dailyJobLimit)),
      dailyPrepLimit: Math.max(1, Number(b.dailyPrepLimit ?? adb.automationPolicy.dailyPrepLimit)),
      dailySubmitLimit: Math.max(0, Number(b.dailySubmitLimit ?? adb.automationPolicy.dailySubmitLimit)),
      minMatchScore: Math.max(0, Math.min(100, Number(b.minMatchScore ?? adb.automationPolicy.minMatchScore))),
      blockedCompanies: Array.isArray(b.blockedCompanies) ? b.blockedCompanies.map((s: string) => String(s).trim()).filter(Boolean) : adb.automationPolicy.blockedCompanies,
      updatedAt: new Date().toISOString(),
    };
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'AUTOMATION_POLICY_UPDATE',
      module: 'AUTOMATION',
      previousConfig: prev,
      newConfig: adb.automationPolicy,
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(adb.automationPolicy);
  });

  r.post('/automation/pause-all', requirePerm('AUTOMATION_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    adb.automationPolicy.globalPause = true;
    adb.automationPolicy.updatedAt = new Date().toISOString();
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'AUTOMATION_EMERGENCY_PAUSE',
      module: 'AUTOMATION',
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(adb.automationPolicy);
  });

  r.post('/automation/resume-all', requirePerm('AUTOMATION_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    adb.automationPolicy.globalPause = false;
    adb.automationPolicy.updatedAt = new Date().toISOString();
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'AUTOMATION_EMERGENCY_RESUME',
      module: 'AUTOMATION',
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(adb.automationPolicy);
  });

  // --- Notifications, Integrations & RAG ---
  r.get('/notifications/config', requirePerm('DASHBOARD_VIEW'), (_req, res) => {
    const adb = getCpAdminDb();
    res.json({ config: adb.notificationConfig, templates: adb.notificationTemplates });
  });

  r.put('/notifications/config', requirePerm('NOTIFICATION_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    adb.notificationConfig = { ...adb.notificationConfig, ...(req.body ?? {}), updatedAt: new Date().toISOString() };
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'NOTIFICATION_CONFIG_UPDATE',
      module: 'NOTIFICATIONS',
      newConfig: adb.notificationConfig,
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(adb.notificationConfig);
  });

  r.put('/notifications/templates/:id', requirePerm('NOTIFICATION_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const t = adb.notificationTemplates.find((x) => x.id === req.params.id);
    if (!t) {
      res.status(404).json({ error: 'Template not found.' });
      return;
    }
    if (typeof req.body?.subject === 'string') t.subject = req.body.subject.slice(0, 200);
    if (typeof req.body?.body === 'string') t.body = req.body.body.slice(0, 2000);
    if (typeof req.body?.enabled === 'boolean') t.enabled = req.body.enabled;
    t.updatedAt = new Date().toISOString();
    saveCpAdminDb(adb);
    res.json(t);
  });

  r.get('/integrations', requirePerm('DASHBOARD_VIEW'), (_req, res) => {
    res.json(getCpAdminDb().integrations.map(toSafeIntegration));
  });

  r.put('/integrations/:id', requirePerm('INTEGRATION_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const item = adb.integrations.find((x) => x.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Integration not found.' });
      return;
    }
    const b = req.body ?? {};
    if (typeof b.enabled === 'boolean') item.enabled = b.enabled;
    if (typeof b.endpointUrl === 'string' && cpIsSafeUrl(b.endpointUrl)) item.endpointUrl = b.endpointUrl.trim();
    if (typeof b.credential === 'string' && b.credential.trim()) {
      item.encryptedCredential = cpEncryptSecret(b.credential);
    }
    item.updatedAt = new Date().toISOString();
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'INTEGRATION_UPDATE',
      module: 'INTEGRATIONS',
      resourceId: item.id,
      newConfig: { enabled: item.enabled, endpointUrl: item.endpointUrl },
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(toSafeIntegration(item));
  });

  r.get('/rag/config', requirePerm('AI_CONFIG_VIEW'), (_req, res) => {
    res.json(getCpAdminDb().ragConfig);
  });

  r.put('/rag/config', requirePerm('AI_CONFIG_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const b = req.body ?? {};
    adb.ragConfig = {
      ...adb.ragConfig,
      embeddingProvider: typeof b.embeddingProvider === 'string' ? b.embeddingProvider.trim() : adb.ragConfig.embeddingProvider,
      embeddingModel: typeof b.embeddingModel === 'string' ? b.embeddingModel.trim() : adb.ragConfig.embeddingModel,
      chunkSize: Math.max(100, Math.min(4000, Number(b.chunkSize ?? adb.ragConfig.chunkSize))),
      chunkOverlap: Math.max(0, Math.min(1000, Number(b.chunkOverlap ?? adb.ragConfig.chunkOverlap))),
      topK: Math.max(1, Math.min(25, Number(b.topK ?? adb.ragConfig.topK))),
      similarityThreshold: Math.max(0, Math.min(1, Number(b.similarityThreshold ?? adb.ragConfig.similarityThreshold))),
      updatedAt: new Date().toISOString(),
    };
    saveCpAdminDb(adb);
    res.json(adb.ragConfig);
  });

  // --- Maintenance, Security, Sessions & Audit Logs ---
  r.get('/system/maintenance', requirePerm('DASHBOARD_VIEW'), (_req, res) => {
    res.json(getCpAdminDb().maintenance);
  });

  r.put('/system/maintenance', requirePerm('MAINTENANCE_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const prev = { ...adb.maintenance };
    const b = req.body ?? {};
    adb.maintenance = {
      enabled: typeof b.enabled === 'boolean' ? b.enabled : adb.maintenance.enabled,
      message: typeof b.message === 'string' && b.message.trim() ? b.message.trim().slice(0, 500) : adb.maintenance.message,
      scheduledStart: typeof b.scheduledStart === 'string' ? b.scheduledStart.trim() : adb.maintenance.scheduledStart,
      scheduledEnd: typeof b.scheduledEnd === 'string' ? b.scheduledEnd.trim() : adb.maintenance.scheduledEnd,
      allowAdminBypass: typeof b.allowAdminBypass === 'boolean' ? b.allowAdminBypass : adb.maintenance.allowAdminBypass,
      updatedAt: new Date().toISOString(),
    };
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'MAINTENANCE_UPDATE',
      module: 'SYSTEM',
      previousConfig: prev,
      newConfig: adb.maintenance,
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(adb.maintenance);
  });

  r.get('/system/security', requirePerm('SECURITY_CONFIG_UPDATE'), (_req, res) => {
    res.json(getCpAdminDb().securityPolicy);
  });

  r.put('/system/security', requirePerm('SECURITY_CONFIG_UPDATE'), (req: CPAdminRequest, res) => {
    const adb = getCpAdminDb();
    const prev = { ...adb.securityPolicy };
    const b = req.body ?? {};
    adb.securityPolicy = {
      ...adb.securityPolicy,
      registrationEnabled: typeof b.registrationEnabled === 'boolean' ? b.registrationEnabled : adb.securityPolicy.registrationEnabled,
      emailVerificationRequired: typeof b.emailVerificationRequired === 'boolean' ? b.emailVerificationRequired : adb.securityPolicy.emailVerificationRequired,
      minPasswordLength: Math.max(8, Math.min(64, Number(b.minPasswordLength ?? adb.securityPolicy.minPasswordLength))),
      accessTokenMinutes: Math.max(5, Math.min(240, Number(b.accessTokenMinutes ?? adb.securityPolicy.accessTokenMinutes))),
      refreshTokenDays: Math.max(1, Math.min(30, Number(b.refreshTokenDays ?? adb.securityPolicy.refreshTokenDays))),
      loginRateLimitMax: Math.max(3, Math.min(50, Number(b.loginRateLimitMax ?? adb.securityPolicy.loginRateLimitMax))),
      apiRateLimitPerMinute: Math.max(20, Math.min(1000, Number(b.apiRateLimitPerMinute ?? adb.securityPolicy.apiRateLimitPerMinute))),
      corsAllowedOrigins: typeof b.corsAllowedOrigins === 'string' ? b.corsAllowedOrigins.trim() : adb.securityPolicy.corsAllowedOrigins,
      maxUploadSizeMb: Math.max(1, Math.min(50, Number(b.maxUploadSizeMb ?? adb.securityPolicy.maxUploadSizeMb))),
      auditLogRetentionDays: Math.max(30, Number(b.auditLogRetentionDays ?? adb.securityPolicy.auditLogRetentionDays)),
      agentLogRetentionDays: Math.max(7, Number(b.agentLogRetentionDays ?? adb.securityPolicy.agentLogRetentionDays)),
      backupEnabled: typeof b.backupEnabled === 'boolean' ? b.backupEnabled : adb.securityPolicy.backupEnabled,
      backupSchedule: typeof b.backupSchedule === 'string' ? b.backupSchedule.trim() : adb.securityPolicy.backupSchedule,
      updatedAt: new Date().toISOString(),
    };
    appendAdminAudit(adb, {
      adminId: req.cpAdmin!.sub,
      adminEmail: req.cpAdmin!.email,
      adminRole: req.cpAdmin!.role,
      action: 'SECURITY_POLICY_UPDATE',
      module: 'SECURITY',
      previousConfig: prev,
      newConfig: adb.securityPolicy,
      ipAddress: req.ip || '',
    });
    saveCpAdminDb(adb);
    res.json(adb.securityPolicy);
  });

  r.get('/sessions', requirePerm('USER_VIEW'), (_req, res) => {
    const db = getCpDb();
    const list = db.refreshTokens
      .filter((t) => !t.revoked)
      .map((t) => {
        const u = db.users.find((x) => x.id === t.userId);
        return {
          tokenId: t.tokenId,
          userId: t.userId,
          email: u?.email || 'unknown',
          role: u ? getUserRole(u) : 'USER',
          createdAt: t.createdAt,
          expiresAt: t.expiresAt,
        };
      });
    res.json(list);
  });

  r.get('/audit-logs', requirePerm('AUDIT_LOG_VIEW'), (req, res) => {
    const moduleFilter = typeof req.query.module === 'string' ? req.query.module : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    let logs = getCpAdminDb().auditLogs;
    if (moduleFilter) logs = logs.filter((l) => l.module === moduleFilter);
    if (q) {
      logs = logs.filter(
        (l) =>
          l.action.toLowerCase().includes(q) ||
          l.adminEmail.toLowerCase().includes(q) ||
          l.resourceId.toLowerCase().includes(q)
      );
    }
    res.json(logs);
  });

  r.get('/audit-logs/export', requirePerm('AUDIT_LOG_VIEW'), (_req, res) => {
    const rows = getCpAdminDb().auditLogs;
    const header = 'id,createdAt,adminEmail,adminRole,module,action,resourceId,result,reason';
    const body = rows.map((l) =>
      [l.id, l.createdAt, l.adminEmail, l.adminRole, l.module, l.action, l.resourceId, l.result, l.reason]
        .map(csvEscape)
        .join(',')
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="careerpilot-admin-audit-logs.csv"');
    res.send([header, ...body].join('\n'));
  });

  r.get('/analytics/overview', requirePerm('ANALYTICS_VIEW'), (_req, res) => {
    const db = getCpDb();
    const adb = getCpAdminDb();
    res.json({
      totals: {
        users: db.users.length,
        jobs: db.jobs.length,
        resumes: db.resumes.length,
        coverLetters: db.coverLetters.length,
        applications: db.applications.length,
        interviews: db.interviews.length,
        agentRuns: db.agentLogs.length,
        auditLogs: adb.auditLogs.length,
      },
      agentPerformance: adb.agentConfigs.map((a) => {
        const runs = db.agentLogs.filter((l) => l.agentId === a.id);
        return {
          agent: a.name,
          totalRuns: runs.length,
          completed: runs.filter((x) => x.status === 'COMPLETED').length,
          failed: runs.filter((x) => x.status === 'FAILED').length,
          avgDurationMs: runs.length ? Math.round(runs.reduce((s, x) => s + x.durationMs, 0) / runs.length) : 0,
        };
      }),
      sourceCounts: adb.jobSources.map((s) => ({
        source: s.displayName,
        jobs: db.jobs.filter((j) => j.externalSource.toLowerCase() === s.id.toLowerCase()).length,
        status: s.status,
      })),
    });
  });

  r.get('/system/health', requirePerm('DASHBOARD_VIEW'), (_req, res) => {
    const maint = isCpMaintenanceActive();
    res.json({
      status: maint.active ? 'MAINTENANCE' : 'UP',
      uptimeSec: Math.round(process.uptime()),
      memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
      nodeVersion: process.version,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/v1/admin', r);
}
