import { CalendarClock, FileText, Layers, Pause, Play, Plus, Trash2, Upload } from 'lucide-react';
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
import type { CPJob, CPResumeVersion, CPScheduleFrequency, CPSearchProfile } from '../../types/careerpilot';

const FREQ_OPTIONS: Array<{ value: CPScheduleFrequency; label: string }> = [
  { value: '15m', label: 'Every 15 minutes' },
  { value: '30m', label: 'Every 30 minutes' },
  { value: '1h', label: 'Hourly' },
  { value: '3h', label: 'Every 3 hours' },
  { value: '6h', label: 'Every 6 hours' },
  { value: '12h', label: 'Twice daily' },
  { value: '24h', label: 'Daily' },
  { value: '7d', label: 'Weekly' },
  { value: 'custom', label: 'Custom interval' },
];

// ================= 4. SEARCH PROFILES =================
export function CPProfilesPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const [profiles, setProfiles] = useState<CPSearchProfile[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    jobTitles: '',
    relatedTitles: '',
    skills: '',
    experienceMinYears: 0,
    experienceMaxYears: 3,
    locations: '',
    countries: '',
    salaryCurrency: 'INR',
    salaryMin: '',
    salaryMax: '',
    excludedCompanies: '',
    minMatchScore: 60,
    frequency: '6h' as CPScheduleFrequency,
    customIntervalMinutes: 60,
  });

  const load = useCallback(async () => {
    try {
      setProfiles(await careerPilotApi.profiles.list());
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
      await careerPilotApi.profiles.create({
        name: form.name,
        jobTitles: form.jobTitles.split(',').map((s) => s.trim()).filter(Boolean),
        relatedTitles: form.relatedTitles.split(',').map((s) => s.trim()).filter(Boolean),
        skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
        experienceMinYears: Number(form.experienceMinYears),
        experienceMaxYears: Number(form.experienceMaxYears),
        locations: form.locations.split(',').map((s) => s.trim()).filter(Boolean),
        countries: form.countries.split(',').map((s) => s.trim()).filter(Boolean),
        salaryCurrency: form.salaryCurrency,
        salaryMin: form.salaryMin ? Number(form.salaryMin) : null,
        salaryMax: form.salaryMax ? Number(form.salaryMax) : null,
        excludedCompanies: form.excludedCompanies.split(',').map((s) => s.trim()).filter(Boolean),
        minMatchScore: Number(form.minMatchScore),
        frequency: form.frequency,
        customIntervalMinutes: Number(form.customIntervalMinutes),
      });
      setShowForm(false);
      setForm({
        name: '', jobTitles: '', relatedTitles: '', skills: '', experienceMinYears: 0, experienceMaxYears: 3,
        locations: '', countries: '', salaryCurrency: 'INR', salaryMin: '', salaryMax: '', excludedCompanies: '',
        minMatchScore: 60, frequency: '6h', customIntervalMinutes: 60,
      });
      await load();
      onNotify({ kind: 'success', text: 'Search profile created without altering your verified candidate profile.' });
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    }
  };

  return (
    <div className="space-y-6">
      <CPPageHeader
        title="Search Profiles"
        subtitle="Create unlimited independent search profiles for any role, experience level, or geography."
        action={
          <button type="button" onClick={() => setShowForm((v) => !v)} className={CP_BTN_PRIMARY}>
            <Plus className="w-4 h-4" /> New Profile
          </button>
        }
      />

      {showForm && (
        <form onSubmit={handleCreate} className={`${CP_CARD} p-5 space-y-4`}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <CPField label="Profile Name *">
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Backend Roles — Remote" className={CP_INPUT} />
            </CPField>
            <CPField label="Target Job Titles (comma-separated)">
              <input value={form.jobTitles} onChange={(e) => setForm({ ...form, jobTitles: e.target.value })} placeholder="e.g. Software Engineer, Analyst" className={CP_INPUT} />
            </CPField>
            <CPField label="Skills (comma-separated)">
              <input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} className={CP_INPUT} />
            </CPField>
            <CPField label="Locations">
              <input value={form.locations} onChange={(e) => setForm({ ...form, locations: e.target.value })} placeholder="Remote, city names..." className={CP_INPUT} />
            </CPField>
            <CPField label="Countries">
              <input value={form.countries} onChange={(e) => setForm({ ...form, countries: e.target.value })} placeholder="India, Germany, Global..." className={CP_INPUT} />
            </CPField>
            <CPField label="Excluded Companies">
              <input value={form.excludedCompanies} onChange={(e) => setForm({ ...form, excludedCompanies: e.target.value })} className={CP_INPUT} />
            </CPField>
            <CPField label="Min Experience (yrs)">
              <input type="number" min={0} value={form.experienceMinYears} onChange={(e) => setForm({ ...form, experienceMinYears: Number(e.target.value) })} className={CP_INPUT} />
            </CPField>
            <CPField label="Max Experience (yrs)">
              <input type="number" min={0} value={form.experienceMaxYears} onChange={(e) => setForm({ ...form, experienceMaxYears: Number(e.target.value) })} className={CP_INPUT} />
            </CPField>
            <CPField label="Minimum Match Score (%)">
              <input type="number" min={0} max={100} value={form.minMatchScore} onChange={(e) => setForm({ ...form, minMatchScore: Number(e.target.value) })} className={CP_INPUT} />
            </CPField>
          </div>
          <div className="flex gap-2">
            <button type="submit" className={CP_BTN_PRIMARY}>Save Search Profile</button>
            <button type="button" onClick={() => setShowForm(false)} className={CP_BTN_SECONDARY}>Cancel</button>
          </div>
        </form>
      )}

      {profiles.length === 0 ? (
        <CPEmptyState
          icon={<Layers className="w-5 h-5" />}
          title="No search profiles yet"
          description="Configure independent job search rules without modifying your actual skills or experience."
          action={<button type="button" onClick={() => setShowForm(true)} className={CP_BTN_PRIMARY}>Create Profile</button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {profiles.map((p) => (
            <div key={p.id} className={`${CP_CARD} p-5 space-y-3`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#F5F6F8]">{p.name}</h3>
                  <p className="text-xs text-[#9AA5B5] mt-0.5">
                    Min match {p.minMatchScore}% · {p.experienceMinYears}–{p.experienceMaxYears} yrs · {FREQ_OPTIONS.find((f) => f.value === p.frequency)?.label}
                  </p>
                </div>
                <CPStatusTag status={p.enabled ? 'SCHEDULED' : 'PAUSED'} />
              </div>
              {p.jobTitles.length > 0 && <p className="text-xs text-[#CBD5E1]">Roles: {p.jobTitles.join(', ')}</p>}
              {p.locations.length > 0 && <p className="text-xs text-[#9AA5B5]">Locations: {p.locations.join(', ')}</p>}
              <div className="pt-2 border-t border-[#262E3D] flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await careerPilotApi.profiles.update(p.id, { enabled: !p.enabled });
                    load();
                  }}
                  className={CP_BTN_SECONDARY}
                >
                  {p.enabled ? <><Pause className="w-3.5 h-3.5" /> Pause</> : <><Play className="w-3.5 h-3.5" /> Enable</>}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await careerPilotApi.profiles.run(p.id);
                    onNotify({ kind: 'success', text: `Run complete: ${r.addedFromAts} new ATS listing(s), ${r.matchedCount} matched.` });
                    load();
                  }}
                  className={CP_BTN_PRIMARY}
                >
                  Run Now
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await careerPilotApi.profiles.remove(p.id);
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

// ================= 5. SEARCH SCHEDULER =================
export function CPSchedulerPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const [profiles, setProfiles] = useState<CPSearchProfile[]>([]);

  const load = useCallback(async () => {
    try {
      setProfiles(await careerPilotApi.profiles.list());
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
        title="Search Scheduler"
        subtitle="Configure automated search intervals across your active profiles. Background Quartz/Spring cron runs in the standalone Java backend."
      />
      {profiles.length === 0 ? (
        <CPEmptyState
          icon={<CalendarClock className="w-5 h-5" />}
          title="No schedules configured"
          description="Create at least one Search Profile to configure frequencies, pause/resume, or trigger immediate runs."
        />
      ) : (
        <div className={`${CP_CARD} overflow-x-auto`}>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#262E3D] text-xs text-[#9AA5B5]">
              <tr>
                <th className="px-5 py-3 font-medium">Profile</th>
                <th className="px-5 py-3 font-medium">Frequency</th>
                <th className="px-5 py-3 font-medium">Last Run</th>
                <th className="px-5 py-3 font-medium">Next Scheduled</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262E3D]">
              {profiles.map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-3.5 font-medium text-[#F5F6F8]">{p.name}</td>
                  <td className="px-5 py-3.5">
                    <select
                      value={p.frequency}
                      onChange={async (e) => {
                        await careerPilotApi.profiles.update(p.id, { frequency: e.target.value as CPScheduleFrequency });
                        onNotify({ kind: 'success', text: 'Schedule updated.' });
                        load();
                      }}
                      className={`${CP_INPUT} py-1.5 text-xs w-44`}
                    >
                      {FREQ_OPTIONS.map((f) => (
                        <option key={f.value} value={f.value}>{f.label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#9AA5B5]">{cpFormatDateTime(p.lastRunAt)}</td>
                  <td className="px-5 py-3.5 text-xs text-[#9AA5B5]">{p.enabled ? cpFormatDateTime(p.nextRunAt) : 'Paused'}</td>
                  <td className="px-5 py-3.5"><CPStatusTag status={p.enabled ? 'SCHEDULED' : 'PAUSED'} /></td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await careerPilotApi.profiles.update(p.id, { enabled: !p.enabled });
                        load();
                      }}
                      className="text-xs text-[#9AA5B5] hover:text-[#F5F6F8] cursor-pointer"
                    >
                      {p.enabled ? 'Pause' : 'Resume'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await careerPilotApi.profiles.run(p.id);
                        onNotify({ kind: 'success', text: `Ran "${p.name}": ${r.addedFromAts} added, ${r.matchedCount} matched.` });
                        load();
                      }}
                      className="text-xs font-medium text-[#527FBD] hover:underline cursor-pointer"
                    >
                      Run Now
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ================= 6. RESUME STUDIO =================
export function CPResumesPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const [resumes, setResumes] = useState<CPResumeVersion[]>([]);
  const [jobs, setJobs] = useState<CPJob[]>([]);
  const [title, setTitle] = useState('');
  const [rawText, setRawText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [jdInput, setJdInput] = useState('');

  const load = useCallback(async () => {
    try {
      const [r, j] = await Promise.all([careerPilotApi.resumes.list(), careerPilotApi.jobs.list()]);
      setResumes(r);
      setJobs(j);
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    }
  }, [onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!file && !rawText.trim()) {
      onNotify({ kind: 'error', text: 'Select a PDF/DOCX/TXT file or paste your resume text.' });
      return;
    }
    try {
      const fd = new FormData();
      fd.append('title', title || file?.name || 'Master Resume');
      fd.append('rawText', rawText);
      if (file) fd.append('file', file);
      await careerPilotApi.resumes.upload(fd);
      setTitle('');
      setRawText('');
      setFile(null);
      await load();
      onNotify({ kind: 'success', text: 'Resume version uploaded and parsed.' });
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    }
  };

  return (
    <div className="space-y-6">
      <CPPageHeader
        title="Resume Studio"
        subtitle="Upload master resumes (PDF, DOCX, TXT), run ATS keyword scoring against any posting, and track reviewed versions."
      />

      <form onSubmit={handleUpload} className={`${CP_CARD} p-5 space-y-4`}>
        <h2 className="text-sm font-semibold text-[#F5F6F8]">Upload or Paste Master Resume</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CPField label="Version Title">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Master Resume — 2026" className={CP_INPUT} />
          </CPField>
          <CPField label="Resume File (PDF, DOCX, TXT)">
            <input
              type="file"
              accept=".pdf,.doc,.docx,.txt,.md"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-[#9AA5B5] file:mr-3 file:rounded-md file:border file:border-[#2C3545] file:bg-[#10141C] file:px-3 file:py-1.5 file:text-xs file:text-[#F5F6F8] cursor-pointer"
            />
          </CPField>
        </div>
        <CPField label="Resume Text (optional if uploading a file — recommended for exact ATS scoring)">
          <textarea rows={4} value={rawText} onChange={(e) => setRawText(e.target.value)} placeholder="Paste your resume text to extract skills and compare ATS keywords..." className={CP_INPUT} />
        </CPField>
        <button type="submit" className={CP_BTN_PRIMARY}>
          <Upload className="w-4 h-4" /> Save &amp; Parse Resume
        </button>
      </form>

      {resumes.length === 0 ? (
        <CPEmptyState
          icon={<FileText className="w-5 h-5" />}
          title="No resume versions saved"
          description="Upload a resume or paste your text above to extract skills and run ATS keyword gap checks."
        />
      ) : (
        <div className="space-y-4">
          {resumes.map((r) => (
            <div key={r.id} className={`${CP_CARD} p-5 space-y-4`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#F5F6F8]">
                    {r.title} <span className="font-mono text-xs text-[#9AA5B5]">v{r.versionNumber}</span>
                    {r.isMaster && <span className="ml-2 text-xs text-[#527FBD]">Master</span>}
                  </h3>
                  <p className="text-xs text-[#9AA5B5] mt-0.5">
                    {r.fileName} · {r.extractedSkills.length} extracted skills · {r.reviewStatus}
                    {r.atsScore !== null && ` · ATS Score: ${r.atsScore}%`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await careerPilotApi.resumes.update(r.id, { reviewStatus: 'APPROVED' });
                      load();
                      onNotify({ kind: 'success', text: 'Marked as reviewed & approved.' });
                    }}
                    className={CP_BTN_SECONDARY}
                  >
                    Approve Version
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await careerPilotApi.resumes.remove(r.id);
                      load();
                    }}
                    className={CP_BTN_DANGER}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {r.extractedSkills.length > 0 && (
                <p className="text-xs text-[#CBD5E1]">
                  <strong className="text-[#9AA5B5]">Extracted skills:</strong> {r.extractedSkills.join(', ')}
                </p>
              )}

              <div className="pt-3 border-t border-[#262E3D] grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                <CPField label="Target Tracked Job">
                  <select value={selectedJobId} onChange={(e) => setSelectedJobId(e.target.value)} className={CP_INPUT}>
                    <option value="">Or paste JD below...</option>
                    {jobs.map((j) => (
                      <option key={j.id} value={j.id}>{j.title} — {j.company}</option>
                    ))}
                  </select>
                </CPField>
                <CPField label="Custom JD snippet">
                  <input value={jdInput} onChange={(e) => setJdInput(e.target.value)} placeholder="Paste required skills or JD..." className={CP_INPUT} />
                </CPField>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await careerPilotApi.resumes.analyzeAts(r.id, {
                        jobId: selectedJobId || undefined,
                        jobDescription: jdInput || undefined,
                      });
                      onNotify({ kind: 'success', text: 'ATS keyword analysis complete.' });
                      load();
                    } catch (err) {
                      onNotify({ kind: 'error', text: cpExtractError(err) });
                    }
                  }}
                  className={CP_BTN_SECONDARY}
                >
                  Run ATS Analysis
                </button>
              </div>

              {r.atsScore !== null && (
                <div className="rounded-lg border border-[#262E3D] bg-[#10141C] p-3.5 text-xs space-y-1">
                  <p className="text-[#F5F6F8] font-medium">ATS Score: <span className="font-mono">{r.atsScore}%</span> ({r.targetRole || 'Custom JD'})</p>
                  <p className="text-emerald-300">Matched: {r.atsMatchedKeywords.join(', ') || 'None'}</p>
                  <p className="text-amber-300">Missing: {r.atsMissingKeywords.join(', ') || 'None'}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
