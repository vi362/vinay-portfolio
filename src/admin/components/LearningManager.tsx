import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { extractApiError } from '../../api/axiosInstance';
import { adminApi } from '../../api/portfolioApi';
import type {
  LearningAnalytics,
  LearningEntry,
  LearningStatus,
} from '../../types/portfolio';
import { formatShortDate } from '../../utils/url';
import { ConfirmDialog, Field, FileUploadField, INPUT_CLS, type ToastState } from './AdminPrimitives';

export function LearningManager({ onToast }: { onToast: (t: ToastState) => void }) {
  const [entries, setEntries] = useState<LearningEntry[]>([]);
  const [analytics, setAnalytics] = useState<LearningAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LearningEntry | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    dayNumber: 1,
    learningDate: new Date().toISOString().slice(0, 10),
    title: '',
    technology: 'Java / Spring Boot',
    topics: '',
    notes: '',
    codeExample: '',
    codeLanguage: 'java',
    whatILearned: '',
    challenges: '',
    resourcesText: '',
    attachmentUrl: '',
    status: 'COMPLETED' as LearningStatus,
    published: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.learning.list();
      setEntries(res.items);
      setAnalytics(res.analytics);
    } catch (err) {
      onToast({ kind: 'error', text: extractApiError(err, 'Failed to load learning entries.') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    const nextDay = entries.reduce((max, e) => Math.max(max, e.dayNumber), 0) + 1;
    setEditingId(null);
    setForm({
      dayNumber: nextDay,
      learningDate: new Date().toISOString().slice(0, 10),
      title: '',
      technology: 'Java / Spring Boot',
      topics: '',
      notes: '',
      codeExample: '',
      codeLanguage: 'java',
      whatILearned: '',
      challenges: '',
      resourcesText: '',
      attachmentUrl: '',
      status: 'COMPLETED',
      published: true,
    });
    setEditorOpen(true);
  };

  const openEdit = (entry: LearningEntry) => {
    setEditingId(entry.id);
    setForm({
      dayNumber: entry.dayNumber,
      learningDate: entry.learningDate,
      title: entry.title,
      technology: entry.technology,
      topics: entry.topics.join(', '),
      notes: entry.notes,
      codeExample: entry.codeExample,
      codeLanguage: entry.codeLanguage,
      whatILearned: entry.whatILearned,
      challenges: entry.challenges,
      resourcesText: entry.resources.map((r) => `${r.label} | ${r.url}`).join('\n'),
      attachmentUrl: entry.attachments[0] || '',
      status: entry.status,
      published: entry.published,
    });
    setEditorOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.technology.trim()) {
      onToast({ kind: 'error', text: 'Title and technology are required.' });
      return;
    }
    setSaving(true);
    try {
      const resources = form.resourcesText
        .split('\n')
        .map((line) => {
          const [label, url] = line.split('|').map((s) => s.trim());
          return label && url ? { label, url } : null;
        })
        .filter((x): x is { label: string; url: string } => Boolean(x));

      const payload: Partial<LearningEntry> = {
        dayNumber: Number(form.dayNumber),
        learningDate: form.learningDate,
        title: form.title.trim(),
        technology: form.technology.trim(),
        topics: form.topics
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        notes: form.notes,
        codeExample: form.codeExample,
        codeLanguage: form.codeLanguage,
        whatILearned: form.whatILearned,
        challenges: form.challenges,
        resources,
        attachments: form.attachmentUrl.trim() ? [form.attachmentUrl.trim()] : [],
        status: form.status,
        published: form.published,
      };

      if (editingId) {
        await adminApi.learning.update(editingId, payload);
        onToast({ kind: 'success', text: 'Learning entry updated.' });
      } else {
        await adminApi.learning.create(payload);
        onToast({ kind: 'success', text: `Day ${payload.dayNumber} logged.` });
      }
      setEditorOpen(false);
      await load();
    } catch (err) {
      onToast({ kind: 'error', text: extractApiError(err, 'Save failed.') });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.learning.remove(deleteTarget.id);
      onToast({ kind: 'success', text: 'Learning entry deleted.' });
      setDeleteTarget(null);
      await load();
    } catch (err) {
      onToast({ kind: 'error', text: extractApiError(err, 'Delete failed.') });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink">Learning Journal Manager</h2>
          <p className="text-xs text-muted mt-0.5">
            Log Day 1, Day 2, ... entries including backdated dates. Analytics update live from stored records.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Log Learning Day
        </button>
      </div>

      {analytics && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Days Logged', value: analytics.totalDaysLogged },
            { label: 'Completed', value: analytics.completedEntries },
            { label: 'Current Streak', value: `${analytics.currentStreak}d` },
            { label: 'Longest Streak', value: `${analytics.longestStreak}d` },
          ].map((s) => (
            <div key={s.label} className="p-3.5 rounded-xl border border-line bg-surface">
              <p className="text-[11px] text-muted">{s.label}</p>
              <p className="font-display text-xl font-bold text-ink tabular-nums mt-0.5">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {editorOpen && (
        <form onSubmit={handleSave} className="p-6 rounded-2xl border border-line bg-surface space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="font-display text-base font-bold text-ink">
              {editingId ? 'Edit Learning Entry' : 'New Learning Entry'}
            </h3>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="p-1.5 text-muted hover:text-ink cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Day Number">
              <input
                type="number"
                min={1}
                required
                value={form.dayNumber}
                onChange={(e) => setForm({ ...form, dayNumber: Number(e.target.value) })}
                className={INPUT_CLS}
              />
            </Field>
            <Field label="Learning Date" hint="Backdated entries supported.">
              <input
                type="date"
                required
                value={form.learningDate}
                onChange={(e) => setForm({ ...form, learningDate: e.target.value })}
                className={INPUT_CLS}
              />
            </Field>
            <Field label="Status">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as LearningStatus })}
                className={INPUT_CLS}
              >
                <option value="COMPLETED">Completed</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="PLANNED">Planned</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Title">
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={INPUT_CLS}
                placeholder="Spring Security JWT Filter Chain"
              />
            </Field>
            <Field label="Technology / Subject">
              <input
                type="text"
                required
                value={form.technology}
                onChange={(e) => setForm({ ...form, technology: e.target.value })}
                className={INPUT_CLS}
                placeholder="Spring Security"
              />
            </Field>
          </div>

          <Field label="Topics Covered (comma-separated)">
            <input
              type="text"
              value={form.topics}
              onChange={(e) => setForm({ ...form, topics: e.target.value })}
              className={INPUT_CLS}
              placeholder="OncePerRequestFilter, SecurityContext, Refresh Tokens"
            />
          </Field>

          <Field label="What I Learned">
            <textarea
              rows={3}
              value={form.whatILearned}
              onChange={(e) => setForm({ ...form, whatILearned: e.target.value })}
              className={INPUT_CLS}
            />
          </Field>

          <Field label="Detailed Notes (Markdown supported)">
            <textarea
              rows={5}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={INPUT_CLS}
            />
          </Field>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-3">
              <Field label="Code Example">
                <textarea
                  rows={5}
                  value={form.codeExample}
                  onChange={(e) => setForm({ ...form, codeExample: e.target.value })}
                  className={`${INPUT_CLS} font-mono text-xs`}
                />
              </Field>
            </div>
            <Field label="Code Language">
              <select
                value={form.codeLanguage}
                onChange={(e) => setForm({ ...form, codeLanguage: e.target.value })}
                className={INPUT_CLS}
              >
                <option value="java">Java</option>
                <option value="sql">SQL</option>
                <option value="typescript">TypeScript</option>
                <option value="python">Python</option>
                <option value="bash">Bash</option>
                <option value="json">JSON</option>
              </select>
            </Field>
          </div>

          <Field label="Challenges Faced">
            <textarea
              rows={2}
              value={form.challenges}
              onChange={(e) => setForm({ ...form, challenges: e.target.value })}
              className={INPUT_CLS}
            />
          </Field>

          <Field
            label="Resources & Links (one per line: Label | https://...)"
          >
            <textarea
              rows={3}
              value={form.resourcesText}
              onChange={(e) => setForm({ ...form, resourcesText: e.target.value })}
              className={`${INPUT_CLS} font-mono text-xs`}
              placeholder="Spring Security Docs | https://docs.spring.io/spring-security/reference/"
            />
          </Field>

          <FileUploadField
            label="Attachment / Screenshot (optional)"
            value={form.attachmentUrl}
            category="general"
            accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
            kind="any"
            onChange={(url) => setForm({ ...form, attachmentUrl: url })}
            onError={(msg) => onToast({ kind: 'error', text: msg })}
          />

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
              className="rounded accent-accent"
            />
            Visible on public Learning Journey
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="px-4 py-2 rounded-lg border border-line text-xs font-semibold text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Entry'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-xs text-muted">Loading journal...</p>
      ) : entries.length === 0 ? (
        <div className="p-8 rounded-xl border border-line bg-surface text-center text-sm text-muted">
          No learning entries logged yet. Start with Day 1!
        </div>
      ) : (
        <div className="space-y-2.5">
          {entries.map((e) => (
            <div
              key={e.id}
              className="p-4 rounded-xl border border-line bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs text-muted flex flex-wrap gap-x-2">
                  <span className="font-mono font-semibold text-accent-light">Day {e.dayNumber}</span>
                  <span>·</span>
                  <span>{formatShortDate(e.learningDate)}</span>
                  <span>·</span>
                  <span>{e.technology}</span>
                  <span>·</span>
                  <span>{e.status}</span>
                  {!e.published && <span className="text-amber-500">· Draft</span>}
                </p>
                <h4 className="mt-1 font-display text-sm font-bold text-ink">{e.title}</h4>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(e)}
                  className="p-2 rounded-lg border border-line text-ink hover:bg-surface-subtle cursor-pointer"
                  aria-label={`Edit Day ${e.dayNumber}`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(e)}
                  className="p-2 rounded-lg border border-line text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  aria-label={`Delete Day ${e.dayNumber}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Learning Entry"
        message={`Delete Day ${deleteTarget?.dayNumber}: "${deleteTarget?.title}"?`}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
