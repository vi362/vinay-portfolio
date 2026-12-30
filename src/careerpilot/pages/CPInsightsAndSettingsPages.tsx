import { Download, PlugZap, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { careerPilotApi, cpExtractError, CAREERPILOT_API_BASE_URL } from '../api/careerPilotApi';
import {
  CP_BTN_DANGER,
  CP_BTN_PRIMARY,
  CP_BTN_SECONDARY,
  CP_CARD,
  CP_INPUT,
  CPField,
  CPPageHeader,
  CPStatusTag,
  cpFormatDateTime,
  type CPToast,
} from '../components/CPPrimitives';
import { useCareerPilotAuth } from '../contexts/CareerPilotAuthContext';
import type { CPAnalyticsData, CPIntegration, CPWorkMode } from '../../types/careerpilot';

// ================= 14. ANALYTICS =================
export function CPAnalyticsPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const [data, setData] = useState<CPAnalyticsData | null>(null);

  useEffect(() => {
    careerPilotApi
      .getAnalytics()
      .then(setData)
      .catch((err) => onNotify({ kind: 'error', text: cpExtractError(err) }));
  }, [onNotify]);

  if (!data) return <div className="h-64 rounded-xl bg-[#1A202B] border border-[#262E3D] animate-pulse" />;

  return (
    <div className="space-y-6">
      <CPPageHeader
        title="Analytics"
        subtitle="Computed directly from your private CareerPilot database — zero hardcoded metrics."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Saved → Applied Rate', val: `${data.conversionRates.savedToApplied}%` },
          { label: 'Applied → Interview Rate', val: `${data.conversionRates.appliedToInterview}%` },
          { label: 'Interview → Offer Rate', val: `${data.conversionRates.interviewToOffer}%` },
        ].map((c) => (
          <div key={c.label} className={`${CP_CARD} p-5`}>
            <p className="text-xs text-[#9AA5B5]">{c.label}</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#F5F6F8] tabular-nums">{c.val}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`${CP_CARD} p-5 space-y-4`}>
          <h2 className="text-sm font-semibold text-[#F5F6F8]">Job Match Score Distribution</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.matchDistribution}>
                <XAxis dataKey="bucket" stroke="#9AA5B5" fontSize={12} tickLine={false} />
                <YAxis stroke="#9AA5B5" fontSize={12} allowDecimals={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#10141C', border: '1px solid #2C3545', color: '#F5F6F8', fontSize: 12 }} />
                <Bar dataKey="count" fill="#527FBD" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`${CP_CARD} p-5 space-y-4`}>
          <h2 className="text-sm font-semibold text-[#F5F6F8]">Applications by Stage</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.applicationsByStatus}>
                <XAxis dataKey="status" stroke="#9AA5B5" fontSize={10} tickLine={false} />
                <YAxis stroke="#9AA5B5" fontSize={12} allowDecimals={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#10141C', border: '1px solid #2C3545', color: '#F5F6F8', fontSize: 12 }} />
                <Bar dataKey="count" fill="#3B82B6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className={`${CP_CARD} overflow-hidden`}>
        <div className="px-5 py-4 border-b border-[#262E3D]">
          <h2 className="text-sm font-semibold text-[#F5F6F8]">Job Source Performance</h2>
        </div>
        {data.sourcePerformance.length === 0 ? (
          <p className="p-6 text-xs text-[#9AA5B5]">No job source metrics yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#262E3D] text-[#9AA5B5]">
              <tr>
                <th className="px-5 py-3 font-medium">Source</th>
                <th className="px-5 py-3 font-medium">Jobs</th>
                <th className="px-5 py-3 font-medium">Avg Match</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262E3D]">
              {data.sourcePerformance.map((s) => (
                <tr key={s.source}>
                  <td className="px-5 py-3 text-[#F5F6F8] font-medium">{s.source}</td>
                  <td className="px-5 py-3 font-mono text-[#9AA5B5]">{s.jobs}</td>
                  <td className="px-5 py-3 font-mono text-[#F5F6F8]">{s.avgMatch}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ================= 15. INTEGRATIONS =================
export function CPIntegrationsPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const [items, setItems] = useState<CPIntegration[]>([]);
  const [slugs, setSlugs] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const list = await careerPilotApi.integrations.list();
      setItems(list);
      const map: Record<string, string> = {};
      list.forEach((i) => (map[i.provider] = i.configSlug || ''));
      setSlugs(map);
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
        title="Integrations"
        subtitle={`Active API target: ${CAREERPILOT_API_BASE_URL}. Official public ATS feeds work live; third-party boards requiring partner APIs are honestly marked.`}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((it) => (
          <div key={it.id} className={`${CP_CARD} p-5 flex flex-col gap-3`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <PlugZap className={`w-4 h-4 ${it.connected ? 'text-emerald-400' : 'text-[#527FBD]'}`} />
                <h3 className="text-sm font-semibold text-[#F5F6F8]">{it.displayName}</h3>
              </div>
              <CPStatusTag status={it.connected ? 'APPROVED' : it.supportedInCurrentEnv ? 'IDLE' : 'PAUSED'} />
            </div>
            <p className="text-xs text-[#9AA5B5] leading-relaxed">{it.notes}</p>
            <p className="text-[11px] text-[#6B7689]">
              Status: {it.statusLabel}{it.lastSyncAt ? ` · Last synced ${cpFormatDateTime(it.lastSyncAt)}` : ''}
            </p>
            {it.supportedInCurrentEnv && (
              <div className="pt-2 border-t border-[#262E3D] flex flex-col sm:flex-row gap-2">
                <input
                  value={slugs[it.provider] || ''}
                  onChange={(e) => setSlugs({ ...slugs, [it.provider]: e.target.value })}
                  placeholder="Board slug (e.g. stripe)"
                  className={CP_INPUT}
                />
                {it.connected ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await careerPilotApi.integrations.configure(it.provider, { action: 'disconnect' });
                      load();
                      onNotify({ kind: 'info', text: `${it.displayName} disconnected.` });
                    }}
                    className={CP_BTN_DANGER}
                  >
                    Disconnect
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await careerPilotApi.integrations.configure(it.provider, {
                          action: 'connect',
                          configSlug: slugs[it.provider] || '',
                        });
                        load();
                        onNotify({ kind: 'success', text: `${it.displayName} connected.` });
                      } catch (err) {
                        onNotify({ kind: 'error', text: cpExtractError(err) });
                      }
                    }}
                    className={CP_BTN_PRIMARY}
                  >
                    Connect
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ================= 16. SETTINGS =================
export function CPSettingsPage({ onNotify }: { onNotify: (t: CPToast) => void }) {
  const { user, setUser, logout } = useCareerPilotAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [headline, setHeadline] = useState(user?.profile.headline || '');
  const [skillsText, setSkillsText] = useState((user?.profile.skills || []).join(', '));
  const [rolesText, setRolesText] = useState((user?.profile.preferredRoles || []).join(', '));
  const [locationsText, setLocationsText] = useState((user?.profile.locations || []).join(', '));
  const [experienceYears, setExperienceYears] = useState(user?.profile.experienceYears ?? 0);
  const [workMode, setWorkMode] = useState<CPWorkMode>(user?.profile.workMode || 'ANY');
  const [education, setEducation] = useState(user?.profile.education || '');
  const [salaryCurrency, setSalaryCurrency] = useState(user?.profile.salaryCurrency || 'INR');
  const [minAlertScore, setMinAlertScore] = useState(user?.preferences.minAlertScore ?? 65);
  const [matchAlerts, setMatchAlerts] = useState(user?.preferences.matchAlerts ?? true);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await careerPilotApi.settings.updateProfile({
        fullName,
        profile: {
          headline,
          skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
          preferredRoles: rolesText.split(',').map((s) => s.trim()).filter(Boolean),
          locations: locationsText.split(',').map((s) => s.trim()).filter(Boolean),
          experienceYears: Number(experienceYears) || 0,
          workMode,
          education,
          salaryCurrency,
        },
        preferences: {
          minAlertScore: Number(minAlertScore) || 0,
          matchAlerts,
        },
      });
      setUser(updated);
      onNotify({ kind: 'success', text: 'Profile saved and job compatibility scores recalculated.' });
    } catch (err) {
      onNotify({ kind: 'error', text: cpExtractError(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <CPPageHeader
        title="Settings"
        subtitle="Configure your candidate profile, matching preferences, security, and private data controls."
      />

      <form onSubmit={handleSave} className={`${CP_CARD} p-6 space-y-4`}>
        <h2 className="text-sm font-semibold text-[#F5F6F8]">Candidate Profile (Drives Job Matching)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CPField label="Full Name">
            <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className={CP_INPUT} />
          </CPField>
          <CPField label="Professional Headline">
            <input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Any role or discipline..." className={CP_INPUT} />
          </CPField>
          <CPField label="Experience (Years)">
            <input type="number" min={0} max={60} value={experienceYears} onChange={(e) => setExperienceYears(Number(e.target.value))} className={CP_INPUT} />
          </CPField>
          <CPField label="Preferred Work Arrangement">
            <select value={workMode} onChange={(e) => setWorkMode(e.target.value as CPWorkMode)} className={CP_INPUT}>
              <option value="ANY">Any</option>
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
              <option value="ONSITE">Onsite</option>
            </select>
          </CPField>
          <CPField label="Education">
            <input value={education} onChange={(e) => setEducation(e.target.value)} className={CP_INPUT} />
          </CPField>
          <CPField label="Salary Currency">
            <input value={salaryCurrency} onChange={(e) => setSalaryCurrency(e.target.value)} placeholder="INR, USD, EUR..." className={CP_INPUT} />
          </CPField>
        </div>
        <CPField label="Your Actual Skills (comma-separated)">
          <textarea rows={2} value={skillsText} onChange={(e) => setSkillsText(e.target.value)} placeholder="Add your real verified skills..." className={CP_INPUT} />
        </CPField>
        <CPField label="Preferred Target Roles (comma-separated)">
          <input value={rolesText} onChange={(e) => setRolesText(e.target.value)} className={CP_INPUT} />
        </CPField>
        <CPField label="Preferred Locations (comma-separated)">
          <input value={locationsText} onChange={(e) => setLocationsText(e.target.value)} className={CP_INPUT} />
        </CPField>
        <div className="pt-2 flex flex-wrap items-center gap-6 text-xs text-[#F5F6F8]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={matchAlerts} onChange={(e) => setMatchAlerts(e.target.checked)} className="accent-[#527FBD]" />
            In-app high-match alerts
          </label>
          <label className="inline-flex items-center gap-2">
            Alert threshold (%)
            <input type="number" min={0} max={100} value={minAlertScore} onChange={(e) => setMinAlertScore(Number(e.target.value))} className={`${CP_INPUT} w-20 py-1`} />
          </label>
        </div>
        <p className="text-[11px] text-[#6B7689]">
          AI Engine: {user?.preferences.aiProviderLabel || 'Local Deterministic Engine (OpenAI API not connected)'}
        </p>
        <button type="submit" disabled={saving} className={CP_BTN_PRIMARY}>
          {saving ? 'Saving...' : 'Save Profile & Recalculate Matches'}
        </button>
      </form>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            const msg = await careerPilotApi.auth.changePassword(pwForm);
            setPwForm({ currentPassword: '', newPassword: '' });
            onNotify({ kind: 'success', text: msg });
          } catch (err) {
            onNotify({ kind: 'error', text: cpExtractError(err) });
          }
        }}
        className={`${CP_CARD} p-6 space-y-4`}
      >
        <h2 className="text-sm font-semibold text-[#F5F6F8]">Security — Change Password</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CPField label="Current Password">
            <input type="password" required value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} className={CP_INPUT} />
          </CPField>
          <CPField label="New Password (min 8 chars)">
            <input type="password" required minLength={8} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} className={CP_INPUT} />
          </CPField>
        </div>
        <button type="submit" className={CP_BTN_SECONDARY}>Update Password</button>
      </form>

      <div className={`${CP_CARD} p-6 space-y-4`}>
        <h2 className="text-sm font-semibold text-[#F5F6F8]">Privacy &amp; Data Controls</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => careerPilotApi.settings.exportData().then(() => onNotify({ kind: 'success', text: 'Exported careerpilot-ai-export.json' }))}
            className={CP_BTN_SECONDARY}
          >
            <Download className="w-4 h-4" /> Export My Data (JSON)
          </button>
          <button
            type="button"
            onClick={async () => {
              if (!window.confirm('Permanently delete your CareerPilot AI account and all saved career data? This cannot be undone.')) return;
              await careerPilotApi.settings.deleteAccount();
              await logout();
            }}
            className={CP_BTN_DANGER}
          >
            <Trash2 className="w-4 h-4" /> Delete Account &amp; Data
          </button>
        </div>
      </div>
    </div>
  );
}
