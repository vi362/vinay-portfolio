import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { extractApiError } from '../../api/axiosInstance';
import { adminApi } from '../../api/portfolioApi';
import type { LeetCodeProfile, LeetCodeSyncLog } from '../../types/portfolio';
import { formatShortDate, safeExternalHref } from '../../utils/url';
import { Field, INPUT_CLS } from './AdminPrimitives';

const INTERVAL_OPTIONS = [
  { label: 'Every 15 minutes', value: 15 },
  { label: 'Every 30 minutes', value: 30 },
  { label: 'Every 1 hour', value: 60 },
  { label: 'Every 6 hours', value: 360 },
  { label: 'Every 12 hours', value: 720 },
  { label: 'Every 24 hours', value: 1440 },
  { label: 'Weekly (7 days)', value: 10080 },
];

interface LeetCodeManagerProps {
  profile: LeetCodeProfile;
  syncHistory: LeetCodeSyncLog[];
  onUpdated: (profile: LeetCodeProfile, syncHistory: LeetCodeSyncLog[]) => void;
  onNotify: (kind: 'success' | 'error', text: string) => void;
}

export function LeetCodeManager({
  profile: initialProfile,
  syncHistory,
  onUpdated,
  onNotify,
}: LeetCodeManagerProps) {
  const [draft, setDraft] = useState<LeetCodeProfile>(initialProfile);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const sum = Number(draft.easySolved) + Number(draft.mediumSolved) + Number(draft.hardSolved);
    if (Number(draft.totalSolved) < sum) {
      onNotify('error', `Total solved (${draft.totalSolved}) cannot be less than Easy + Medium + Hard (${sum}).`);
      return;
    }

    setSaving(true);
    try {
      const res = await adminApi.leetcode.update({
        username: draft.username,
        profileUrl: draft.profileUrl,
        totalSolved: Number(draft.totalSolved) || 0,
        easySolved: Number(draft.easySolved) || 0,
        mediumSolved: Number(draft.mediumSolved) || 0,
        hardSolved: Number(draft.hardSolved) || 0,
        contestRating: draft.contestRating === null ? null : Number(draft.contestRating),
        globalRanking: draft.globalRanking === null ? null : Number(draft.globalRanking),
        topPercentage: draft.topPercentage === null ? null : Number(draft.topPercentage),
        attendedContests: Number(draft.attendedContests) || 0,
        maxStreak: Number(draft.maxStreak) || 0,
        activeDays: Number(draft.activeDays) || 0,
        reputation: Number(draft.reputation) || 0,
        enabled: draft.enabled,
        autoSyncEnabled: draft.autoSyncEnabled,
        syncIntervalMinutes: Number(draft.syncIntervalMinutes) || 360,
      });
      setDraft(res.profile);
      onUpdated(res.profile, res.syncHistory);
      onNotify('success', 'LeetCode profile settings and statistics saved.');
    } catch (err) {
      onNotify('error', extractApiError(err, 'Failed to save LeetCode profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await adminApi.leetcode.sync();
      setDraft(res.profile);
      onUpdated(res.profile, res.syncHistory);
      if (res.log.status === 'FAILED') {
        onNotify('error', res.log.errorDetails || res.log.message);
      } else if (res.log.status === 'SKIPPED') {
        onNotify('error', res.log.message);
      } else {
        onNotify('success', res.log.message);
      }
    } catch (err) {
      onNotify('error', extractApiError(err, 'Manual LeetCode sync failed.'));
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleVisibility = async () => {
    const nextEnabled = !draft.enabled;
    try {
      const res = await adminApi.leetcode.setVisibility(nextEnabled);
      setDraft(res.profile);
      onUpdated(res.profile, res.syncHistory);
      onNotify('success', nextEnabled ? 'LeetCode section is now visible publicly.' : 'LeetCode section hidden from public site.');
    } catch (err) {
      onNotify('error', extractApiError(err, 'Could not update visibility.'));
    }
  };

  const handleClearHistory = async () => {
    setClearingHistory(true);
    try {
      await adminApi.leetcode.clearHistory();
      onUpdated(draft, []);
      onNotify('success', 'Synchronization history cleared.');
    } catch (err) {
      onNotify('error', extractApiError(err, 'Could not clear sync history.'));
    } finally {
      setClearingHistory(false);
    }
  };

  const sumDifficulty = (Number(draft.easySolved) || 0) + (Number(draft.mediumSolved) || 0) + (Number(draft.hardSolved) || 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-ink">LeetCode Integration</h1>
          <p className="mt-1 text-xs text-muted">
            Manage your LeetCode profile URL, statistics, visibility, automatic sync schedule, and sync logs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleVisibility}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
              draft.enabled
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-line bg-surface text-muted hover:text-ink'
            }`}
          >
            {draft.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {draft.enabled ? 'Visible Publicly' : 'Hidden Publicly'}
          </button>
          <a
            href={safeExternalHref(draft.profileUrl || `https://leetcode.com/u/${draft.username}/`)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line bg-surface text-xs font-medium text-ink hover:bg-surface-subtle transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open Profile
          </a>
          <button
            type="button"
            disabled={syncing}
            onClick={handleSync}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover disabled:opacity-60 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Refresh Statistics'}
          </button>
        </div>
      </div>

      {/* Sync error banner */}
      {draft.lastSyncStatus === 'FAILED' && draft.lastSyncError && (
        <div className="p-4 rounded-xl border border-rose-500/40 bg-rose-500/10 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <p className="font-semibold text-rose-700 dark:text-rose-300">
              Last API synchronization failed (stored statistics preserved)
            </p>
            <p className="mt-0.5 text-rose-700/90 dark:text-rose-300/90">{draft.lastSyncError}</p>
          </div>
        </div>
      )}

      {draft.lastSyncStatus === 'PARTIAL' && draft.lastSyncError && (
        <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-500/10 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <p className="font-semibold text-amber-700 dark:text-amber-300">
              Partial synchronization completed
            </p>
            <p className="mt-0.5 text-amber-700/90 dark:text-amber-300/90">{draft.lastSyncError}</p>
          </div>
        </div>
      )}

      {/* Summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-line bg-surface">
          <p className="text-xs text-muted">Total Solved</p>
          <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">{draft.totalSolved}</p>
          <p className="text-[11px] text-muted mt-0.5 font-mono tabular-nums">
            E {draft.easySolved} · M {draft.mediumSolved} · H {draft.hardSolved}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-line bg-surface">
          <p className="text-xs text-muted">Contest Rating</p>
          <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
            {draft.contestRating !== null ? Math.round(draft.contestRating) : 'Unrated'}
          </p>
          <p className="text-[11px] text-muted mt-0.5">
            {draft.attendedContests} contest{draft.attendedContests === 1 ? '' : 's'}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-line bg-surface">
          <p className="text-xs text-muted">Sync Status</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-ink">
            {draft.lastSyncStatus === 'SUCCESS' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            ) : draft.lastSyncStatus === 'FAILED' ? (
              <AlertTriangle className="w-4 h-4 text-rose-500" />
            ) : (
              <RefreshCw className="w-4 h-4 text-muted" />
            )}
            {draft.lastSyncStatus}
          </p>
          <p className="text-[11px] text-muted mt-0.5">
            {draft.lastSyncedAt ? formatShortDate(draft.lastSyncedAt) : 'Not synced yet'}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-line bg-surface">
          <p className="text-xs text-muted">Auto-Sync Schedule</p>
          <p className="mt-1 text-sm font-bold text-ink">
            {draft.autoSyncEnabled ? `Every ${draft.syncIntervalMinutes} min` : 'Disabled'}
          </p>
          <p className="text-[11px] text-muted mt-0.5">
            {draft.autoSyncEnabled ? 'Runs in background' : 'Manual refresh only'}
          </p>
        </div>
      </div>

      {/* Main Editor Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <div className="rounded-2xl border border-line bg-surface p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-line">
            <div>
              <h2 className="font-display text-sm font-bold text-ink">Account &amp; Profile URL</h2>
              <p className="text-xs text-muted">Used for live LeetCode GraphQL sync and public links.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="LeetCode Username">
              <input
                type="text"
                required
                value={draft.username}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft((cur) => ({
                    ...cur,
                    username: val,
                    profileUrl:
                      !cur.profileUrl || cur.profileUrl.includes(`leetcode.com/u/${cur.username}`)
                        ? `https://leetcode.com/u/${val.trim()}/`
                        : cur.profileUrl,
                  }));
                }}
                placeholder="Vinay7221"
                className={INPUT_CLS}
              />
            </Field>
            <Field label="Public Profile URL">
              <input
                type="url"
                required
                value={draft.profileUrl}
                onChange={(e) => setDraft({ ...draft, profileUrl: e.target.value })}
                placeholder="https://leetcode.com/u/Vinay7221/"
                className={INPUT_CLS}
              />
            </Field>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-line">
            <div>
              <h2 className="font-display text-sm font-bold text-ink">Statistics (Manual Override / Fallback)</h2>
              <p className="text-xs text-muted">
                Update numbers manually whenever needed. Failed API calls never overwrite these saved values.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDraft({ ...draft, totalSolved: sumDifficulty })}
              className="text-xs font-semibold text-accent hover:text-accent-hover cursor-pointer whitespace-nowrap"
            >
              Set Total = Sum ({sumDifficulty})
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Field label="Total Solved">
              <input
                type="number"
                min={0}
                value={draft.totalSolved}
                onChange={(e) => setDraft({ ...draft, totalSolved: Math.max(0, Number(e.target.value) || 0) })}
                className={INPUT_CLS}
              />
            </Field>
            <Field label="Easy Solved">
              <input
                type="number"
                min={0}
                value={draft.easySolved}
                onChange={(e) => setDraft({ ...draft, easySolved: Math.max(0, Number(e.target.value) || 0) })}
                className={INPUT_CLS}
              />
            </Field>
            <Field label="Medium Solved">
              <input
                type="number"
                min={0}
                value={draft.mediumSolved}
                onChange={(e) => setDraft({ ...draft, mediumSolved: Math.max(0, Number(e.target.value) || 0) })}
                className={INPUT_CLS}
              />
            </Field>
            <Field label="Hard Solved">
              <input
                type="number"
                min={0}
                value={draft.hardSolved}
                onChange={(e) => setDraft({ ...draft, hardSolved: Math.max(0, Number(e.target.value) || 0) })}
                className={INPUT_CLS}
              />
            </Field>
            <Field label="Contest Rating (optional)">
              <input
                type="number"
                min={0}
                step="0.01"
                value={draft.contestRating ?? ''}
                placeholder="Unrated"
                onChange={(e) =>
                  setDraft({ ...draft, contestRating: e.target.value === '' ? null : Number(e.target.value) })
                }
                className={INPUT_CLS}
              />
            </Field>
            <Field label="Global Ranking (optional)">
              <input
                type="number"
                min={1}
                value={draft.globalRanking ?? ''}
                placeholder="Unranked"
                onChange={(e) =>
                  setDraft({ ...draft, globalRanking: e.target.value === '' ? null : Number(e.target.value) })
                }
                className={INPUT_CLS}
              />
            </Field>
            <Field label="Max Streak (days)">
              <input
                type="number"
                min={0}
                value={draft.maxStreak}
                onChange={(e) => setDraft({ ...draft, maxStreak: Math.max(0, Number(e.target.value) || 0) })}
                className={INPUT_CLS}
              />
            </Field>
            <Field label="Active Coding Days">
              <input
                type="number"
                min={0}
                value={draft.activeDays}
                onChange={(e) => setDraft({ ...draft, activeDays: Math.max(0, Number(e.target.value) || 0) })}
                className={INPUT_CLS}
              />
            </Field>
            <Field label="Top Percentage (%)">
              <input
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={draft.topPercentage ?? ''}
                placeholder="Optional"
                onChange={(e) =>
                  setDraft({ ...draft, topPercentage: e.target.value === '' ? null : Number(e.target.value) })
                }
                className={INPUT_CLS}
              />
            </Field>
            <Field label="Attended Contests">
              <input
                type="number"
                min={0}
                value={draft.attendedContests}
                onChange={(e) => setDraft({ ...draft, attendedContests: Math.max(0, Number(e.target.value) || 0) })}
                className={INPUT_CLS}
              />
            </Field>
            <Field label="Reputation">
              <input
                type="number"
                min={0}
                value={draft.reputation}
                onChange={(e) => setDraft({ ...draft, reputation: Math.max(0, Number(e.target.value) || 0) })}
                className={INPUT_CLS}
              />
            </Field>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 space-y-4">
          <h2 className="font-display text-sm font-bold text-ink">Synchronization &amp; Visibility Settings</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="space-y-2.5 text-sm text-ink">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.enabled}
                  onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
                  className="w-4 h-4 accent-[var(--vk-accent)]"
                />
                Show LeetCode section on public portfolio
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.autoSyncEnabled}
                  onChange={(e) => setDraft({ ...draft, autoSyncEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[var(--vk-accent)]"
                />
                Enable automatic scheduled synchronization
              </label>
            </div>
            <Field label="Sync Interval">
              <select
                value={draft.syncIntervalMinutes}
                onChange={(e) => setDraft({ ...draft, syncIntervalMinutes: Number(e.target.value) })}
                className={INPUT_CLS}
              >
                {INTERVAL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => adminApi.downloadSqlSchema('v2')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line bg-surface text-xs font-medium text-ink hover:bg-surface-subtle cursor-pointer"
            >
              <Database className="w-3.5 h-3.5 text-accent" />
              Download V2 SQL Migration
              <Download className="w-3 h-3" />
            </button>
            <a
              href="/api/docs/openapi.json"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line bg-surface text-xs font-medium text-ink hover:bg-surface-subtle"
            >
              <FileCode2 className="w-3.5 h-3.5 text-accent" />
              OpenAPI Spec
            </a>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* Synchronization History */}
      <div className="rounded-2xl border border-line bg-surface p-6">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-line">
          <div>
            <h2 className="font-display text-sm font-bold text-ink">Synchronization History</h2>
            <p className="text-xs text-muted">Recent manual and scheduled sync attempts (last 50 entries).</p>
          </div>
          {syncHistory.length > 0 && (
            <button
              type="button"
              disabled={clearingHistory}
              onClick={handleClearHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Log
            </button>
          )}
        </div>

        {syncHistory.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted">
            No synchronization attempts recorded yet. Click &ldquo;Refresh Statistics&rdquo; above to run your first live sync.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th className="py-2.5 pr-4 font-semibold">Timestamp</th>
                  <th className="py-2.5 pr-4 font-semibold">Trigger</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  <th className="py-2.5 pr-4 font-semibold">Solved</th>
                  <th className="py-2.5 pr-4 font-semibold">Duration</th>
                  <th className="py-2.5 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {syncHistory.map((log) => (
                  <tr key={log.id}>
                    <td className="py-3 pr-4 font-mono text-muted whitespace-nowrap">
                      {new Date(log.syncedAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="py-3 pr-4 font-medium text-ink whitespace-nowrap">
                      {log.triggerType}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          log.status === 'SUCCESS'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : log.status === 'FAILED'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-mono text-ink tabular-nums whitespace-nowrap">
                      {log.totalSolvedSnapshot ?? '—'}
                    </td>
                    <td className="py-3 pr-4 font-mono text-muted tabular-nums whitespace-nowrap">
                      {log.durationMs !== null ? `${log.durationMs} ms` : '—'}
                    </td>
                    <td className="py-3 text-muted min-w-[240px]">
                      <p className="text-ink">{log.message}</p>
                      {log.errorDetails && (
                        <p className="mt-0.5 text-[11px] text-rose-600 dark:text-rose-400">
                          {log.errorDetails}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
