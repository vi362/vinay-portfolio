import {
  Bell,
  Building2,
  CheckCheck,
  ExternalLink,
  MessageSquareCode,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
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
  CPCompany,
  CPInterview,
  CPNotification,
  CPSkillGapAnalysis,
} from '../../types/careerpilot';
import { safeExternalHref } from '../../utils/url';

// ================= 10. NOTIFICATIONS =================
export function CPNotificationsPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const [items, setItems] = useState<CPNotification[]>([]);

  const load = useCallback(async () => {
    try {
      setItems(await careerPilotApi.notifications.list());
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
        title="Notifications"
        subtitle="Job alerts, match notifications, application updates, and interview reminders."
        action={
          items.some((n) => !n.read) ? (
            <button
              type="button"
              onClick={async () => {
                await careerPilotApi.notifications.readAll();
                load();
              }}
              className={CP_BTN_SECONDARY}
            >
              <CheckCheck className="w-4 h-4" /> Mark All Read
            </button>
          ) : null
        }
      />

      {items.length === 0 ? (
        <CPEmptyState
          icon={<Bell className="w-5 h-5" />}
          title="All caught up"
          description="Alerts appear here when high-match jobs arrive, applications change status, or interviews are scheduled."
        />
      ) : (
        <div className={`${CP_CARD} divide-y divide-[#262E3D]`}>
          {items.map((n) => (
            <div key={n.id} className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${n.read ? 'opacity-70' : ''}`}>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.read && <span className="h-2 w-2 rounded-full bg-[#527FBD]" />}
                  <Link to={n.relatedPath || '/careerpilot'} className="text-sm font-medium text-[#F5F6F8] hover:text-[#84a9dc]">
                    {n.title}
                  </Link>
                  <CPStatusTag status={n.category} />
                </div>
                <p className="text-xs text-[#9AA5B5]">{n.message}</p>
                <p className="text-[11px] font-mono text-[#6B7689]">{cpFormatDateTime(n.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!n.read && (
                  <button
                    type="button"
                    onClick={async () => {
                      await careerPilotApi.notifications.markRead(n.id, true);
                      load();
                    }}
                    className={CP_BTN_SECONDARY}
                  >
                    Mark Read
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    await careerPilotApi.notifications.remove(n.id);
                    load();
                  }}
                  className={CP_BTN_DANGER}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ================= 11. COMPANIES =================
export function CPCompaniesPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const [companies, setCompanies] = useState<CPCompany[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', website: '', careerPageUrl: '', industry: '', location: '', size: '', researchSummary: '' });

  const load = useCallback(async () => {
    try {
      setCompanies(await careerPilotApi.companies.list());
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    }
  }, [onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await careerPilotApi.companies.create(form);
      setForm({ name: '', website: '', careerPageUrl: '', industry: '', location: '', size: '', researchSummary: '' });
      setShowAdd(false);
      await load();
      onNotify({ kind: 'success', text: 'Company added to your research directory.' });
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    }
  };

  return (
    <div className="space-y-6">
      <CPPageHeader
        title="Companies"
        subtitle="Track target organizations, official career pages, and your own company research notes."
        action={
          <button type="button" onClick={() => setShowAdd((v) => !v)} className={CP_BTN_PRIMARY}>
            <Plus className="w-4 h-4" /> Add Company
          </button>
        }
      />

      {showAdd && (
        <form onSubmit={handleCreate} className={`${CP_CARD} p-5 grid grid-cols-1 md:grid-cols-3 gap-4`}>
          <CPField label="Company Name *">
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={CP_INPUT} />
          </CPField>
          <CPField label="Industry">
            <input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className={CP_INPUT} />
          </CPField>
          <CPField label="Location">
            <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className={CP_INPUT} />
          </CPField>
          <CPField label="Website URL">
            <input type="url" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className={CP_INPUT} />
          </CPField>
          <CPField label="Career Page URL">
            <input type="url" value={form.careerPageUrl} onChange={(e) => setForm({ ...form, careerPageUrl: e.target.value })} className={CP_INPUT} />
          </CPField>
          <CPField label="Company Size">
            <input value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} placeholder="e.g. 200-500" className={CP_INPUT} />
          </CPField>
          <div className="md:col-span-3">
            <CPField label="Research Summary / Notes">
              <textarea rows={3} value={form.researchSummary} onChange={(e) => setForm({ ...form, researchSummary: e.target.value })} className={CP_INPUT} />
            </CPField>
          </div>
          <div className="md:col-span-3 flex gap-2">
            <button type="submit" className={CP_BTN_PRIMARY}>Save Company</button>
            <button type="button" onClick={() => setShowAdd(false)} className={CP_BTN_SECONDARY}>Cancel</button>
          </div>
        </form>
      )}

      {companies.length === 0 ? (
        <CPEmptyState
          icon={<Building2 className="w-5 h-5" />}
          title="No target companies saved"
          description="Save companies you want to monitor along with career links and interview research."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {companies.map((c) => (
            <div key={c.id} className={`${CP_CARD} p-5 space-y-3`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#F5F6F8]">{c.name}</h3>
                  <p className="text-xs text-[#9AA5B5]">{[c.industry, c.location, c.size].filter(Boolean).join(' · ') || 'No metadata'}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await careerPilotApi.companies.remove(c.id);
                    load();
                  }}
                  className="text-rose-300 hover:opacity-80 cursor-pointer"
                  aria-label="Remove company"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              {c.researchSummary && <p className="text-xs text-[#CBD5E1] leading-relaxed">{c.researchSummary}</p>}
              <div className="flex flex-wrap gap-3 text-xs">
                {c.careerPageUrl && (
                  <a href={safeExternalHref(c.careerPageUrl)} target="_blank" rel="noreferrer noopener" className="text-[#527FBD] hover:underline inline-flex items-center gap-1">
                    Careers <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {c.website && (
                  <a href={safeExternalHref(c.website)} target="_blank" rel="noreferrer noopener" className="text-[#9AA5B5] hover:text-[#F5F6F8] inline-flex items-center gap-1">
                    Website <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ================= 12. INTERVIEW HUB =================
export function CPInterviewsPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const [items, setItems] = useState<CPInterview[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ company: '', role: '', round: 'Technical Round', scheduledAt: '', meetingUrl: '', prepNotes: '' });

  const load = useCallback(async () => {
    try {
      setItems(await careerPilotApi.interviews.list());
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
      await careerPilotApi.interviews.create({
        ...form,
        scheduledAt: form.scheduledAt || new Date().toISOString(),
      });
      setForm({ company: '', role: '', round: 'Technical Round', scheduledAt: '', meetingUrl: '', prepNotes: '' });
      setShowAdd(false);
      await load();
      onNotify({ kind: 'success', text: 'Interview scheduled and reminder created.' });
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    }
  };

  return (
    <div className="space-y-6">
      <CPPageHeader
        title="Interview Hub"
        subtitle="Manage interview schedules, round preparation notes, and company-specific questions."
        action={
          <button type="button" onClick={() => setShowAdd((v) => !v)} className={CP_BTN_PRIMARY}>
            <Plus className="w-4 h-4" /> Schedule Interview
          </button>
        }
      />

      {showAdd && (
        <form onSubmit={handleAdd} className={`${CP_CARD} p-5 grid grid-cols-1 md:grid-cols-3 gap-4`}>
          <CPField label="Company *">
            <input required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className={CP_INPUT} />
          </CPField>
          <CPField label="Role *">
            <input required value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={CP_INPUT} />
          </CPField>
          <CPField label="Round">
            <input value={form.round} onChange={(e) => setForm({ ...form, round: e.target.value })} className={CP_INPUT} />
          </CPField>
          <CPField label="Date & Time">
            <input type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} className={CP_INPUT} />
          </CPField>
          <CPField label="Meeting URL">
            <input type="url" value={form.meetingUrl} onChange={(e) => setForm({ ...form, meetingUrl: e.target.value })} className={CP_INPUT} />
          </CPField>
          <div className="md:col-span-3">
            <CPField label="Preparation Notes / Practice Questions">
              <textarea rows={3} value={form.prepNotes} onChange={(e) => setForm({ ...form, prepNotes: e.target.value })} className={CP_INPUT} />
            </CPField>
          </div>
          <div className="md:col-span-3 flex gap-2">
            <button type="submit" className={CP_BTN_PRIMARY}>Save Interview</button>
            <button type="button" onClick={() => setShowAdd(false)} className={CP_BTN_SECONDARY}>Cancel</button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <CPEmptyState
          icon={<MessageSquareCode className="w-5 h-5" />}
          title="No interviews scheduled"
          description="Add upcoming rounds to organize prep notes, technical questions, and meeting links."
        />
      ) : (
        <div className="space-y-3.5">
          {items.map((i) => (
            <div key={i.id} className={`${CP_CARD} p-5 flex flex-col md:flex-row md:items-start justify-between gap-4`}>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-[#F5F6F8]">{i.company} — {i.role}</h3>
                  <CPStatusTag status={i.status} />
                </div>
                <p className="text-xs text-[#9AA5B5]">{i.round} · {cpFormatDateTime(i.scheduledAt)}</p>
                {i.prepNotes && <p className="text-xs text-[#CBD5E1] whitespace-pre-wrap mt-2">{i.prepNotes}</p>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={i.status}
                  onChange={async (e) => {
                    await careerPilotApi.interviews.update(i.id, { status: e.target.value as CPInterview['status'] });
                    load();
                  }}
                  className={`${CP_INPUT} py-1.5 text-xs w-32`}
                >
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    await careerPilotApi.interviews.remove(i.id);
                    load();
                  }}
                  className={CP_BTN_DANGER}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ================= 13. CAREER GROWTH =================
export function CPGrowthPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const [data, setData] = useState<CPSkillGapAnalysis | null>(null);
  const [skill, setSkill] = useState('');
  const [category, setCategory] = useState('Technical');

  const load = useCallback(async () => {
    try {
      setData(await careerPilotApi.growth.get());
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    }
  }, [onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) return <div className="h-48 rounded-xl bg-[#1A202B] border border-[#262E3D] animate-pulse" />;

  return (
    <div className="space-y-6">
      <CPPageHeader
        title="Career Growth"
        subtitle={`Real skill-gap analysis derived from ${data.totalJobsAnalyzed} tracked posting(s) compared against your profile skills.`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`${CP_CARD} p-5 space-y-4`}>
          <h2 className="text-sm font-semibold text-[#F5F6F8]">Top Missing Skills Across Tracked Jobs</h2>
          {data.topMissingSkills.length === 0 ? (
            <p className="text-xs text-[#9AA5B5]">
              Import or sync jobs to compute demand-weighted skill gaps against your profile.
            </p>
          ) : (
            <div className="space-y-3">
              {data.topMissingSkills.map((s) => (
                <div key={s.skill} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#F5F6F8] font-medium">{s.skill}</span>
                    <span className="font-mono text-[#9AA5B5]">{s.demandCount} role(s) ({s.percentage}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#10141C] overflow-hidden">
                    <div className="h-full bg-[#527FBD] rounded-full" style={{ width: `${Math.min(100, s.percentage)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`${CP_CARD} p-5 space-y-4`}>
          <h2 className="text-sm font-semibold text-[#F5F6F8]">Add Learning Goal</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!skill.trim()) return;
              await careerPilotApi.growth.createGoal({ skill, category, priority: 'HIGH', status: 'LEARNING', progress: 10 });
              setSkill('');
              load();
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input required value={skill} onChange={(e) => setSkill(e.target.value)} placeholder="Skill to learn..." className={CP_INPUT} />
            <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category" className={`${CP_INPUT} sm:w-36`} />
            <button type="submit" className={CP_BTN_PRIMARY}>Add</button>
          </form>

          {data.goals.length === 0 ? (
            <div className="pt-4 text-center text-xs text-[#9AA5B5]">
              <TrendingUp className="w-5 h-5 mx-auto mb-2 text-[#6B7689]" />
              No learning goals added yet.
            </div>
          ) : (
            <div className="divide-y divide-[#262E3D]">
              {data.goals.map((g) => (
                <div key={g.id} className="py-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#F5F6F8]">{g.skill}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await careerPilotApi.growth.removeGoal(g.id);
                        load();
                      }}
                      className="text-xs text-rose-300 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={g.progress}
                      onChange={async (e) => {
                        const progress = Number(e.target.value);
                        await careerPilotApi.growth.updateGoal(g.id, {
                          progress,
                          status: progress === 100 ? 'COMPLETED' : progress > 0 ? 'LEARNING' : 'NOT_STARTED',
                        });
                        load();
                      }}
                      className="flex-1 accent-[#527FBD]"
                    />
                    <span className="font-mono text-xs text-[#9AA5B5] w-10 text-right">{g.progress}%</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
