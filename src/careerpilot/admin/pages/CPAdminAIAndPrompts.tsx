import { useCallback, useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, Save, Square, Trash2, Plus, KeyRound } from 'lucide-react';
import type {
  CPAdminAgentConfig,
  CPAiBudgetPolicy,
  CPAiModelConfig,
  CPAiProviderConfig,
  CPPromptRecord,
  CPRagConfig,
} from '../../../types/careerpilotAdmin';
import { cpAdminApi, cpAdminExtractError, type CPAdminAgentRunRow, type CPAdminIdentity } from '../api/cpAdminApi';
import { hasAdminPerm } from '../components/CPAdminLayout';
import {
  AdminBadge,
  AdminBanner,
  AdminCard,
  AdminEmpty,
  AdminLoading,
  AdminPageHeader,
  AdminToggle,
  adminBtnDangerCls,
  adminBtnPrimaryCls,
  adminBtnSecondaryCls,
  adminInputCls,
  statusTone,
} from '../components/CPAdminUI';

export function CPAdminAIProvidersPage({ admin }: { admin: CPAdminIdentity }) {
  const [providers, setProviders] = useState<CPAiProviderConfig[]>([]);
  const [keyDrafts, setKeyDrafts] = useState<Record<string, string>>({});
  const [endpointDrafts, setEndpointDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const canEdit = hasAdminPerm(admin, 'AI_CONFIG_UPDATE');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await cpAdminApi.ai.listProviders();
      setProviders(list);
      const ep: Record<string, string> = {};
      list.forEach((p) => { ep[p.id] = p.apiEndpoint; });
      setEndpointDrafts(ep);
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateProvider = async (id: string, payload: Parameters<typeof cpAdminApi.ai.updateProvider>[1], okText: string) => {
    try {
      await cpAdminApi.ai.updateProvider(id, payload);
      setKeyDrafts((prev) => ({ ...prev, [id]: '' }));
      setMsg({ tone: 'success', text: okText });
      void load();
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  const testProvider = async (id: string) => {
    try {
      const res = await cpAdminApi.ai.testProvider(id);
      setMsg({ tone: res.provider.status === 'NOT_CONFIGURED' ? 'error' : 'success', text: res.message });
      void load();
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  if (loading) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader
        title="AI Providers & Encrypted Keys"
        subtitle="API keys are encrypted at rest with AES-256-GCM and never returned in plaintext."
      />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {providers.map((p) => (
          <AdminCard
            key={p.id}
            title={p.displayName}
            subtitle={`Key: ${p.providerKey} • ${p.hasApiKey ? `Stored (${p.keyPreview})` : 'Not configured'}`}
            action={<AdminBadge label={p.status} tone={statusTone(p.status)} />}
          >
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2">
                  <AdminToggle
                    checked={p.enabled}
                    disabled={!canEdit}
                    onChange={(enabled) => void updateProvider(p.id, { enabled }, `${p.displayName} updated.`)}
                  />
                  <span className="text-[#F4F6FA]">Enabled</span>
                </label>
                {p.isDefault ? (
                  <AdminBadge label="DEFAULT PROVIDER" tone="accent" />
                ) : (
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => void updateProvider(p.id, { isDefault: true }, `${p.displayName} set as default.`)}
                    className={adminBtnSecondaryCls}
                  >
                    Set Default
                  </button>
                )}
                {p.isFallback ? (
                  <AdminBadge label="FALLBACK" tone="neutral" />
                ) : (
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => void updateProvider(p.id, { isFallback: true }, `${p.displayName} set as fallback.`)}
                    className={adminBtnSecondaryCls}
                  >
                    Set Fallback
                  </button>
                )}
              </div>

              <div>
                <label className="mb-1 block text-[11px] text-[#A5B0C0]">API Endpoint URL</label>
                <input
                  className={adminInputCls}
                  disabled={!canEdit}
                  value={endpointDrafts[p.id] ?? p.apiEndpoint}
                  onChange={(e) => setEndpointDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] text-[#A5B0C0]">
                  Rotate API Key (write-only, leave blank to keep current)
                </label>
                <input
                  type="password"
                  className={adminInputCls}
                  disabled={!canEdit}
                  placeholder={p.hasApiKey ? 'Enter new key to replace stored credential...' : 'sk-...'}
                  value={keyDrafts[p.id] ?? ''}
                  onChange={(e) => setKeyDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                />
              </div>

              {p.lastError && <p className="text-[11px] text-rose-300">{p.lastError}</p>}

              <div className="flex flex-wrap gap-2 pt-1">
                {canEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      void updateProvider(
                        p.id,
                        {
                          apiEndpoint: endpointDrafts[p.id],
                          apiKey: keyDrafts[p.id]?.trim() || undefined,
                        },
                        `${p.displayName} configuration saved.`
                      )
                    }
                    className={adminBtnPrimaryCls}
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Save Provider
                  </button>
                )}
                <button type="button" onClick={() => void testProvider(p.id)} className={adminBtnSecondaryCls}>
                  Test Config
                </button>
                {canEdit && p.hasApiKey && (
                  <button
                    type="button"
                    onClick={() =>
                      void updateProvider(p.id, { clearApiKey: true }, `${p.displayName} API key removed.`)
                    }
                    className={adminBtnDangerCls}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear Key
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

export function CPAdminAIModelsPage({ admin }: { admin: CPAdminIdentity }) {
  const [models, setModels] = useState<CPAiModelConfig[]>([]);
  const [form, setForm] = useState({ providerKey: 'openai', modelName: '', modelType: 'CHAT' as 'CHAT' | 'EMBEDDING', contextLimit: 128000, maxOutputTokens: 4096 });
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const canEdit = hasAdminPerm(admin, 'AI_CONFIG_UPDATE');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setModels(await cpAdminApi.ai.listModels());
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const addModel = async () => {
    if (!form.modelName.trim()) return;
    try {
      await cpAdminApi.ai.createModel({ ...form, enabled: true });
      setForm({ providerKey: 'openai', modelName: '', modelType: 'CHAT', contextLimit: 128000, maxOutputTokens: 4096 });
      setMsg({ tone: 'success', text: 'AI model added to registry.' });
      void load();
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  const toggleModel = async (m: CPAiModelConfig, enabled: boolean) => {
    try {
      await cpAdminApi.ai.updateModel(m.id, { enabled });
      setModels((prev) => prev.map((x) => (x.id === m.id ? { ...x, enabled } : x)));
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  if (loading) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader
        title="AI Models Registry"
        subtitle="Manage configurable chat and embedding models without hardcoding model identifiers."
      />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      {canEdit && (
        <AdminCard title="Register Model" className="mb-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
            <select
              className={adminInputCls}
              value={form.providerKey}
              onChange={(e) => setForm((f) => ({ ...f, providerKey: e.target.value }))}
            >
              <option value="openai">openai</option>
              <option value="anthropic">anthropic</option>
              <option value="gemini">gemini</option>
            </select>
            <input
              className={adminInputCls}
              placeholder="Model name"
              value={form.modelName}
              onChange={(e) => setForm((f) => ({ ...f, modelName: e.target.value }))}
            />
            <select
              className={adminInputCls}
              value={form.modelType}
              onChange={(e) => setForm((f) => ({ ...f, modelType: e.target.value as 'CHAT' | 'EMBEDDING' }))}
            >
              <option value="CHAT">CHAT</option>
              <option value="EMBEDDING">EMBEDDING</option>
            </select>
            <input
              type="number"
              className={adminInputCls}
              placeholder="Context limit"
              value={form.contextLimit}
              onChange={(e) => setForm((f) => ({ ...f, contextLimit: Number(e.target.value) }))}
            />
            <button type="button" onClick={() => void addModel()} className={`${adminBtnPrimaryCls} justify-center`}>
              <Plus className="h-3.5 w-3.5" />
              Add Model
            </button>
          </div>
        </AdminCard>
      )}

      <AdminCard title="Registered Models" subtitle={`${models.length} model(s)`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#303B4A] text-[11px] uppercase text-[#A5B0C0]">
              <tr>
                <th className="py-2 pr-3">Model</th>
                <th className="py-2 pr-3">Provider</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Context</th>
                <th className="py-2 pr-3">Max Output</th>
                <th className="py-2 pr-3">Temp</th>
                <th className="py-2 text-right">Enabled</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#303B4A]/50">
              {models.map((m) => (
                <tr key={m.id}>
                  <td className="py-2.5 pr-3 font-medium text-[#F4F6FA]">{m.modelName}</td>
                  <td className="py-2.5 pr-3 text-[#A5B0C0]">{m.providerKey}</td>
                  <td className="py-2.5 pr-3">
                    <AdminBadge label={m.modelType} tone="accent" />
                  </td>
                  <td className="py-2.5 pr-3 tabular-nums text-[#A5B0C0]">{m.contextLimit.toLocaleString()}</td>
                  <td className="py-2.5 pr-3 tabular-nums text-[#A5B0C0]">{m.maxOutputTokens.toLocaleString()}</td>
                  <td className="py-2.5 pr-3 tabular-nums text-[#A5B0C0]">{m.defaultTemperature}</td>
                  <td className="py-2.5 text-right">
                    <AdminToggle
                      checked={m.enabled}
                      disabled={!canEdit}
                      onChange={(enabled) => void toggleModel(m, enabled)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminCard>
    </div>
  );
}

export function CPAdminAIBudgetsPage({ admin }: { admin: CPAdminIdentity }) {
  const [budget, setBudget] = useState<CPAiBudgetPolicy | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const canEdit = hasAdminPerm(admin, 'AI_CONFIG_UPDATE');

  useEffect(() => {
    void (async () => {
      try {
        setBudget(await cpAdminApi.ai.getBudgets());
      } catch (e) {
        setMsg({ tone: 'error', text: cpAdminExtractError(e) });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const save = async () => {
    if (!budget) return;
    try {
      setBudget(await cpAdminApi.ai.updateBudgets(budget));
      setMsg({ tone: 'success', text: 'AI budget guardrails saved.' });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  if (loading || !budget) return <AdminLoading />;

  const fields: Array<{ key: keyof CPAiBudgetPolicy; label: string }> = [
    { key: 'dailyTokenLimit', label: 'Daily Token Limit' },
    { key: 'monthlyTokenLimit', label: 'Monthly Token Limit' },
    { key: 'dailySpendLimit', label: 'Daily Spend Cap (USD)' },
    { key: 'monthlySpendLimit', label: 'Monthly Spend Cap (USD)' },
    { key: 'perUserDailyTokens', label: 'Per-User Daily Token Quota' },
    { key: 'warningThresholdPct', label: 'Warning Threshold (%)' },
  ];

  return (
    <div>
      <AdminPageHeader title="AI Budgets & Cost Guardrails" subtitle="Control token consumption and spend thresholds." />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      <AdminCard title="Token & Spend Policy">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-5">
          {fields.map((f) => (
            <div key={f.key}>
              <label className="mb-1 block text-xs text-[#A5B0C0]">{f.label}</label>
              <input
                type="number"
                className={adminInputCls}
                disabled={!canEdit}
                value={Number(budget[f.key])}
                onChange={(e) => setBudget({ ...budget, [f.key]: Number(e.target.value) })}
              />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#303B4A] pt-4">
          <label className="flex items-center gap-2.5 text-xs text-[#F4F6FA]">
            <AdminToggle
              checked={budget.hardLimitEnabled}
              disabled={!canEdit}
              onChange={(hardLimitEnabled) => setBudget({ ...budget, hardLimitEnabled })}
            />
            Enforce hard stop when budget threshold is reached
          </label>
          {canEdit && (
            <button type="button" onClick={() => void save()} className={adminBtnPrimaryCls}>
              <Save className="h-3.5 w-3.5" />
              Save Budget Policy
            </button>
          )}
        </div>
      </AdminCard>
    </div>
  );
}

export function CPAdminAgentsPage({ admin }: { admin: CPAdminIdentity }) {
  const [agents, setAgents] = useState<CPAdminAgentConfig[]>([]);
  const [runs, setRuns] = useState<CPAdminAgentRunRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const canControl = hasAdminPerm(admin, 'AGENT_CONTROL');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [a, r] = await Promise.all([cpAdminApi.agents.list(), cpAdminApi.agents.runs()]);
      setAgents(a);
      setRuns(r);
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const runAction = async (id: string, action: 'start' | 'pause' | 'resume' | 'stop' | 'restart') => {
    try {
      const updated = await cpAdminApi.agents.action(id, action);
      setAgents((prev) => prev.map((a) => (a.id === id ? updated : a)));
      setMsg({ tone: 'success', text: `${updated.name}: ${action.toUpperCase()} executed.` });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  const updateAgent = async (a: CPAdminAgentConfig, patch: Partial<CPAdminAgentConfig>) => {
    try {
      const updated = await cpAdminApi.agents.update(a.id, patch);
      setAgents((prev) => prev.map((x) => (x.id === a.id ? updated : x)));
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  if (loading) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader
        title="AI Agent Control Center"
        subtitle="Manage all 12 orchestration agents, lifecycles, priorities, and execution monitoring."
      />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 mb-6">
        {agents.map((a) => (
          <AdminCard
            key={a.id}
            title={a.name}
            subtitle={a.responsibility}
            action={<AdminBadge label={a.status} tone={statusTone(a.status)} />}
          >
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2">
                  <AdminToggle
                    checked={a.enabled}
                    disabled={!canControl}
                    onChange={(enabled) => void updateAgent(a, { enabled })}
                  />
                  <span>{a.enabled ? 'Enabled' : 'Disabled'}</span>
                </label>
                <span className="text-[11px] text-[#A5B0C0]">
                  Priority {a.priority} • Retries {a.maxRetries} • Cron: {a.scheduleCron}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] text-[#A5B0C0]">Priority (1-10)</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    disabled={!canControl}
                    className={adminInputCls}
                    value={a.priority}
                    onChange={(e) => void updateAgent(a, { priority: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-[#A5B0C0]">Max Retries</label>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    disabled={!canControl}
                    className={adminInputCls}
                    value={a.maxRetries}
                    onChange={(e) => void updateAgent(a, { maxRetries: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-[#A5B0C0]">Daily Limit</label>
                  <input
                    type="number"
                    min={1}
                    disabled={!canControl}
                    className={adminInputCls}
                    value={a.dailyRunLimit}
                    onChange={(e) => void updateAgent(a, { dailyRunLimit: Number(e.target.value) })}
                  />
                </div>
              </div>

              {canControl && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button type="button" onClick={() => void runAction(a.id, 'start')} className={adminBtnSecondaryCls}>
                    <Play className="h-3 w-3" /> Start
                  </button>
                  <button type="button" onClick={() => void runAction(a.id, 'pause')} className={adminBtnSecondaryCls}>
                    <Pause className="h-3 w-3" /> Pause
                  </button>
                  <button type="button" onClick={() => void runAction(a.id, 'restart')} className={adminBtnSecondaryCls}>
                    <RotateCcw className="h-3 w-3" /> Restart
                  </button>
                  <button type="button" onClick={() => void runAction(a.id, 'stop')} className={adminBtnDangerCls}>
                    <Square className="h-3 w-3" /> Stop
                  </button>
                </div>
              )}
            </div>
          </AdminCard>
        ))}
      </div>

      <AdminCard title="Recent Agent Execution Logs" subtitle="Last 100 recorded workflow runs">
        {runs.length === 0 ? (
          <AdminEmpty title="No execution logs yet" subtitle="Run a workflow inside /careerpilot to inspect live agent logs." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#303B4A] text-[11px] uppercase text-[#A5B0C0]">
                <tr>
                  <th className="py-2 pr-3">Agent</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Duration</th>
                  <th className="py-2 pr-3">Summary</th>
                  <th className="py-2">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#303B4A]/50">
                {runs.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3 font-medium text-[#F4F6FA]">{r.agentName}</td>
                    <td className="py-2 pr-3">
                      <AdminBadge label={r.status} tone={statusTone(r.status)} />
                    </td>
                    <td className="py-2 pr-3 tabular-nums text-[#A5B0C0]">{r.durationMs}ms</td>
                    <td className="py-2 pr-3 text-[#A5B0C0]">{r.summary}</td>
                    <td className="py-2 text-[#A5B0C0] whitespace-nowrap">{new Date(r.createdAt).toLocaleString()}</td>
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

export function CPAdminPromptsPage({ admin }: { admin: CPAdminIdentity }) {
  const [prompts, setPrompts] = useState<CPPromptRecord[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [draftText, setDraftText] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const canEdit = hasAdminPerm(admin, 'PROMPT_UPDATE');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await cpAdminApi.prompts.list();
      setPrompts(list);
      setSelectedId((prev) => (prev && list.some((x) => x.id === prev) ? prev : list[0]?.id || ''));
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = prompts.find((p) => p.id === selectedId);

  useEffect(() => {
    const active = selected?.versions.find((v) => v.versionNumber === selected.activeVersion);
    setDraftText(active?.systemPrompt || '');
  }, [selected]);

  const createVersion = async () => {
    if (!selected) return;
    try {
      const updated = await cpAdminApi.prompts.createVersion(selected.id, {
        systemPrompt: draftText,
        changeNote: note || 'Updated via Admin Control Center',
      });
      setPrompts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setNote('');
      setMsg({ tone: 'success', text: `Created immutable draft version for ${updated.name}.` });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  const activateVersion = async (versionNumber: number) => {
    if (!selected) return;
    try {
      const updated = await cpAdminApi.prompts.activate(selected.id, versionNumber);
      setPrompts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setMsg({ tone: 'success', text: `Activated v${versionNumber} for ${updated.name}.` });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  if (loading) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader
        title="Prompt Management"
        subtitle="Immutable prompt versioning with instant activation and rollback."
      />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <AdminCard title="Prompt Templates">
          <div className="space-y-2">
            {prompts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`w-full rounded-lg border p-3 text-left ${
                  p.id === selectedId
                    ? 'border-[#527FBD] bg-[#527FBD]/15'
                    : 'border-[#303B4A] bg-[#10141C] hover:border-[#527FBD]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F4F6FA]">{p.name}</span>
                  <AdminBadge label={`v${p.activeVersion}`} tone="accent" />
                </div>
                <p className="mt-1 text-[11px] text-[#A5B0C0]">{p.category}</p>
              </button>
            ))}
          </div>
        </AdminCard>

        {selected && (
          <div className="lg:col-span-2 space-y-5">
            <AdminCard title={`New Version — ${selected.name}`} subtitle={`Active version: v${selected.activeVersion}`}>
              <textarea
                rows={6}
                disabled={!canEdit}
                className={adminInputCls}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  className={`${adminInputCls} flex-1 min-w-[200px]`}
                  disabled={!canEdit}
                  placeholder="Change note..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                {canEdit && (
                  <button type="button" onClick={() => void createVersion()} className={adminBtnPrimaryCls}>
                    <Plus className="h-3.5 w-3.5" />
                    Save New Version
                  </button>
                )}
              </div>
            </AdminCard>

            <AdminCard title="Version History" subtitle="Immutable history — activate any prior version to roll back">
              <div className="space-y-3">
                {selected.versions.map((v) => (
                  <div key={v.versionNumber} className="rounded-lg border border-[#303B4A] bg-[#10141C] p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#F4F6FA]">v{v.versionNumber}</span>
                        <AdminBadge label={v.status} tone={statusTone(v.status)} />
                        <span className="text-[11px] text-[#A5B0C0]">{v.createdBy}</span>
                      </div>
                      {canEdit && v.versionNumber !== selected.activeVersion && (
                        <button
                          type="button"
                          onClick={() => void activateVersion(v.versionNumber)}
                          className={adminBtnSecondaryCls}
                        >
                          Activate / Rollback
                        </button>
                      )}
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-[#A5B0C0]">{v.systemPrompt}</p>
                    {v.changeNote && <p className="mt-1.5 text-[11px] text-[#A5B0C0]/70">Note: {v.changeNote}</p>}
                  </div>
                ))}
              </div>
            </AdminCard>
          </div>
        )}
      </div>
    </div>
  );
}

export function CPAdminRagPage({ admin }: { admin: CPAdminIdentity }) {
  const [cfg, setCfg] = useState<CPRagConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const canEdit = hasAdminPerm(admin, 'AI_CONFIG_UPDATE');

  useEffect(() => {
    void (async () => {
      try {
        setCfg(await cpAdminApi.rag.get());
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
      setCfg(await cpAdminApi.rag.update(cfg));
      setMsg({ tone: 'success', text: 'RAG embedding configuration updated.' });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  if (loading || !cfg) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader
        title="Knowledge Base / RAG Configuration"
        subtitle="Configure embedding chunking and similarity search parameters for pgvector deployments."
      />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      <AdminCard title="Retrieval Parameters">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-5">
          <div>
            <label className="mb-1 block text-xs text-[#A5B0C0]">Embedding Provider</label>
            <input
              className={adminInputCls}
              disabled={!canEdit}
              value={cfg.embeddingProvider}
              onChange={(e) => setCfg({ ...cfg, embeddingProvider: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A5B0C0]">Embedding Model</label>
            <input
              className={adminInputCls}
              disabled={!canEdit}
              value={cfg.embeddingModel}
              onChange={(e) => setCfg({ ...cfg, embeddingModel: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A5B0C0]">Chunk Size</label>
            <input
              type="number"
              className={adminInputCls}
              disabled={!canEdit}
              value={cfg.chunkSize}
              onChange={(e) => setCfg({ ...cfg, chunkSize: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A5B0C0]">Chunk Overlap</label>
            <input
              type="number"
              className={adminInputCls}
              disabled={!canEdit}
              value={cfg.chunkOverlap}
              onChange={(e) => setCfg({ ...cfg, chunkOverlap: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A5B0C0]">Top-K Results</label>
            <input
              type="number"
              className={adminInputCls}
              disabled={!canEdit}
              value={cfg.topK}
              onChange={(e) => setCfg({ ...cfg, topK: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A5B0C0]">Similarity Threshold (0–1)</label>
            <input
              type="number"
              step="0.05"
              min={0}
              max={1}
              className={adminInputCls}
              disabled={!canEdit}
              value={cfg.similarityThreshold}
              onChange={(e) => setCfg({ ...cfg, similarityThreshold: Number(e.target.value) })}
            />
          </div>
        </div>
        {canEdit && (
          <button type="button" onClick={() => void save()} className={adminBtnPrimaryCls}>
            <Save className="h-3.5 w-3.5" />
            Save RAG Config
          </button>
        )}
      </AdminCard>
    </div>
  );
}
