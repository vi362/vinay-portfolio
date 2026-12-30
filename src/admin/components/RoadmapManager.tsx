import { CheckCircle2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { extractApiError } from '../../api/axiosInstance';
import { adminApi } from '../../api/portfolioApi';
import type { RoadmapItem, RoadmapMilestone, RoadmapStatus } from '../../types/portfolio';
import { ConfirmDialog, Field, INPUT_CLS, type ToastState } from './AdminPrimitives';

export function RoadmapManager({ onToast }: { onToast: (t: ToastState) => void }) {
  const [items, setItems] = useState<RoadmapItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RoadmapItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    technology: '',
    category: 'Backend Development',
    status: 'CURRENTLY_LEARNING' as RoadmapStatus,
    progress: 30,
    goal: '',
    targetDate: '',
    milestonesText: '',
    published: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      setItems(await adminApi.roadmap.list());
    } catch (err) {
      onToast({ kind: 'error', text: extractApiError(err, 'Failed to load roadmap.') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      technology: '',
      category: 'Backend Development',
      status: 'CURRENTLY_LEARNING',
      progress: 25,
      goal: '',
      targetDate: '',
      milestonesText: '',
      published: true,
    });
    setEditorOpen(true);
  };

  const openEdit = (item: RoadmapItem) => {
    setEditingId(item.id);
    setForm({
      technology: item.technology,
      category: item.category,
      status: item.status,
      progress: item.progress,
      goal: item.goal,
      targetDate: item.targetDate,
      milestonesText: item.milestones.map((m) => `${m.completed ? '[x] ' : ''}${m.title}`).join('\n'),
      published: item.published,
    });
    setEditorOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.technology.trim()) {
      onToast({ kind: 'error', text: 'Technology name is required.' });
      return;
    }
    setSaving(true);
    try {
      const milestones: RoadmapMilestone[] = form.milestonesText
        .split('\n')
        .map((raw, i) => {
          const line = raw.trim();
          if (!line) return null;
          const completed = /^\[x\]\s*/i.test(line);
          return {
            id: `ms-${Date.now()}-${i}`,
            title: line.replace(/^\[x\]\s*/i, ''),
            completed,
          };
        })
        .filter((m): m is RoadmapMilestone => Boolean(m));

      const payload: Partial<RoadmapItem> = {
        technology: form.technology.trim(),
        category: form.category.trim(),
        status: form.status,
        progress: form.status === 'COMPLETED' ? 100 : Number(form.progress),
        goal: form.goal.trim(),
        targetDate: form.targetDate,
        milestones,
        published: form.published,
      };
      if (editingId) {
        await adminApi.roadmap.update(editingId, payload);
        onToast({ kind: 'success', text: 'Roadmap item updated.' });
      } else {
        await adminApi.roadmap.create(payload);
        onToast({ kind: 'success', text: 'Roadmap item added.' });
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
      await adminApi.roadmap.remove(deleteTarget.id);
      onToast({ kind: 'success', text: 'Roadmap item deleted.' });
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
          <h2 className="font-display text-xl font-bold text-ink">Roadmap Manager</h2>
          <p className="text-xs text-muted mt-0.5">
            Track technologies, goals, milestones, progress percentage, and completion status.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Roadmap Item
        </button>
      </div>

      {editorOpen && (
        <form onSubmit={handleSave} className="p-6 rounded-2xl border border-line bg-surface space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="font-display text-base font-bold text-ink">
              {editingId ? 'Edit Roadmap Track' : 'New Roadmap Track'}
            </h3>
            <button type="button" onClick={() => setEditorOpen(false)} className="text-muted hover:text-ink cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Technology">
              <input
                type="text"
                required
                value={form.technology}
                onChange={(e) => setForm({ ...form, technology: e.target.value })}
                className={INPUT_CLS}
                placeholder="Apache Kafka"
              />
            </Field>
            <Field label="Category">
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={INPUT_CLS}
                placeholder="Messaging"
              />
            </Field>
            <Field label="Learning Status">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as RoadmapStatus })}
                className={INPUT_CLS}
              >
                <option value="PLANNED">Planned</option>
                <option value="CURRENTLY_LEARNING">Currently Learning</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </Field>
            <Field label="Target Date">
              <input
                type="date"
                value={form.targetDate}
                onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                className={INPUT_CLS}
              />
            </Field>
          </div>

          <Field label={`Progress: ${form.status === 'COMPLETED' ? 100 : form.progress}%`}>
            <input
              type="range"
              min={0}
              max={100}
              value={form.status === 'COMPLETED' ? 100 : form.progress}
              disabled={form.status === 'COMPLETED'}
              onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })}
              className="w-full accent-accent"
            />
          </Field>

          <Field label="Learning Goal">
            <textarea
              rows={2}
              value={form.goal}
              onChange={(e) => setForm({ ...form, goal: e.target.value })}
              className={INPUT_CLS}
            />
          </Field>

          <Field
            label="Milestones (one per line; prefix with [x] when completed)"
          >
            <textarea
              rows={4}
              value={form.milestonesText}
              onChange={(e) => setForm({ ...form, milestonesText: e.target.value })}
              className={`${INPUT_CLS} font-mono text-xs`}
              placeholder={'[x] Set up Kafka broker via Docker\nBuild Spring Kafka producer/consumer'}
            />
          </Field>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
              className="rounded accent-accent"
            />
            Show on public Skills Roadmap
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button type="button" onClick={() => setEditorOpen(false)} className="px-4 py-2 rounded-lg border border-line text-xs font-semibold cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold disabled:opacity-60 cursor-pointer">
              {saving ? 'Saving...' : 'Save Item'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-xs text-muted">Loading roadmap...</p>
      ) : items.length === 0 ? (
        <div className="p-8 rounded-xl border border-line bg-surface text-center text-sm text-muted">
          No roadmap items added yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div key={item.id} className="p-4 rounded-xl border border-line bg-surface flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted flex flex-wrap gap-x-2">
                  <span>{item.category}</span>
                  <span>·</span>
                  <span className={item.status === 'COMPLETED' ? 'text-emerald-500 font-semibold' : ''}>
                    {item.status.replace(/_/g, ' ')}
                  </span>
                  <span>·</span>
                  <span className="font-mono tabular-nums">{item.progress}%</span>
                </p>
                <h4 className="mt-1 font-display text-sm font-bold text-ink">{item.technology}</h4>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {item.status !== 'COMPLETED' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.roadmap.update(item.id, { status: 'COMPLETED', progress: 100 });
                      onToast({ kind: 'success', text: `${item.technology} marked completed.` });
                      await load();
                    }}
                    className="p-2 rounded-lg border border-line text-emerald-500 hover:bg-emerald-500/10 cursor-pointer"
                    aria-label="Mark completed"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="p-2 rounded-lg border border-line text-ink hover:bg-surface-subtle cursor-pointer"
                  aria-label={`Edit ${item.technology}`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  className="p-2 rounded-lg border border-line text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  aria-label={`Delete ${item.technology}`}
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
        title="Delete Roadmap Item"
        message={`Delete "${deleteTarget?.technology}" from your roadmap?`}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
