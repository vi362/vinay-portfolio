import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { careerPilotApi, cpExtractError } from '../api/careerPilotApi';
import {
  CP_BTN_DANGER,
  CP_BTN_PRIMARY,
  CP_BTN_SECONDARY,
  CP_CARD,
  CP_INPUT,
  CPEmptyState,
  CPField,
  CPMatchScore,
  CPPageHeader,
  CPStatusTag,
  cpFormatDate,
  cpFormatDateTime,
  type CPToast,
} from '../components/CPPrimitives';
import type { CPJob, CPOverviewData, CPWorkMode, CPEmploymentType } from '../../types/careerpilot';
import { safeExternalHref } from '../../utils/url';

// ================= 1. OVERVIEW =================
export function CPOverviewPage() {
  const [data, setData] = useState<CPOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    careerPilotApi
      .getOverview()
      .then(setData)
      .catch((err) => setError(cpExtractError(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="h-64 rounded-xl bg-[#1A202B] border border-[#262E3D] animate-pulse" />;
  if (error || !data) return <div className={`${CP_CARD} p-6 text-sm text-rose-300`}>{error || 'Failed to load overview.'}</div>;

  const kpis = [
    { label: 'Jobs Discovered', value: data.metrics.jobsDiscovered, to: '/careerpilot/jobs' },
    { label: 'Relevant Matches (≥60%)', value: data.metrics.relevantMatches, to: '/careerpilot/jobs' },
    { label: 'Applications Submitted', value: data.metrics.applicationsSubmitted, to: '/careerpilot/applications' },
    { label: 'Interviews Scheduled', value: data.metrics.interviewsScheduled, to: '/careerpilot/interviews' },
  ];

  return (
    <div className="space-y-6">
      <CPPageHeader
        title="Overview"
        subtitle={`Automation Mode: ${data.automationMode.replace('_', ' ')}${data.automationPaused ? ' (Paused)' : ''} · ${data.metrics.activeProfiles} active search profile(s)`}
        action={
          <Link to="/careerpilot/jobs" className={CP_BTN_PRIMARY}>
            <Search className="w-4 h-4" />
            Discover Jobs
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <Link key={k.label} to={k.to} className={`${CP_CARD} p-5 hover:border-[#527FBD]/50 transition-colors`}>
            <p className="text-xs text-[#9AA5B5]">{k.label}</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#F5F6F8] tabular-nums">{k.value}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recent Job Activity */}
        <div className={`${CP_CARD} lg:col-span-2 overflow-hidden`}>
          <div className="px-5 py-4 border-b border-[#262E3D] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F5F6F8]">Recent Job Activity</h2>
            <Link to="/careerpilot/jobs" className="text-xs text-[#527FBD] hover:underline">
              View all
            </Link>
          </div>
          {data.recentJobs.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#9AA5B5]">
              No jobs discovered yet. Sync a public Greenhouse/Lever board or import a posting in Find Jobs.
            </div>
          ) : (
            <div className="divide-y divide-[#262E3D]">
              {data.recentJobs.map((j) => (
                <Link
                  key={j.id}
                  to={`/careerpilot/jobs/${j.id}`}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#202736] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F5F6F8] truncate">{j.title}</p>
                    <p className="text-xs text-[#9AA5B5] truncate">{j.company} · {j.location} · {j.externalSource}</p>
                  </div>
                  <CPMatchScore score={j.match.score} />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Reminders & Agent Activity */}
        <div className="space-y-5">
          <div className={`${CP_CARD} overflow-hidden`}>
            <div className="px-5 py-4 border-b border-[#262E3D] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F5F6F8]">Upcoming Reminders</h2>
              <span className="font-mono text-xs text-[#9AA5B5] tabular-nums">{data.metrics.pendingApprovals} approvals</span>
            </div>
            {data.upcomingInterviews.length === 0 ? (
              <p className="p-5 text-xs text-[#9AA5B5]">No scheduled interviews yet.</p>
            ) : (
              <div className="divide-y divide-[#262E3D]">
                {data.upcomingInterviews.map((i) => (
                  <Link key={i.id} to="/careerpilot/interviews" className="block px-5 py-3 hover:bg-[#202736]">
                    <p className="text-xs font-medium text-[#F5F6F8]">{i.company} — {i.round}</p>
                    <p className="text-[11px] text-[#9AA5B5] mt-0.5">{cpFormatDateTime(i.scheduledAt)}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className={`${CP_CARD} overflow-hidden`}>
            <div className="px-5 py-4 border-b border-[#262E3D] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F5F6F8]">AI Agent Activity</h2>
              <Link to="/careerpilot/agents" className="text-xs text-[#527FBD] hover:underline">
                Agents
              </Link>
            </div>
            {data.recentAgentLogs.length === 0 ? (
              <p className="p-5 text-xs text-[#9AA5B5]">Agent execution logs will appear once jobs, resumes, or profiles run.</p>
            ) : (
              <div className="divide-y divide-[#262E3D]">
                {data.recentAgentLogs.slice(0, 5).map((l) => (
                  <div key={l.id} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#F5F6F8] truncate">{l.agentName}</span>
                      <CPStatusTag status={l.status} />
                    </div>
                    <p className="text-[11px] text-[#9AA5B5] mt-1 leading-snug">{l.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ================= 2. FIND JOBS =================
export function CPJobsPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const [jobs, setJobs] = useState<CPJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [employmentType, setEmploymentType] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showSync, setShowSync] = useState(false);

  // Real public ATS board sync
  const [atsProvider, setAtsProvider] = useState<'greenhouse' | 'lever'>('greenhouse');
  const [atsSlug, setAtsSlug] = useState('');
  const [syncing, setSyncing] = useState(false);

  // Manual job import form
  const [draft, setDraft] = useState({
    title: '',
    company: '',
    location: '',
    workMode: 'REMOTE' as CPWorkMode,
    employmentType: 'FULL_TIME' as CPEmploymentType,
    salaryMin: '',
    salaryMax: '',
    salaryCurrency: 'INR',
    applicationUrl: '',
    requiredSkills: '',
    description: '',
  });

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const list = await careerPilotApi.jobs.list({
        q: q || undefined,
        workMode: workMode || undefined,
        employmentType: employmentType || undefined,
        saved: savedOnly || undefined,
      });
      setJobs(list);
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    } finally {
      setLoading(false);
    }
  }, [q, workMode, employmentType, savedOnly, onNotify]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const handleImport = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await careerPilotApi.jobs.importManual({
        ...draft,
        salaryMin: draft.salaryMin ? Number(draft.salaryMin) : null,
        salaryMax: draft.salaryMax ? Number(draft.salaryMax) : null,
        requiredSkills: draft.requiredSkills.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setDraft({
        title: '', company: '', location: '', workMode: 'REMOTE', employmentType: 'FULL_TIME',
        salaryMin: '', salaryMax: '', salaryCurrency: 'INR', applicationUrl: '', requiredSkills: '', description: '',
      });
      setShowImport(false);
      await loadJobs();
      onNotify({ kind: 'success', text: 'Job imported, skills extracted, and compatibility score calculated.' });
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    }
  };

  const handleSync = async (e: FormEvent) => {
    e.preventDefault();
    setSyncing(true);
    try {
      const r = await careerPilotApi.jobs.syncAts({ provider: atsProvider, slug: atsSlug });
      setShowSync(false);
      setAtsSlug('');
      await loadJobs();
      onNotify({ kind: 'success', text: `Synced ${r.added} new posting(s) from ${atsProvider} (${r.skipped} duplicates skipped).` });
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <CPPageHeader
        title="Find Jobs"
        subtitle="Import postings manually or sync live listings from official Greenhouse / Lever public job boards."
        action={
          <>
            <button type="button" onClick={() => { setShowSync((v) => !v); setShowImport(false); }} className={CP_BTN_SECONDARY}>
              <RefreshCw className="w-4 h-4" />
              Sync ATS Board
            </button>
            <button type="button" onClick={() => { setShowImport((v) => !v); setShowSync(false); }} className={CP_BTN_PRIMARY}>
              <Plus className="w-4 h-4" />
              Import Job
            </button>
          </>
        }
      />

      {showSync && (
        <form onSubmit={handleSync} className={`${CP_CARD} p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end`}>
          <CPField label="Official Public ATS">
            <select value={atsProvider} onChange={(e) => setAtsProvider(e.target.value as 'greenhouse' | 'lever')} className={CP_INPUT}>
              <option value="greenhouse">Greenhouse</option>
              <option value="lever">Lever</option>
            </select>
          </CPField>
          <div className="sm:col-span-2">
            <CPField label="Company Board Slug" hint="Example: stripe, databricks, figma (public board token)">
              <input required value={atsSlug} onChange={(e) => setAtsSlug(e.target.value)} placeholder="company-slug" className={CP_INPUT} />
            </CPField>
          </div>
          <button type="submit" disabled={syncing} className={CP_BTN_PRIMARY}>
            {syncing ? 'Syncing...' : 'Fetch Live Roles'}
          </button>
        </form>
      )}

      {showImport && (
        <form onSubmit={handleImport} className={`${CP_CARD} p-5 space-y-4`}>
          <h2 className="text-sm font-semibold text-[#F5F6F8]">Import &amp; Analyze a Job Posting</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <CPField label="Job Title *">
              <input required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={CP_INPUT} />
            </CPField>
            <CPField label="Company *">
              <input required value={draft.company} onChange={(e) => setDraft({ ...draft, company: e.target.value })} className={CP_INPUT} />
            </CPField>
            <CPField label="Location">
              <input value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} placeholder="Remote / City" className={CP_INPUT} />
            </CPField>
            <CPField label="Work Arrangement">
              <select value={draft.workMode} onChange={(e) => setDraft({ ...draft, workMode: e.target.value as CPWorkMode })} className={CP_INPUT}>
                <option value="REMOTE">Remote</option>
                <option value="HYBRID">Hybrid</option>
                <option value="ONSITE">Onsite</option>
                <option value="ANY">Any</option>
              </select>
            </CPField>
            <CPField label="Employment Type">
              <select value={draft.employmentType} onChange={(e) => setDraft({ ...draft, employmentType: e.target.value as CPEmploymentType })} className={CP_INPUT}>
                <option value="FULL_TIME">Full Time</option>
                <option value="INTERNSHIP">Internship</option>
                <option value="CONTRACT">Contract</option>
                <option value="PART_TIME">Part Time</option>
                <option value="FREELANCE">Freelance</option>
              </select>
            </CPField>
            <CPField label="Application URL">
              <input type="url" value={draft.applicationUrl} onChange={(e) => setDraft({ ...draft, applicationUrl: e.target.value })} placeholder="https://..." className={CP_INPUT} />
            </CPField>
            <CPField label="Required Skills (comma-separated)" hint="Leave blank to auto-extract from description">
              <input value={draft.requiredSkills} onChange={(e) => setDraft({ ...draft, requiredSkills: e.target.value })} className={CP_INPUT} />
            </CPField>
            <CPField label="Salary Min">
              <input type="number" value={draft.salaryMin} onChange={(e) => setDraft({ ...draft, salaryMin: e.target.value })} className={CP_INPUT} />
            </CPField>
            <CPField label="Salary Max">
              <input type="number" value={draft.salaryMax} onChange={(e) => setDraft({ ...draft, salaryMax: e.target.value })} className={CP_INPUT} />
            </CPField>
          </div>
          <CPField label="Job Description">
            <textarea rows={4} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={CP_INPUT} />
          </CPField>
          <div className="flex items-center gap-2">
            <button type="submit" className={CP_BTN_PRIMARY}>Analyze &amp; Save Job</button>
            <button type="button" onClick={() => setShowImport(false)} className={CP_BTN_SECONDARY}>Cancel</button>
          </div>
        </form>
      )}

      {/* Search & Filter Bar */}
      <div className={`${CP_CARD} p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3`}>
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-[#6B7689] absolute left-3 top-2.5" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search title, company, skill, location..."
            className={`${CP_INPUT} pl-9`}
          />
        </div>
        <select value={workMode} onChange={(e) => setWorkMode(e.target.value)} className={CP_INPUT}>
          <option value="">All Work Modes</option>
          <option value="REMOTE">Remote</option>
          <option value="HYBRID">Hybrid</option>
          <option value="ONSITE">Onsite</option>
        </select>
        <select value={employmentType} onChange={(e) => setEmploymentType(e.target.value)} className={CP_INPUT}>
          <option value="">All Types</option>
          <option value="FULL_TIME">Full Time</option>
          <option value="INTERNSHIP">Internship</option>
          <option value="CONTRACT">Contract</option>
        </select>
        <label className="inline-flex items-center gap-2 px-3 rounded-lg border border-[#2C3545] bg-[#10141C] text-xs text-[#F5F6F8] cursor-pointer">
          <input type="checkbox" checked={savedOnly} onChange={(e) => setSavedOnly(e.target.checked)} className="accent-[#527FBD]" />
          Saved only
        </label>
      </div>

      {loading ? (
        <div className="h-48 rounded-xl bg-[#1A202B] border border-[#262E3D] animate-pulse" />
      ) : jobs.length === 0 ? (
        <CPEmptyState
          icon={<Search className="w-5 h-5" />}
          title="No jobs in your workspace yet"
          description="Sync a real public Greenhouse or Lever board above, or import any job description to get an explainable skill-match breakdown."
          action={
            <button type="button" onClick={() => setShowImport(true)} className={CP_BTN_PRIMARY}>
              Import First Job
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {jobs.map((job) => (
            <div key={job.id} className={`${CP_CARD} p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-[#3E4B62] transition-colors`}>
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link to={`/careerpilot/jobs/${job.id}`} className="text-base font-semibold text-[#F5F6F8] hover:text-[#84a9dc] truncate">
                    {job.title}
                  </Link>
                  <CPMatchScore score={job.match.score} />
                </div>
                <p className="text-xs text-[#9AA5B5]">
                  {job.company} · {job.location} · {job.workMode} · Source: {job.externalSource} · Posted {cpFormatDate(job.postedAt)}
                </p>
                {job.requiredSkills.length > 0 && (
                  <p className="text-xs text-[#6B7689] truncate">
                    Skills: {job.requiredSkills.slice(0, 8).join(', ')}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    const updated = await careerPilotApi.jobs.toggleSave(job.id);
                    setJobs((prev) => prev.map((x) => (x.id === job.id ? updated : x)));
                  }}
                  className={CP_BTN_SECONDARY}
                  aria-label={job.saved ? 'Unsave job' : 'Save job'}
                >
                  {job.saved ? <BookmarkCheck className="w-4 h-4 text-[#527FBD]" /> : <Bookmark className="w-4 h-4" />}
                </button>
                <Link to={`/careerpilot/jobs/${job.id}`} className={CP_BTN_PRIMARY}>
                  View Match
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ================= 3. JOB DETAILS =================
export function CPJobDetailPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [job, setJob] = useState<CPJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    careerPilotApi.jobs
      .get(id)
      .then(setJob)
      .catch((err) => setError(cpExtractError(err)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="h-64 rounded-xl bg-[#1A202B] border border-[#262E3D] animate-pulse" />;
  if (error || !job) {
    return (
      <div className="space-y-4">
        <Link to="/careerpilot/jobs" className="inline-flex items-center gap-1.5 text-sm text-[#9AA5B5] hover:text-[#F5F6F8]">
          <ArrowLeft className="w-4 h-4" /> Back to Jobs
        </Link>
        <div className={`${CP_CARD} p-8 text-sm text-rose-300`}>{error || 'Job not found.'}</div>
      </div>
    );
  }

  const handleTrack = async (status: 'SAVED' | 'PREPARED') => {
    try {
      await careerPilotApi.applications.create({
        jobId: job.id,
        jobTitle: job.title,
        company: job.company,
        location: job.location,
        source: job.externalSource,
        applicationUrl: job.applicationUrl,
        matchScore: job.match.score,
        status,
      });
      onNotify({
        kind: 'success',
        text: status === 'PREPARED' ? 'Prepared application sent to Approval Queue.' : 'Added to Application pipeline.',
      });
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/careerpilot/jobs" className="inline-flex items-center gap-1.5 text-xs text-[#9AA5B5] hover:text-[#F5F6F8]">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Find Jobs
      </Link>

      <CPPageHeader
        title={job.title}
        subtitle={`${job.company} · ${job.location} · ${job.workMode} · ${job.employmentType.replace('_', ' ')}`}
        action={
          <>
            {job.applicationUrl && (
              <a href={safeExternalHref(job.applicationUrl)} target="_blank" rel="noreferrer noopener" className={CP_BTN_SECONDARY}>
                Apply Externally <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button type="button" onClick={() => handleTrack('PREPARED')} className={CP_BTN_PRIMARY}>
              <Briefcase className="w-4 h-4" /> Prepare Application
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className={`${CP_CARD} p-6 lg:col-span-2 space-y-5`}>
          <div>
            <h2 className="text-sm font-semibold text-[#F5F6F8]">Job Description</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1] whitespace-pre-wrap">
              {job.description || 'No description text recorded for this posting.'}
            </p>
          </div>
          <div className="pt-4 border-t border-[#262E3D] flex items-center justify-between">
            <span className="text-xs text-[#6B7689]">Source: {job.externalSource} · Posted {cpFormatDate(job.postedAt)}</span>
            <button
              type="button"
              onClick={async () => {
                await careerPilotApi.jobs.remove(job.id);
                navigate('/careerpilot/jobs');
              }}
              className={CP_BTN_DANGER}
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className={`${CP_CARD} p-5 space-y-4`}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F5F6F8] inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#527FBD]" /> Compatibility
              </h2>
              <CPMatchScore score={job.match.score} />
            </div>
            <ul className="space-y-1.5 text-xs text-[#9AA5B5]">
              {job.match.explanation.map((line, i) => (
                <li key={i}>• {line}</li>
              ))}
            </ul>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-400">Matched Skills</p>
              <p className="mt-1 text-xs text-[#F5F6F8]">
                {job.match.matchedSkills.length ? job.match.matchedSkills.join(', ') : 'None yet — update your skills in Settings.'}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-amber-300">Missing / Skill Gaps</p>
              <p className="mt-1 text-xs text-[#CBD5E1]">
                {job.match.missingSkills.length ? job.match.missingSkills.join(', ') : 'No gaps detected.'}
              </p>
            </div>
          </div>

          <div className={`${CP_CARD} p-5 space-y-2 text-xs text-[#9AA5B5]`}>
            <p><strong className="text-[#F5F6F8]">Compensation:</strong> {job.salaryMin || job.salaryMax ? `${job.salaryCurrency} ${job.salaryMin ?? '?'}–${job.salaryMax ?? '?'}` : 'Not disclosed'}</p>
            <p><strong className="text-[#F5F6F8]">Experience:</strong> {job.experienceMinYears != null ? `${job.experienceMinYears}–${job.experienceMaxYears ?? '+'} yrs` : 'Not specified'}</p>
            <button type="button" onClick={() => handleTrack('SAVED')} className={`${CP_BTN_SECONDARY} w-full mt-3`}>
              Add to Saved Pipeline
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
