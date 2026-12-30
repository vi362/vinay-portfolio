import { useCallback, useEffect, useState } from 'react';
import { PauseCircle, PlayCircle, Plus, RefreshCw, Save, TestTube2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type {
  CPAdminIntegrationConfig,
  CPAdminJobSourceConfig,
  CPAdminNotificationConfig,
  CPFeatureFlag,
  CPGlobalAutomationPolicy,
  CPJobSourceSyncLog,
  CPMaintenanceConfig,
  CPMatchingWeightsConfig,
  CPNotificationTemplate,
} from '../../../types/careerpilotAdmin';
import {
  cpAdminApi,
  cpAdminExtractError,
  type CPAdminAnalyticsOverview,
  type CPAdminIdentity,
  type CPAdminSystemHealth,
} from '../api/cpAdminApi';
import { hasAdminPerm } from '../components/CPAdminLayout';
import {
  AdminBadge,
  AdminBanner,
  AdminCard,
  AdminEmpty,
  AdminKpi,
  AdminLoading,
  AdminPageHeader,
  AdminToggle,
  adminBtnDangerCls,
  adminBtnPrimaryCls,
  adminBtnSecondaryCls,
  adminInputCls,
  statusTone,
} from '../components/CPAdminUI';

export function CPAdminJobSourcesPage({ admin }: { admin: CPAdminIdentity }) {
  const [sources, setSources] = useState<CPAdminJobSourceConfig[]>([]);
  const [logs, setLogs] = useState<CPJobSourceSyncLog[]>([]);
  const [slugs, setSlugs] = useState<Record<string, string>>({});
  const [testingId, setTestingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const canEdit = hasAdminPerm(admin, 'JOB_SOURCE_UPDATE');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await cpAdminApi.jobSources.list();
      setSources(res.sources);
      setLogs(res.logs);
      const map: Record<string, string> = {};
      res.sources.forEach((s) => { map[s.id] = s.testSlug || ''; });
      setSlugs(map);
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const testSource = async (s: CPAdminJobSourceConfig) => {
    setTestingId(s.id);
    try {
      const res = await cpAdminApi.jobSources.test(s.id, slugs[s.id]);
      setMsg({ tone: res.ok ? 'success' : 'error', text: res.message });
      void load();
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    } finally {
      setTestingId('');
    }
  };

  const toggleSource = async (s: CPAdminJobSourceConfig, enabled: boolean) => {
    try {
      const updated = await cpAdminApi.jobSources.update(s.id, { enabled });
      setSources((prev) => prev.map((x) => (x.id === s.id ? updated : x)));
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  if (loading) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader
        title="Job Source Connectors"
        subtitle="Manage all 12 job source adapters. Greenhouse and Lever support live connectivity checks in this environment."
      />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 mb-6">
        {sources.map((s) => (
          <AdminCard
            key={s.id}
            title={s.displayName}
            subtitle={`${s.category} • ${s.supportedInCurrentEnv ? 'Live test supported' : 'Requires external Spring Boot connector'}`}
            action={<AdminBadge label={s.status} tone={statusTone(s.status)} />}
          >
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2">
                  <AdminToggle
                    checked={s.enabled}
                    disabled={!canEdit}
                    onChange={(enabled) => void toggleSource(s, enabled)}
                  />
                  <span>{s.enabled ? 'Enabled' : 'Disabled'}</span>
                </label>
                <span className="text-[11px] text-[#A5B0C0]">Poll: {s.pollingIntervalMinutes}m • Limit: {s.resultLimit}</span>
              </div>
              {s.supportedInCurrentEnv && (
                <div className="flex gap-2">
                  <input
                    className={adminInputCls}
                    placeholder="Public ATS board slug (e.g. stripe)"
                    value={slugs[s.id] ?? ''}
                    onChange={(e) => setSlugs((prev) => ({ ...prev, [s.id]: e.target.value }))}
                  />
                  <button
                    type="button"
                    disabled={testingId === s.id || !canEdit}
                    onClick={() => void testSource(s)}
                    className={`${adminBtnSecondaryCls} shrink-0`}
                  >
                    <TestTube2 className="h-3.5 w-3.5" />
                    {testingId === s.id ? 'Testing...' : 'Test Live'}
                  </button>
                </div>
              )}
              {s.notes && <p className="text-[11px] text-[#A5B0C0]">{s.notes}</p>}
              {s.lastError && <p className="text-[11px] text-rose-300">{s.lastError}</p>}
            </div>
          </AdminCard>
        ))}
      </div>

      <AdminCard title="Sync & Connectivity Logs">
        {logs.length === 0 ? (
          <AdminEmpty title="No sync logs yet" subtitle="Test a connector above to record live latency and status." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#303B4A] text-[11px] uppercase text-[#A5B0C0]">
                <tr>
                  <th className="py-2 pr-3">Source</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Fetched</th>
                  <th className="py-2 pr-3">Latency</th>
                  <th className="py-2">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#303B4A]/50">
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 pr-3 font-medium text-[#F4F6FA]">{l.sourceId}</td>
                    <td className="py-2 pr-3"><AdminBadge label={l.status} tone={statusTone(l.status)} /></td>
                    <td className="py-2 pr-3 tabular-nums">{l.itemsFetched}</td>
                    <td className="py-2 pr-3 tabular-nums text-[#A5B0C0]">{l.durationMs}ms</td>
                    <td className="py-2 text-[#A5B0C0] whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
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

export function CPAdminMatchingPage({ admin }: { admin: CPAdminIdentity }) {
  const [cfg, setCfg] = useState<CPMatchingWeightsConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const canEdit = hasAdminPerm(admin, 'MATCHING_UPDATE');

  useEffect(() => {
    void (async () => {
      try {
        setCfg(await cpAdminApi.matching.get());
      } catch (e) {
        setMsg({ tone: 'error', text: cpAdminExtractError(e) });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading || !cfg) return <AdminLoading />;

  const sum =
    Number(cfg.technicalSkillsPct) +
    Number(cfg.experiencePct) +
    Number(cfg.roleRelevancePct) +
    Number(cfg.locationPct) +
    Number(cfg.employmentPrefPct) +
    Number(cfg.otherPrefPct);

  const fields: Array<{ key: keyof Omit<CPMatchingWeightsConfig, 'updatedAt' | 'minMatchThreshold'>; label: string }> = [
    { key: 'technicalSkillsPct', label: 'Technical Skills (%)' },
    { key: 'experiencePct', label: 'Experience Alignment (%)' },
    { key: 'roleRelevancePct', label: 'Role Relevance (%)' },
    { key: 'locationPct', label: 'Location / Work Mode (%)' },
    { key: 'employmentPrefPct', label: 'Employment Preference (%)' },
    { key: 'otherPrefPct', label: 'Other Preferences (%)' },
  ];

  const save = async () => {
    try {
      const updated = await cpAdminApi.matching.update({
        technicalSkillsPct: cfg.technicalSkillsPct,
        experiencePct: cfg.experiencePct,
        roleRelevancePct: cfg.roleRelevancePct,
        locationPct: cfg.locationPct,
        employmentPrefPct: cfg.employmentPrefPct,
        otherPrefPct: cfg.otherPrefPct,
        minMatchThreshold: cfg.minMatchThreshold,
      });
      setCfg(updated);
      setMsg({ tone: 'success', text: 'Matching weights saved (total 100%).' });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Explainable Matching Weights"
        subtitle="Weights are validated server-side and must total exactly 100%."
      />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      <AdminCard
        title="Scoring Breakdown"
        action={<AdminBadge label={`Total: ${sum}%`} tone={sum === 100 ? 'success' : 'danger'} />}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-5">
          {fields.map((f) => (
            <div key={f.key}>
              <label className="mb-1 block text-xs text-[#A5B0C0]">{f.label}</label>
              <input
                type="number"
                min={0}
                max={100}
                disabled={!canEdit}
                className={adminInputCls}
                value={cfg[f.key]}
                onChange={(e) => setCfg({ ...cfg, [f.key]: Math.round(Number(e.target.value) || 0) })}
              />
            </div>
          ))}
        </div>

        <div className="border-t border-[#303B4A] pt-4 flex flex-wrap items-end justify-between gap-4">
          <div className="w-full max-w-xs">
            <label className="mb-1 block text-xs text-[#A5B0C0]">Minimum Match Highlight Threshold (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              disabled={!canEdit}
              className={adminInputCls}
              value={cfg.minMatchThreshold}
              onChange={(e) => setCfg({ ...cfg, minMatchThreshold: Number(e.target.value) || 0 })}
            />
          </div>
          {canEdit && (
            <button type="button" disabled={sum !== 100} onClick={() => void save()} className={adminBtnPrimaryCls}>
              <Save className="h-3.5 w-3.5" />
              Save Matching Weights
            </button>
          )}
        </div>
      </AdminCard>
    </div>
  );
}

export function CPAdminAutomationPage({ admin }: { admin: CPAdminIdentity }) {
  const [policy, setPolicy] = useState<CPGlobalAutomationPolicy | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const canEdit = hasAdminPerm(admin, 'AUTOMATION_UPDATE');

  useEffect(() => {
    void (async () => {
      try {
        setPolicy(await cpAdminApi.automation.get());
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
      setPolicy(await cpAdminApi.automation.update(policy));
      setMsg({ tone: 'success', text: 'Global automation guardrails saved.' });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  const togglePauseAll = async (pause: boolean) => {
    try {
      const updated = pause ? await cpAdminApi.automation.pauseAll() : await cpAdminApi.automation.resumeAll();
      setPolicy(updated);
      setMsg({ tone: 'success', text: pause ? 'Emergency pause activated across CareerPilot.' : 'Automation resumed.' });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  if (loading || !policy) return <AdminLoading />;

  const toggles: Array<{ key: keyof CPGlobalAutomationPolicy; label: string }> = [
    { key: 'autoDiscoveryEnabled', label: 'Allow Auto Discovery' },
    { key: 'autoAnalysisEnabled', label: 'Allow Auto JD Analysis' },
    { key: 'autoMatchingEnabled', label: 'Allow Auto Matching' },
    { key: 'autoResumeTailorEnabled', label: 'Allow Auto Resume Tailoring' },
    { key: 'autoCoverLetterEnabled', label: 'Allow Auto Cover Letter Drafting' },
    { key: 'autoSubmissionEnabled', label: 'Allow Auto Application Submission' },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Automation Rules & Safety"
        subtitle="Global platform guardrails. Admin rules never silently bypass individual user consent."
        actions={
          canEdit &&
          (policy.globalPause ? (
            <button type="button" onClick={() => void togglePauseAll(false)} className={adminBtnPrimaryCls}>
              <PlayCircle className="h-3.5 w-3.5" />
              Resume All Automation
            </button>
          ) : (
            <button type="button" onClick={() => void togglePauseAll(true)} className={adminBtnDangerCls}>
              <PauseCircle className="h-3.5 w-3.5" />
              Emergency Pause All
            </button>
          ))
        }
      />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}
      {policy.globalPause && (
        <AdminBanner tone="error" message="Global emergency pause is active. Automated jobs are halted." />
      )}

      <AdminCard title="Global Automation Policy">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 mb-5">
          {toggles.map((t) => (
            <label
              key={t.key}
              className="flex items-center justify-between rounded-lg border border-[#303B4A] bg-[#10141C] px-3.5 py-2.5 text-xs"
            >
              <span>{t.label}</span>
              <AdminToggle
                checked={Boolean(policy[t.key])}
                disabled={!canEdit}
                onChange={(v) => setPolicy({ ...policy, [t.key]: v })}
              />
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 mb-5">
          <div>
            <label className="mb-1 block text-xs text-[#A5B0C0]">Default Mode</label>
            <select
              className={adminInputCls}
              disabled={!canEdit}
              value={policy.defaultMode}
              onChange={(e) => setPolicy({ ...policy, defaultMode: e.target.value as CPGlobalAutomationPolicy['defaultMode'] })}
            >
              <option value="MANUAL">MANUAL</option>
              <option value="ASSISTED">ASSISTED</option>
              <option value="AUTOMATIC">AUTOMATIC</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A5B0C0]">Daily Job Limit</label>
            <input type="number" className={adminInputCls} disabled={!canEdit} value={policy.dailyJobLimit} onChange={(e) => setPolicy({ ...policy, dailyJobLimit: Number(e.target.value) })} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A5B0C0]">Daily Prep Limit</label>
            <input type="number" className={adminInputCls} disabled={!canEdit} value={policy.dailyPrepLimit} onChange={(e) => setPolicy({ ...policy, dailyPrepLimit: Number(e.target.value) })} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A5B0C0]">Daily Submit Limit</label>
            <input type="number" className={adminInputCls} disabled={!canEdit} value={policy.dailySubmitLimit} onChange={(e) => setPolicy({ ...policy, dailySubmitLimit: Number(e.target.value) })} />
          </div>
        </div>

        {canEdit && (
          <button type="button" onClick={() => void save()} className={adminBtnPrimaryCls}>
            <Save className="h-3.5 w-3.5" />
            Save Automation Policy
          </button>
        )}
      </AdminCard>
    </div>
  );
}

export function CPAdminNotificationsPage({ admin }: { admin: CPAdminIdentity }) {
  const [config, setConfig] = useState<CPAdminNotificationConfig | null>(null);
  const [templates, setTemplates] = useState<CPNotificationTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const canEdit = hasAdminPerm(admin, 'NOTIFICATION_UPDATE');

  useEffect(() => {
    void (async () => {
      try {
        const res = await cpAdminApi.notifications.get();
        setConfig(res.config);
        setTemplates(res.templates);
      } catch (e) {
        setMsg({ tone: 'error', text: cpAdminExtractError(e) });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading || !config) return <AdminLoading />;

  const saveConfig = async () => {
    try {
      setConfig(await cpAdminApi.notifications.updateConfig(config));
      setMsg({ tone: 'success', text: 'Notification settings saved.' });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  const saveTemplate = async (t: CPNotificationTemplate) => {
    try {
      const updated = await cpAdminApi.notifications.updateTemplate(t.id, {
        subject: t.subject,
        body: t.body,
        enabled: t.enabled,
      });
      setTemplates((prev) => prev.map((x) => (x.id === t.id ? updated : x)));
      setMsg({ tone: 'success', text: `Saved template "${updated.name}".` });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  const toggleKeys: Array<{ key: keyof CPAdminNotificationConfig; label: string }> = [
    { key: 'emailEnabled', label: 'Email Delivery Enabled' },
    { key: 'inAppEnabled', label: 'In-App Alerts Enabled' },
    { key: 'jobAlertsEnabled', label: 'Job Alerts' },
    { key: 'highMatchEnabled', label: 'High Match Alerts' },
    { key: 'interviewReminders', label: 'Interview Reminders' },
    { key: 'agentErrorAlerts', label: 'Agent Failure Alerts' },
  ];

  return (
    <div>
      <AdminPageHeader title="Notifications & Templates" subtitle="Configure delivery channels and message templates." />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      <AdminCard title="Channel Settings" className="mb-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 mb-4">
          {toggleKeys.map((k) => (
            <label key={k.key} className="flex items-center justify-between rounded-lg border border-[#303B4A] bg-[#10141C] px-3 py-2 text-xs">
              <span>{k.label}</span>
              <AdminToggle
                checked={Boolean(config[k.key])}
                disabled={!canEdit}
                onChange={(v) => setConfig({ ...config, [k.key]: v })}
              />
            </label>
          ))}
        </div>
        {canEdit && (
          <button type="button" onClick={() => void saveConfig()} className={adminBtnPrimaryCls}>
            <Save className="h-3.5 w-3.5" />
            Save Notification Settings
          </button>
        )}
      </AdminCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {templates.map((t) => (
          <AdminCard key={t.id} title={t.name} subtitle={`Channel: ${t.channel}`}>
            <div className="space-y-2.5 text-xs">
              <input
                className={adminInputCls}
                disabled={!canEdit}
                value={t.subject}
                onChange={(e) => setTemplates((prev) => prev.map((x) => (x.id === t.id ? { ...x, subject: e.target.value } : x)))}
              />
              <textarea
                rows={3}
                className={adminInputCls}
                disabled={!canEdit}
                value={t.body}
                onChange={(e) => setTemplates((prev) => prev.map((x) => (x.id === t.id ? { ...x, body: e.target.value } : x)))}
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2">
                  <AdminToggle
                    checked={t.enabled}
                    disabled={!canEdit}
                    onChange={(enabled) => setTemplates((prev) => prev.map((x) => (x.id === t.id ? { ...x, enabled } : x)))}
                  />
                  <span>Enabled</span>
                </label>
                {canEdit && (
                  <button type="button" onClick={() => void saveTemplate(t)} className={adminBtnSecondaryCls}>
                    Save Template
                  </button>
                )}
              </div>
            </div>
          </AdminCard>
        ))}
      </div>
    </div>
  );
}

export function CPAdminIntegrationsPage({ admin }: { admin: CPAdminIdentity }) {
  const [items, setItems] = useState<CPAdminIntegrationConfig[]>([]);
  const [credDraft, setCredDraft] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const canEdit = hasAdminPerm(admin, 'INTEGRATION_UPDATE');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await cpAdminApi.integrations.list());
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (item: CPAdminIntegrationConfig) => {
    try {
      const updated = await cpAdminApi.integrations.update(item.id, {
        enabled: item.enabled,
        endpointUrl: item.endpointUrl,
        credential: credDraft[item.id]?.trim() || undefined,
      });
      setItems((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
      setCredDraft((prev) => ({ ...prev, [item.id]: '' }));
      setMsg({ tone: 'success', text: `${updated.displayName} saved.` });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  if (loading) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader
        title="External Integrations"
        subtitle="Credentials are encrypted before persistence and masked on read."
      />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {items.map((item) => (
          <AdminCard
            key={item.id}
            title={item.displayName}
            subtitle={`${item.category} • ${item.hasCredential ? `Credential stored (${item.credentialPreview})` : 'Not configured'}`}
            action={<AdminBadge label={item.status} tone={statusTone(item.status)} />}
          >
            <div className="space-y-2.5 text-xs">
              <label className="flex items-center gap-2">
                <AdminToggle
                  checked={item.enabled}
                  disabled={!canEdit}
                  onChange={(enabled) => setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, enabled } : x)))}
                />
                <span>{item.enabled ? 'Enabled' : 'Disabled'}</span>
              </label>
              <input
                className={adminInputCls}
                disabled={!canEdit}
                placeholder="Endpoint URL"
                value={item.endpointUrl}
                onChange={(e) => setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, endpointUrl: e.target.value } : x)))}
              />
              <input
                type="password"
                className={adminInputCls}
                disabled={!canEdit}
                placeholder="Write-only credential / token..."
                value={credDraft[item.id] ?? ''}
                onChange={(e) => setCredDraft((prev) => ({ ...prev, [item.id]: e.target.value }))}
              />
              {canEdit && (
                <button type="button" onClick={() => void save(item)} className={adminBtnPrimaryCls}>
                  Save Integration
                </button>
              )}
            </div>
          </AdminCard>
        ))}
      </div>
    </div>
  );
}

export function CPAdminAnalyticsPage() {
  const [data, setData] = useState<CPAdminAnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    void (async () => {
      try {
        setData(await cpAdminApi.analytics.overview());
      } catch (e) {
        setError(cpAdminExtractError(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader
        title="Analytics & Reports"
        subtitle="Real platform counts, agent performance, and source yield."
      />
      {error && <AdminBanner tone="error" message={error} onDismiss={() => setError('')} />}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 mb-6">
            <AdminKpi label="Users" value={data.totals.users} />
            <AdminKpi label="Jobs" value={data.totals.jobs} />
            <AdminKpi label="Resumes" value={data.totals.resumes} />
            <AdminKpi label="Applications" value={data.totals.applications} />
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <AdminCard title="Jobs by Source">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.sourceCounts}>
                    <CartesianGrid stroke="#303B4A" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="source" stroke="#A5B0C0" fontSize={10} interval={0} angle={-20} textAnchor="end" height={55} />
                    <YAxis stroke="#A5B0C0" fontSize={11} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#171D27', borderColor: '#303B4A', fontSize: 12 }} />
                    <Bar dataKey="jobs" fill="#527FBD" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </AdminCard>
            <AdminCard title="Agent Execution Summary">
              <div className="overflow-x-auto max-h-64 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#303B4A] text-[11px] uppercase text-[#A5B0C0]">
                    <tr>
                      <th className="py-2 pr-2">Agent</th>
                      <th className="py-2 pr-2">Runs</th>
                      <th className="py-2 pr-2">OK</th>
                      <th className="py-2 pr-2">Fail</th>
                      <th className="py-2">Avg ms</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#303B4A]/50">
                    {data.agentPerformance.map((p) => (
                      <tr key={p.agent}>
                        <td className="py-2 pr-2 text-[#F4F6FA]">{p.agent}</td>
                        <td className="py-2 pr-2 tabular-nums">{p.totalRuns}</td>
                        <td className="py-2 pr-2 tabular-nums text-emerald-300">{p.completed}</td>
                        <td className="py-2 pr-2 tabular-nums text-rose-300">{p.failed}</td>
                        <td className="py-2 tabular-nums text-[#A5B0C0]">{p.avgDurationMs}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AdminCard>
          </div>
        </>
      )}
    </div>
  );
}

export function CPAdminHealthPage() {
  const [health, setHealth] = useState<CPAdminSystemHealth | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setHealth(await cpAdminApi.system.health());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading || !health) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader
        title="System Health"
        subtitle="Live Node.js runtime diagnostics for CareerPilot APIs."
        actions={
          <button type="button" onClick={() => void load()} className={adminBtnSecondaryCls}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        }
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminKpi label="Service Status" value={health.status} />
        <AdminKpi label="Uptime" value={`${health.uptimeSec}s`} />
        <AdminKpi label="Memory (RSS)" value={`${health.memoryMb} MB`} />
        <AdminKpi label="Runtime" value={health.nodeVersion} hint={new Date(health.timestamp).toLocaleString()} />
      </div>
    </div>
  );
}

export function CPAdminFeaturesPage({ admin }: { admin: CPAdminIdentity }) {
  const [flags, setFlags] = useState<CPFeatureFlag[]>([]);
  const [newKey, setNewKey] = useState('');
  const [newName, setNewName] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const canEdit = hasAdminPerm(admin, 'FEATURE_FLAG_UPDATE');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setFlags(await cpAdminApi.features.list());
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggle = async (f: CPFeatureFlag, enabled: boolean) => {
    try {
      const updated = await cpAdminApi.features.update(f.id, { enabled });
      setFlags((prev) => prev.map((x) => (x.id === f.id ? updated : x)));
      setMsg({ tone: 'success', text: `${f.featureKey} is now ${enabled ? 'ENABLED' : 'DISABLED'}.` });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  const createFlag = async () => {
    if (!newKey.trim()) return;
    try {
      const created = await cpAdminApi.features.create({
        featureKey: newKey,
        featureName: newName || newKey,
        description: 'Custom feature flag',
        enabled: false,
        environment: 'production',
        conditions: 'All authenticated users',
      });
      setFlags((prev) => [...prev, created]);
      setNewKey('');
      setNewName('');
      setMsg({ tone: 'success', text: `Created flag ${created.featureKey}.` });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  if (loading) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader title="Feature Flags" subtitle="Toggle platform capabilities dynamically without redeploying." />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      {canEdit && (
        <AdminCard title="Create Feature Flag" className="mb-5">
          <div className="flex flex-wrap gap-3">
            <input className={`${adminInputCls} max-w-xs`} placeholder="FLAG_KEY" value={newKey} onChange={(e) => setNewKey(e.target.value)} />
            <input className={`${adminInputCls} max-w-xs`} placeholder="Display name" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <button type="button" onClick={() => void createFlag()} className={adminBtnPrimaryCls}>
              <Plus className="h-3.5 w-3.5" />
              Create Flag
            </button>
          </div>
        </AdminCard>
      )}

      <AdminCard title="All Feature Flags" subtitle={`${flags.length} flag(s)`}>
        <div className="divide-y divide-[#303B4A]/60">
          {flags.map((f) => (
            <div key={f.id} className="flex flex-wrap items-center justify-between gap-4 py-3 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#F4F6FA]">{f.featureName}</span>
                  <AdminBadge label={f.featureKey} tone="neutral" />
                  <AdminBadge label={f.environment} tone="accent" />
                </div>
                <p className="mt-0.5 text-[#A5B0C0]">{f.description}</p>
              </div>
              <AdminToggle checked={f.enabled} disabled={!canEdit} onChange={(v) => void toggle(f, v)} />
            </div>
          ))}
        </div>
      </AdminCard>
    </div>
  );
}

export function CPAdminMaintenancePage({ admin }: { admin: CPAdminIdentity }) {
  const [cfg, setCfg] = useState<CPMaintenanceConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const canEdit = hasAdminPerm(admin, 'MAINTENANCE_UPDATE');

  useEffect(() => {
    void (async () => {
      try {
        setCfg(await cpAdminApi.system.getMaintenance());
      } catch (e) {
        setMsg({ tone: 'error', text: cpAdminExtractError(e) });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const save = async () => {
    if (!cfg) return;
    try {
      setCfg(await cpAdminApi.system.updateMaintenance(cfg));
      setMsg({ tone: 'success', text: `Maintenance mode ${cfg.enabled ? 'ENABLED' : 'DISABLED'}.` });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  if (loading || !cfg) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader
        title="Internal Maintenance Mode"
        subtitle="Enforced server-side on /api/careerpilot/* endpoints. Separate from the Level 1 portfolio gateway."
      />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      <AdminCard title="Maintenance Controls">
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-2.5 text-[#F4F6FA]">
              <AdminToggle checked={cfg.enabled} disabled={!canEdit} onChange={(enabled) => setCfg({ ...cfg, enabled })} />
              Enable Internal Maintenance Mode
            </label>
            <label className="flex items-center gap-2.5 text-[#F4F6FA]">
              <AdminToggle
                checked={cfg.allowAdminBypass}
                disabled={!canEdit}
                onChange={(allowAdminBypass) => setCfg({ ...cfg, allowAdminBypass })}
              />
              Allow Admin Bypass
            </label>
          </div>
          <div>
            <label className="mb-1 block text-[#A5B0C0]">Maintenance Message</label>
            <textarea
              rows={3}
              disabled={!canEdit}
              className={adminInputCls}
              value={cfg.message}
              onChange={(e) => setCfg({ ...cfg, message: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[#A5B0C0]">Scheduled Start (optional)</label>
              <input className={adminInputCls} disabled={!canEdit} value={cfg.scheduledStart} onChange={(e) => setCfg({ ...cfg, scheduledStart: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-[#A5B0C0]">Scheduled End (optional)</label>
              <input className={adminInputCls} disabled={!canEdit} value={cfg.scheduledEnd} onChange={(e) => setCfg({ ...cfg, scheduledEnd: e.target.value })} />
            </div>
          </div>
          {canEdit && (
            <button type="button" onClick={() => void save()} className={adminBtnPrimaryCls}>
              <Save className="h-3.5 w-3.5" />
              Save Maintenance Settings
            </button>
          )}
        </div>
      </AdminCard>
    </div>
  );
}
