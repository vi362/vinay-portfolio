import { Bot, Briefcase, Check, PauseCircle, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { careerPilotApi, cpExtractError } from '../api/careerPilotApi';
import {
  CP_BTN_DANGER,
  CP_BTN_PRIMARY,
  CP_BTN_SECONDARY,
  CP_CARD,
  CP_INPUT,
  CPEmptyState,
  CPField,
  CPPageHeader,
  CPStatusTag,
  cpFormatDateTime,
  type CPToast,
} from '../components/CPPrimitives';
import type {
  CPAgentConfig,
  CPAgentRunLog,
  CPApplication,
  CPApplicationStatus,
  CPApprovalRequest,
  CPAuditLog,
  CPAutomationConfig,
  CPAutomationMode,
} from '../../types/careerpilot';

const PIPELINE_COLS: CPApplicationStatus[] = [
  'SAVED',
  'PREPARED',
  'APPLIED',
  'ASSESSMENT',
  'INTERVIEW',
  'OFFERED',
  'REJECTED',
];

// ================= 7. APPLICATIONS PIPELINE =================
export function CPApplicationsPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const [apps, setApps] = useState<CPApplication[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ jobTitle: '', company: '', location: '', applicationUrl: '', notes: '', status: 'SAVED' as CPApplicationStatus });

  const load = useCallback(async () => {
    try {
      setApps(await careerPilotApi.applications.list());
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    }
  }, [onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await careerPilotApi.applications.create(form);
      setForm({ jobTitle: '', company: '', location: '', applicationUrl: '', notes: '', status: 'SAVED' });
      setShowAdd(false);
      await load();
      onNotify({ kind: 'success', text: 'Application added to pipeline.' });
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    }
  };

  return (
    <div className="space-y-6">
      <CPPageHeader
        title="Applications"
        subtitle="Kanban application pipeline with duplicate prevention, notes, and full status history."
        action={
          <button type="button" onClick={() => setShowAdd((v) => !v)} className={CP_BTN_PRIMARY}>
            <Plus className="w-4 h-4" /> Track Application
          </button>
        }
      />

      {showAdd && (
        <form onSubmit={handleAdd} className={`${CP_CARD} p-5 grid grid-cols-1 md:grid-cols-3 gap-4`}>
          <CPField label="Job Title *">
            <input required value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} className={CP_INPUT} />
          </CPField>
          <CPField label="Company *">
            <input required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className={CP_INPUT} />
          </CPField>
          <CPField label="Initial Status">
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as CPApplicationStatus })} className={CP_INPUT}>
              {PIPELINE_COLS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </CPField>
          <CPField label="Location">
            <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className={CP_INPUT} />
          </CPField>
          <CPField label="Application URL">
            <input type="url" value={form.applicationUrl} onChange={(e) => setForm({ ...form, applicationUrl: e.target.value })} className={CP_INPUT} />
          </CPField>
          <CPField label="Notes">
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={CP_INPUT} />
          </CPField>
          <div className="md:col-span-3 flex gap-2">
            <button type="submit" className={CP_BTN_PRIMARY}>Save Application</button>
            <button type="button" onClick={() => setShowAdd(false)} className={CP_BTN_SECONDARY}>Cancel</button>
          </div>
        </form>
      )}

      {apps.length === 0 ? (
        <CPEmptyState
          icon={<Briefcase className="w-5 h-5" />}
          title="Pipeline is empty"
          description="Track applications from Find Jobs or add one manually. Duplicate submissions are automatically blocked."
        />
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-3">
          {PIPELINE_COLS.map((status) => {
            const col = apps.filter((a) => a.status === status);
            return (
              <div key={status} className="w-64 shrink-0 rounded-xl border border-[#262E3D] bg-[#141923] flex flex-col">
                <div className="px-4 py-3 border-b border-[#262E3D] flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9AA5B5]">{status}</span>
                  <span className="font-mono text-xs text-[#6B7689]">{col.length}</span>
                </div>
                <div className="p-3 space-y-2.5 flex-1 min-h-[160px]">
                  {col.map((a) => (
                    <div key={a.id} className="rounded-lg border border-[#262E3D] bg-[#1A202B] p-3.5 space-y-2">
                      <div>
                        <p className="text-xs font-semibold text-[#F5F6F8] leading-snug">{a.jobTitle}</p>
                        <p className="text-[11px] text-[#9AA5B5] mt-0.5">{a.company}</p>
                      </div>
                      <select
                        value={a.status}
                        onChange={async (e) => {
                          await careerPilotApi.applications.update(a.id, { status: e.target.value as CPApplicationStatus });
                          load();
                        }}
                        className={`${CP_INPUT} py-1 text-[11px]`}
                      >
                        {PIPELINE_COLS.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <button
                        type="button"
                        onClick={async () => {
                          await careerPilotApi.applications.remove(a.id);
                          load();
                        }}
                        className="text-[11px] text-rose-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ================= 8. AI AGENTS =================
export function CPAgentsPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const [agents, setAgents] = useState<CPAgentConfig[]>([]);
  const [logs, setLogs] = useState<CPAgentRunLog[]>([]);

  const load = useCallback(async () => {
    try {
      const res = await careerPilotApi.agents.list();
      setAgents(res.agents);
      setLogs(res.logs);
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    }
  }, [onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <CPPageHeader
        title="AI Agents"
        subtitle="13 specialized agents with strict permission boundaries, tool allowlists, and real execution logs."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {agents.map((a) => (
          <div key={a.id} className={`${CP_CARD} p-5 flex flex-col gap-3`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Bot className="w-4 h-4 text-[#527FBD] shrink-0" />
                <h3 className="text-sm font-semibold text-[#F5F6F8] truncate">{a.name}</h3>
              </div>
              <CPStatusTag status={a.status} />
            </div>
            <p className="text-xs text-[#9AA5B5] leading-relaxed">{a.responsibility}</p>
            <p className="text-[11px] text-[#6B7689]">
              <strong className="text-[#9AA5B5]">Boundary:</strong> {a.permissionBoundary}
            </p>
            <div className="mt-auto pt-3 border-t border-[#262E3D] flex items-center justify-between gap-2 text-[11px] text-[#9AA5B5]">
              <span className="font-mono">{a.runsCount} runs · {a.lastRunAt ? cpFormatDateTime(a.lastRunAt) : 'Idle'}</span>
              {a.id !== 'quality_security' && (
                <button
                  type="button"
                  onClick={async () => {
                    await careerPilotApi.agents.toggle(a.id, !a.enabled);
                    load();
                  }}
                  className="text-[#527FBD] hover:underline font-medium cursor-pointer"
                >
                  {a.enabled ? 'Pause' : 'Enable'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className={`${CP_CARD} overflow-hidden`}>
        <div className="px-5 py-4 border-b border-[#262E3D]">
          <h2 className="text-sm font-semibold text-[#F5F6F8]">Recent Agent Execution Logs</h2>
        </div>
        {logs.length === 0 ? (
          <p className="p-6 text-xs text-[#9AA5B5]">No executions recorded yet.</p>
        ) : (
          <div className="divide-y divide-[#262E3D]">
            {logs.map((l) => (
              <div key={l.id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-medium text-[#F5F6F8]">{l.agentName}</span>
                  <span className="mx-2 text-[#2C3545]">·</span>
                  <span className="text-[#9AA5B5]">{l.summary}</span>
                </div>
                <span className="font-mono text-[#6B7689] shrink-0">{l.durationMs}ms · {cpFormatDateTime(l.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ================= 9. AUTOMATION CENTER =================
export function CPAutomationPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const [config, setConfig] = useState<CPAutomationConfig | null>(null);
  const [approvals, setApprovals] = useState<CPApprovalRequest[]>([]);
  const [auditLogs, setAuditLogs] = useState<CPAuditLog[]>([]);

  const load = useCallback(async () => {
    try {
      const res = await careerPilotApi.automation.get();
      setConfig(res.config);
      setApprovals(res.approvals);
      setAuditLogs(res.auditLogs);
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    }
  }, [onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  if (!config) return <div className="h-48 rounded-xl bg-[#1A202B] border border-[#262E3D] animate-pulse" />;

  const saveConfig = async (patch: Partial<CPAutomationConfig>) => {
    try {
      const next = await careerPilotApi.automation.update(patch);
      setConfig(next);
      onNotify({ kind: 'success', text: patch.pauseAll ? 'All automation paused immediately.' : 'Automation settings updated.' });
      load();
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    }
  };

  return (
    <div className="space-y-6">
      <CPPageHeader
        title="Automation Center"
        subtitle="Assisted mode is default. All external actions require verification, limits, and approval."
        action={
          <button
            type="button"
            onClick={() => saveConfig({ pauseAll: !config.pauseAll })}
            className={config.pauseAll ? CP_BTN_PRIMARY : CP_BTN_DANGER}
          >
            <PauseCircle className="w-4 h-4" />
            {config.pauseAll ? 'Resume Automation' : 'Emergency Pause All'}
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {([
          { id: 'MANUAL', title: 'Manual Mode', desc: 'AI discovers & scores roles; you apply independently.' },
          { id: 'ASSISTED', title: 'Assisted Mode (Default)', desc: 'Prepares packages and waits for your explicit review & approval.' },
          { id: 'AUTHORIZED_AUTO', title: 'Authorized Automatic', desc: 'Allowed only via official supported APIs under strict daily caps.' },
        ] as Array<{ id: CPAutomationMode; title: string; desc: string }>).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => saveConfig({ mode: m.id })}
            className={`${CP_CARD} p-5 text-left transition-colors cursor-pointer ${
              config.mode === m.id ? 'border-[#527FBD] bg-[#527FBD]/10' : 'hover:border-[#3E4B62]'
            }`}
          >
            <p className="text-sm font-semibold text-[#F5F6F8]">{m.title}</p>
            <p className="mt-1.5 text-xs text-[#9AA5B5] leading-relaxed">{m.desc}</p>
          </button>
        ))}
      </div>

      <div className={`${CP_CARD} p-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-end`}>
        <CPField label="Daily Application Limit">
          <input
            type="number"
            min={1}
            max={100}
            value={config.dailyApplicationLimit}
            onChange={(e) => setConfig({ ...config, dailyApplicationLimit: Number(e.target.value) })}
            className={CP_INPUT}
          />
        </CPField>
        <CPField label="Minimum Match Score (%)">
          <input
            type="number"
            min={0}
            max={100}
            value={config.minMatchScoreRequired}
            onChange={(e) => setConfig({ ...config, minMatchScoreRequired: Number(e.target.value) })}
            className={CP_INPUT}
          />
        </CPField>
        <button
          type="button"
          onClick={() =>
            saveConfig({
              dailyApplicationLimit: config.dailyApplicationLimit,
              minMatchScoreRequired: config.minMatchScoreRequired,
            })
          }
          className={CP_BTN_PRIMARY}
        >
          <ShieldCheck className="w-4 h-4" /> Save Limits
        </button>
      </div>

      <div className={`${CP_CARD} overflow-hidden`}>
        <div className="px-5 py-4 border-b border-[#262E3D]">
          <h2 className="text-sm font-semibold text-[#F5F6F8]">Pending Approvals</h2>
        </div>
        {approvals.length === 0 ? (
          <p className="p-6 text-xs text-[#9AA5B5]">No pending approval requests.</p>
        ) : (
          <div className="divide-y divide-[#262E3D]">
            {approvals.map((a) => (
              <div key={a.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-[#F5F6F8]">{a.jobTitle} — {a.company}</p>
                    <CPStatusTag status={a.status} />
                  </div>
                  <p className="text-xs text-[#9AA5B5]">{a.summary}</p>
                </div>
                {a.status === 'PENDING' && (
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await careerPilotApi.automation.decide(a.id, 'APPROVE');
                        load();
                      }}
                      className={CP_BTN_PRIMARY}
                    >
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await careerPilotApi.automation.decide(a.id, 'REJECT');
                        load();
                      }}
                      className={CP_BTN_DANGER}
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={`${CP_CARD} overflow-hidden`}>
        <div className="px-5 py-4 border-b border-[#262E3D]">
          <h2 className="text-sm font-semibold text-[#F5F6F8]">Recent Audit Trail</h2>
        </div>
        {auditLogs.length === 0 ? (
          <p className="p-6 text-xs text-[#9AA5B5]">No audit events yet.</p>
        ) : (
          <div className="divide-y divide-[#262E3D]">
            {auditLogs.slice(0, 12).map((l) => (
              <div key={l.id} className="px-5 py-3 flex items-center justify-between gap-4 text-xs">
                <span className="text-[#F5F6F8]">{l.action} · <span className="text-[#9AA5B5]">{l.detail}</span></span>
                <span className="font-mono text-[#6B7689] shrink-0">{cpFormatDateTime(l.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
