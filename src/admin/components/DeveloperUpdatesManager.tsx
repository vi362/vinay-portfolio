import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { extractApiError } from '../../api/axiosInstance';
import { adminApi } from '../../api/portfolioApi';
import type { DeveloperUpdate, DeveloperUpdateCategory } from '../../types/portfolio';
import { formatShortDate } from '../../utils/url';
import { ConfirmDialog, Field, FileUploadField, INPUT_CLS, type ToastState } from './AdminPrimitives';

const UPDATE_CATEGORIES: Array<{ value: DeveloperUpdateCategory; label: string }> = [
  { value: 'PROJECT_UPDATE', label: 'Project Update' },
  { value: 'ACHIEVEMENT', label: 'Achievement' },
  { value: 'CERTIFICATION', label: 'Certification' },
  { value: 'CODING_MILESTONE', label: 'Coding Milestone' },
  { value: 'TECHNICAL_DISCOVERY', label: 'Technical Discovery' },
  { value: 'GENERAL', label: 'General Update' },
];

export function DeveloperUpdatesManager({ onToast }: { onToast: (t: ToastState) => void }) {
  const [items, setItems] = useState<DeveloperUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeveloperUpdate | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'PROJECT_UPDATE' as DeveloperUpdateCategory,
    summary: '',
    updateDate: new Date().toISOString().slice(0, 10),
    imageUrl: '',
    externalUrl: '',
    published: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      setItems(await adminApi.updates.list());
    } catch (err) {
      onToast({ kind: 'error', text: extractApiError(err, 'Failed to load updates.') });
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
      title: '',
      category: 'PROJECT_UPDATE',
      summary: '',
      updateDate: new Date().toISOString().slice(0, 10),
      imageUrl: '',
      externalUrl: '',
      published: true,
    });
    setEditorOpen(true);
  };

  const openEdit = (item: DeveloperUpdate) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      category: item.category,
      summary: item.summary,
      updateDate: item.updateDate,
      imageUrl: item.imageUrl,
      externalUrl: item.externalUrl,
      published: item.published,
    });
    setEditorOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.summary.trim()) {
      onToast({ kind: 'error', text: 'Title and summary are required.' });
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await adminApi.updates.update(editingId, form);
        onToast({ kind: 'success', text: 'Developer update saved.' });
      } else {
        await adminApi.updates.create(form);
        onToast({ kind: 'success', text: 'Developer update posted.' });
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
      await adminApi.updates.remove(deleteTarget.id);
      onToast({ kind: 'success', text: 'Update deleted.' });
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
          <h2 className="font-display text-xl font-bold text-ink">Developer Updates Manager</h2>
          <p className="text-xs text-muted mt-0.5">
            Share lightweight project notes, achievements, certifications, milestones, and discoveries.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          New Update
        </button>
      </div>

      {editorOpen && (
        <form onSubmit={handleSave} className="p-6 rounded-2xl border border-line bg-surface space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="font-display text-base font-bold text-ink">
              {editingId ? 'Edit Update' : 'Post Developer Update'}
            </h3>
            <button type="button" onClick={() => setEditorOpen(false)} className="text-muted hover:text-ink cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <Field label="Title">
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className={INPUT_CLS}
                />
              </Field>
            </div>
            <Field label="Date">
              <input
                type="date"
                required
                value={form.updateDate}
                onChange={(e) => setForm({ ...form, updateDate: e.target.value })}
                className={INPUT_CLS}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Category">
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as DeveloperUpdateCategory })}
                className={INPUT_CLS}
              >
                {UPDATE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="External Link (optional)">
              <input
                type="text"
                value={form.externalUrl}
                onChange={(e) => setForm({ ...form, externalUrl: e.target.value })}
                className={INPUT_CLS}
                placeholder="https://github.com/..."
              />
            </Field>
          </div>

          <Field label="Summary">
            <textarea
              rows={3}
              required
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className={INPUT_CLS}
            />
          </Field>

          <FileUploadField
            label="Image (optional)"
            value={form.imageUrl}
            category="general"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(url) => setForm({ ...form, imageUrl: url })}
            onError={(msg) => onToast({ kind: 'error', text: msg })}
          />

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
              className="rounded accent-accent"
            />
            Publish immediately
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button type="button" onClick={() => setEditorOpen(false)} className="px-4 py-2 rounded-lg border border-line text-xs font-semibold cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold disabled:opacity-60 cursor-pointer">
              {saving ? 'Saving...' : 'Save Update'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-xs text-muted">Loading updates...</p>
      ) : items.length === 0 ? (
        <div className="p-8 rounded-xl border border-line bg-surface text-center text-sm text-muted">
          No developer updates posted yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((u) => (
            <div key={u.id} className="p-4 rounded-xl border border-line bg-surface flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-muted flex flex-wrap gap-x-2">
                  <span>{u.category.replace(/_/g, ' ')}</span>
                  <span>·</span>
                  <span>{formatShortDate(u.updateDate)}</span>
                  {!u.published && <span className="text-amber-500">· Draft</span>}
                </p>
                <h4 className="mt-1 font-display text-sm font-bold text-ink">{u.title}</h4>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(u)}
                  className="p-2 rounded-lg border border-line text-ink hover:bg-surface-subtle cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(u)}
                  className="p-2 rounded-lg border border-line text-rose-500 hover:bg-rose-500/10 cursor-pointer"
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
        title="Delete Developer Update"
        message={`Delete "${deleteTarget?.title}"?`}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
