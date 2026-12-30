import { useCallback, useEffect, useState } from 'react';
import { Download, History, RefreshCw, RotateCcw, Save } from 'lucide-react';
import type {
  CPAdminAuditLog,
  CPSecurityPolicyConfig,
  CPSystemSetting,
  CPSystemSettingVersion,
} from '../../../types/careerpilotAdmin';
import { cpAdminApi, cpAdminExtractError, type CPAdminIdentity, type CPAdminSessionRow } from '../api/cpAdminApi';
import { hasAdminPerm } from '../components/CPAdminLayout';
import {
  AdminBadge,
  AdminBanner,
  AdminCard,
  AdminEmpty,
  AdminLoading,
  AdminPageHeader,
  AdminToggle,
  adminBtnPrimaryCls,
  adminBtnSecondaryCls,
  adminInputCls,
  statusTone,
} from '../components/CPAdminUI';

export function CPAdminSecurityPolicyPage({ mode = 'security' }: { mode?: 'security' | 'retention' }) {
  const [policy, setPolicy] = useState<CPSecurityPolicyConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        setPolicy(await cpAdminApi.system.getSecurity());
      } catch (e) {
        setMsg({ tone: 'error', text: cpAdminExtractError(e) });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const save = async () => {
    if (!policy) return;
    try {
      setPolicy(await cpAdminApi.system.updateSecurity(policy));
      setMsg({ tone: 'success', text: mode === 'retention' ? 'Retention & backup policy saved.' : 'Security policy saved.' });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  if (loading || !policy) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader
        title={mode === 'retention' ? 'Data Retention & Backups' : 'Security Policy'}
        subtitle={
          mode === 'retention'
            ? 'Configure log retention windows and backup schedule policies.'
            : 'Enforce registration controls, password complexity, rate limits, and token lifetimes.'
        }
      />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      <AdminCard title={mode === 'retention' ? 'Retention Windows' : 'Authentication & Rate Limits'}>
        {mode === 'security' ? (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2.5 text-[#F4F6FA]">
                <AdminToggle
                  checked={policy.registrationEnabled}
                  onChange={(registrationEnabled) => setPolicy({ ...policy, registrationEnabled })}
                />
                Allow Public User Registration
              </label>
              <label className="flex items-center gap-2.5 text-[#F4F6FA]">
                <AdminToggle
                  checked={policy.emailVerificationRequired}
                  onChange={(emailVerificationRequired) => setPolicy({ ...policy, emailVerificationRequired })}
                />
                Require Email Verification
              </label>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-[#A5B0C0]">Min Password Length</label>
                <input type="number" className={adminInputCls} value={policy.minPasswordLength} onChange={(e) => setPolicy({ ...policy, minPasswordLength: Number(e.target.value) })} />
              </div>
              <div>
                <label className="mb-1 block text-[#A5B0C0]">Access Token TTL (min)</label>
                <input type="number" className={adminInputCls} value={policy.accessTokenMinutes} onChange={(e) => setPolicy({ ...policy, accessTokenMinutes: Number(e.target.value) })} />
              </div>
              <div>
                <label className="mb-1 block text-[#A5B0C0]">Refresh Token TTL (days)</label>
                <input type="number" className={adminInputCls} value={policy.refreshTokenDays} onChange={(e) => setPolicy({ ...policy, refreshTokenDays: Number(e.target.value) })} />
              </div>
              <div>
                <label className="mb-1 block text-[#A5B0C0]">Login Rate Limit (max attempts)</label>
                <input type="number" className={adminInputCls} value={policy.loginRateLimitMax} onChange={(e) => setPolicy({ ...policy, loginRateLimitMax: Number(e.target.value) })} />
              </div>
              <div>
                <label className="mb-1 block text-[#A5B0C0]">API Rate Limit (req/min)</label>
                <input type="number" className={adminInputCls} value={policy.apiRateLimitPerMinute} onChange={(e) => setPolicy({ ...policy, apiRateLimitPerMinute: Number(e.target.value) })} />
              </div>
              <div>
                <label className="mb-1 block text-[#A5B0C0]">Max Upload Size (MB)</label>
                <input type="number" className={adminInputCls} value={policy.maxUploadSizeMb} onChange={(e) => setPolicy({ ...policy, maxUploadSizeMb: Number(e.target.value) })} />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[#A5B0C0]">CORS Allowed Origins</label>
              <input className={adminInputCls} value={policy.corsAllowedOrigins} onChange={(e) => setPolicy({ ...policy, corsAllowedOrigins: e.target.value })} />
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <label className="flex items-center gap-2.5 text-[#F4F6FA]">
              <AdminToggle
                checked={policy.backupEnabled}
                onChange={(backupEnabled) => setPolicy({ ...policy, backupEnabled })}
              />
              Enable Scheduled Backups Policy
            </label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[#A5B0C0]">Audit Log Retention (days)</label>
                <input type="number" className={adminInputCls} value={policy.auditLogRetentionDays} onChange={(e) => setPolicy({ ...policy, auditLogRetentionDays: Number(e.target.value) })} />
              </div>
              <div>
                <label className="mb-1 block text-[#A5B0C0]">Agent Log Retention (days)</label>
                <input type="number" className={adminInputCls} value={policy.agentLogRetentionDays} onChange={(e) => setPolicy({ ...policy, agentLogRetentionDays: Number(e.target.value) })} />
              </div>
              <div>
                <label className="mb-1 block text-[#A5B0C0]">Backup Cron Schedule</label>
                <input className={adminInputCls} value={policy.backupSchedule} onChange={(e) => setPolicy({ ...policy, backupSchedule: e.target.value })} />
              </div>
            </div>
          </div>
        )}

        <div className="mt-5">
          <button type="button" onClick={() => void save()} className={adminBtnPrimaryCls}>
            <Save className="h-3.5 w-3.5" />
            Save Policy
          </button>
        </div>
      </AdminCard>
    </div>
  );
}

export function CPAdminSessionsPage({ admin }: { admin: CPAdminIdentity }) {
  const [sessions, setSessions] = useState<CPAdminSessionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const canRevoke = hasAdminPerm(admin, 'USER_SUSPEND');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSessions(await cpAdminApi.system.sessions());
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const revokeAllForUser = async (userId: string, email: string) => {
    try {
      const r = await cpAdminApi.users.revokeSessions(userId);
      setMsg({ tone: 'success', text: `Revoked ${r.revokedSessions} session(s) for ${email}.` });
      void load();
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  if (loading) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader
        title="Active Sessions"
        subtitle="Inspect active CareerPilot refresh tokens and revoke user sessions."
        actions={
          <button type="button" onClick={() => void load()} className={adminBtnSecondaryCls}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        }
      />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      <AdminCard title={`Active Refresh Sessions (${sessions.length})`}>
        {sessions.length === 0 ? (
          <AdminEmpty title="No active sessions" subtitle="Active user and admin sessions appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#303B4A] text-[11px] uppercase text-[#A5B0C0]">
                <tr>
                  <th className="py-2 pr-3">Account</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Created</th>
                  <th className="py-2 pr-3">Expires</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#303B4A]/50">
                {sessions.map((s) => (
                  <tr key={s.tokenId}>
                    <td className="py-2.5 pr-3 font-medium text-[#F4F6FA]">{s.email}</td>
                    <td className="py-2.5 pr-3"><AdminBadge label={s.role} tone="accent" /></td>
                    <td className="py-2.5 pr-3 text-[#A5B0C0]">{new Date(s.createdAt).toLocaleString()}</td>
                    <td className="py-2.5 pr-3 text-[#A5B0C0]">{new Date(s.expiresAt).toLocaleString()}</td>
                    <td className="py-2.5 text-right">
                      {canRevoke && (
                        <button
                          type="button"
                          onClick={() => void revokeAllForUser(s.userId, s.email)}
                          className={adminBtnSecondaryCls}
                        >
                          Revoke User
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}

export function CPAdminAuditLogsPage() {
  const [logs, setLogs] = useState<CPAdminAuditLog[]>([]);
  const [q, setQ] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setLogs(await cpAdminApi.audits.list({ q: q || undefined, module: moduleFilter || undefined }));
    } catch (e) {
      setError(cpAdminExtractError(e));
    } finally {
      setLoading(false);
    }
  }, [q, moduleFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const exportCsv = async () => {
    try {
      await cpAdminApi.audits.downloadCsv();
    } catch (e) {
      setError(cpAdminExtractError(e));
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Audit Logs"
        subtitle="Immutable record of administrative operations (secrets are automatically redacted)."
        actions={
          <button type="button" onClick={() => void exportCsv()} className={adminBtnPrimaryCls}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        }
      />
      {error && <AdminBanner tone="error" message={error} onDismiss={() => setError('')} />}

      <AdminCard>
        <div className="mb-4 flex flex-wrap gap-3">
          <input className={`${adminInputCls} max-w-xs`} placeholder="Search action, actor, resource..." value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={`${adminInputCls} max-w-[180px]`} value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)}>
            <option value="">All Modules</option>
            <option value="AUTH">AUTH</option>
            <option value="USERS">USERS</option>
            <option value="ROLES">ROLES</option>
            <option value="CONFIG">CONFIG</option>
            <option value="FEATURES">FEATURES</option>
            <option value="AI">AI</option>
            <option value="AGENTS">AGENTS</option>
            <option value="JOB_SOURCES">JOB_SOURCES</option>
            <option value="MATCHING">MATCHING</option>
            <option value="PROMPTS">PROMPTS</option>
            <option value="AUTOMATION">AUTOMATION</option>
            <option value="SECURITY">SECURITY</option>
            <option value="SYSTEM">SYSTEM</option>
          </select>
        </div>

        {loading ? (
          <AdminLoading />
        ) : logs.length === 0 ? (
          <AdminEmpty title="No matching audit records" subtitle="Adjust filters or make a configuration change." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#303B4A] text-[11px] uppercase text-[#A5B0C0]">
                <tr>
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">Module</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2 pr-3">Actor</th>
                  <th className="py-2 pr-3">Resource</th>
                  <th className="py-2">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#303B4A]/50">
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 pr-3 text-[#A5B0C0] whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                    <td className="py-2 pr-3"><AdminBadge label={l.module} tone="accent" /></td>
                    <td className="py-2 pr-3 font-medium text-[#F4F6FA]">{l.action}</td>
                    <td className="py-2 pr-3 text-[#A5B0C0]">{l.adminEmail}</td>
                    <td className="py-2 pr-3 text-[#A5B0C0]">{l.resourceId || '—'}</td>
                    <td className="py-2"><AdminBadge label={l.result} tone={statusTone(l.result)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}

export function CPAdminSettingsPage({ admin }: { admin: CPAdminIdentity }) {
  const [settings, setSettings] = useState<CPSystemSetting[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [historyKey, setHistoryKey] = useState<string | null>(null);
  const [history, setHistory] = useState<CPSystemSettingVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const canEdit = hasAdminPerm(admin, 'SYSTEM_CONFIG_UPDATE');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await cpAdminApi.settings.list();
      setSettings(list);
      const d: Record<string, string> = {};
      list.forEach((s) => {
        d[s.key] = typeof s.value === 'string' ? s.value : JSON.stringify(s.value);
      });
      setDrafts(d);
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveSetting = async (s: CPSystemSetting) => {
    try {
      const raw = drafts[s.key] ?? '';
      let value: unknown = raw;
      if (s.dataType === 'BOOLEAN') value = raw === 'true';
      else if (s.dataType === 'NUMBER') value = Number(raw);
      else if (s.dataType === 'JSON') value = JSON.parse(raw);
      const updated = await cpAdminApi.settings.update(s.key, { value, reason: 'Updated in Dynamic Settings' });
      setSettings((prev) => prev.map((x) => (x.key === s.key ? updated : x)));
      setMsg({ tone: 'success', text: `Saved ${s.key} (v${updated.currentVersion}).` });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e, 'Invalid setting value format.') });
    }
  };

  const openHistory = async (key: string) => {
    setHistoryKey(key);
    try {
      setHistory(await cpAdminApi.settings.history(key));
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  const rollback = async (key: string, versionNumber: number) => {
    try {
      const updated = await cpAdminApi.settings.rollback(key, versionNumber);
      setSettings((prev) => prev.map((x) => (x.key === key ? updated : x)));
      setDrafts((prev) => ({
        ...prev,
        [key]: typeof updated.value === 'string' ? updated.value : JSON.stringify(updated.value),
      }));
      setHistory(await cpAdminApi.settings.history(key));
      setMsg({ tone: 'success', text: `Rolled back ${key} to v${versionNumber}.` });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  if (loading) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader
        title="Dynamic Settings Engine"
        subtitle="Runtime settings with version history and one-click rollback."
      />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className={historyKey ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <AdminCard title={`Runtime Settings (${settings.length})`}>
            <div className="divide-y divide-[#303B4A]/60">
              {settings.map((s) => (
                <div key={s.key} className="py-3.5 text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#F4F6FA]">{s.key}</span>
                      <AdminBadge label={s.dataType} tone="neutral" />
                      <AdminBadge label={`v${s.currentVersion}`} tone="accent" />
                    </div>
                    <button type="button" onClick={() => void openHistory(s.key)} className="inline-flex items-center gap-1 text-[11px] text-[#9BBCEB] hover:underline">
                      <History className="h-3 w-3" />
                      History
                    </button>
                  </div>
                  <p className="text-[11px] text-[#A5B0C0]">{s.description}</p>
                  <div className="flex flex-wrap gap-2">
                    {s.dataType === 'BOOLEAN' ? (
                      <select
                        className={`${adminInputCls} max-w-[140px]`}
                        disabled={!canEdit}
                        value={drafts[s.key]}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [s.key]: e.target.value }))}
                      >
                        <option value="true">true</option>
                        <option value="false">false</option>
                      </select>
                    ) : (
                      <input
                        className={`${adminInputCls} flex-1 min-w-[200px]`}
                        disabled={!canEdit}
                        value={drafts[s.key] ?? ''}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [s.key]: e.target.value }))}
                      />
                    )}
                    {canEdit && (
                      <button type="button" onClick={() => void saveSetting(s)} className={adminBtnPrimaryCls}>
                        <Save className="h-3.5 w-3.5" />
                        Save
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>
        </div>

        {historyKey && (
          <AdminCard
            title={`History: ${historyKey}`}
            action={
              <button type="button" onClick={() => setHistoryKey(null)} className="text-xs text-[#A5B0C0] hover:text-[#F4F6FA]">
                Close
              </button>
            }
          >
            {history.length === 0 ? (
              <AdminEmpty title="No version history" subtitle="Updates to this key will appear here." />
            ) : (
              <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
                {history.map((v) => (
                  <div key={v.id} className="rounded-lg border border-[#303B4A] bg-[#10141C] p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#F4F6FA]">v{v.versionNumber}</span>
                      {canEdit && (
                        <button type="button" onClick={() => void rollback(historyKey, v.versionNumber)} className="inline-flex items-center gap-1 text-[11px] text-[#9BBCEB] hover:underline">
                          <RotateCcw className="h-3 w-3" />
                          Rollback
                        </button>
                      )}
                    </div>
                    <p className="mt-1 break-all text-[#F4F6FA]">{JSON.stringify(v.value)}</p>
                    <p className="mt-1 text-[11px] text-[#A5B0C0]">{v.changedBy} • {v.reason}</p>
                    <p className="mt-0.5 text-[10px] text-[#A5B0C0]/70">{new Date(v.createdAt).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>
        )}
      </div>
    </div>
  );
}
