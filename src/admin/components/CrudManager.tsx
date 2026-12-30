import { Edit2, Eye, EyeOff, Plus, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { extractApiError } from '../../api/axiosInstance';
import type { FileMetadata } from '../../types/portfolio';
import { ConfirmDialog, Field, FileUploadField, INPUT_CLS } from './AdminPrimitives';

export interface FieldSchema {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox' | 'number' | 'csv' | 'lines' | 'file';
  required?: boolean;
  placeholder?: string;
  options?: string[];
  accept?: string;
  fileCategory?: FileMetadata['category'];
  fileKind?: 'image' | 'pdf' | 'any';
  hint?: string;
}

export interface CrudItemBase {
  id: string;
  displayOrder: number;
  published: boolean;
}

export function CrudManager<T extends CrudItemBase>({
  title,
  subtitle,
  items,
  fields,
  defaultValues,
  getPrimaryLabel,
  getSecondaryLabel,
  onCreate,
  onUpdate,
  onTogglePublish,
  onDelete,
  onNotify,
}: {
  title: string;
  subtitle: string;
  items: T[];
  fields: FieldSchema[];
  defaultValues: Record<string, unknown>;
  getPrimaryLabel: (item: T) => string;
  getSecondaryLabel: (item: T) => string;
  onCreate: (payload: Partial<T>) => Promise<T>;
  onUpdate: (id: string, payload: Partial<T>) => Promise<T>;
  onTogglePublish: (id: string, published: boolean) => Promise<T>;
  onDelete: (id: string) => Promise<void>;
  onNotify: (kind: 'success' | 'error', text: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [deletingItem, setDeletingItem] = useState<T | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter === 'PUBLISHED' && !item.published) return false;
      if (statusFilter === 'DRAFT' && item.published) return false;
      if (!q) return true;
      return (
        getPrimaryLabel(item).toLowerCase().includes(q) ||
        getSecondaryLabel(item).toLowerCase().includes(q)
      );
    });
  }, [items, search, statusFilter, getPrimaryLabel, getSecondaryLabel]);

  const openCreate = () => {
    setEditing(null);
    setDraft({
      ...defaultValues,
      displayOrder: items.length + 1,
      published: true,
    });
    setModalOpen(true);
  };

  const openEdit = (item: T) => {
    setEditing(item);
    const next: Record<string, unknown> = { ...(item as unknown as Record<string, unknown>) };
    fields.forEach((f) => {
      if (f.type === 'csv' && Array.isArray(next[f.key])) {
        next[f.key] = (next[f.key] as string[]).join(', ');
      }
      if (f.type === 'lines' && Array.isArray(next[f.key])) {
        next[f.key] = (next[f.key] as string[]).join('\n');
      }
    });
    setDraft(next);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { ...draft };
      fields.forEach((f) => {
        if (f.type === 'csv') {
          payload[f.key] = String(payload[f.key] || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        }
        if (f.type === 'lines') {
          payload[f.key] = String(payload[f.key] || '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean);
        }
        if (f.type === 'number') {
          payload[f.key] = Number(payload[f.key]) || 0;
        }
      });
      if (editing) {
        await onUpdate(editing.id, payload as Partial<T>);
        onNotify('success', `${title} record updated.`);
      } else {
        await onCreate(payload as Partial<T>);
        onNotify('success', `New ${title.toLowerCase()} record created.`);
      }
      setModalOpen(false);
    } catch (err) {
      onNotify('error', extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deletingItem) return;
    setDeleting(true);
    try {
      await onDelete(deletingItem.id);
      onNotify('success', 'Record deleted.');
      setDeletingItem(null);
    } catch (err) {
      onNotify('error', extractApiError(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
          <p className="mt-1 text-xs text-muted">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Add New
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${title.toLowerCase()}...`}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-line bg-surface text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
          />
        </div>
        <div className="inline-flex p-1 rounded-lg border border-line bg-surface-subtle self-start">
          {(['ALL', 'PUBLISHED', 'DRAFT'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === st ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              {st === 'ALL' ? 'All' : st === 'PUBLISHED' ? 'Published' : 'Draft'}
            </button>
          ))}
        </div>
      </div>

      {/* High-density Table */}
      <div className="rounded-xl border border-line bg-surface overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-ink">No matching records</p>
            <p className="mt-1 text-xs text-muted">
              Use the &ldquo;Add New&rdquo; button above to create a record or clear your search filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-surface-subtle text-[11px] font-semibold text-muted">
                  <th className="py-2.5 px-4 w-14">Order</th>
                  <th className="py-2.5 px-4">Title</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-subtle/60 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs text-muted tabular-nums">
                      {item.displayOrder}
                    </td>
                    <td className="py-3 px-4 min-w-[200px]">
                      <p className="font-medium text-ink">{getPrimaryLabel(item)}</p>
                      <p className="text-xs text-muted mt-0.5 line-clamp-1">{getSecondaryLabel(item)}</p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs">
                      <span className={item.published ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-amber-600 dark:text-amber-400 font-medium'}>
                        {item.published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await onTogglePublish(item.id, !item.published);
                              onNotify('success', item.published ? 'Moved to draft.' : 'Published live.');
                            } catch (err) {
                              onNotify('error', extractApiError(err));
                            }
                          }}
                          title={item.published ? 'Move to Draft' : 'Publish'}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-line text-muted hover:text-ink hover:bg-surface-subtle cursor-pointer"
                        >
                          {item.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          title="Edit"
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-line text-muted hover:text-ink hover:bg-surface-subtle cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingItem(item)}
                          title="Delete"
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-line text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div onClick={() => setModalOpen(false)} className="fixed inset-0 bg-black/60 backdrop-blur-[2px]" />
          <div className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-line bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-line">
              <h3 className="font-display text-lg font-bold text-ink">
                {editing ? `Edit ${title}` : `New ${title}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close form"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-line text-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              {fields.map((f) => {
                if (f.type === 'checkbox') {
                  return (
                    <label key={f.key} className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(draft[f.key])}
                        onChange={(e) => setDraft({ ...draft, [f.key]: e.target.checked })}
                        className="w-4 h-4 accent-[var(--vk-accent)]"
                      />
                      <span>{f.label}</span>
                    </label>
                  );
                }
                if (f.type === 'file') {
                  return (
                    <FileUploadField
                      key={f.key}
                      label={f.label}
                      value={String(draft[f.key] || '')}
                      category={f.fileCategory || 'general'}
                      accept={f.accept || 'image/*'}
                      kind={f.fileKind || 'image'}
                      onChange={(url) => setDraft({ ...draft, [f.key]: url })}
                      onError={(msg) => onNotify('error', msg)}
                    />
                  );
                }
                if (f.type === 'textarea' || f.type === 'lines') {
                  return (
                    <Field key={f.key} label={f.label} hint={f.hint}>
                      <textarea
                        rows={f.type === 'lines' ? 4 : 3}
                        required={f.required}
                        value={String(draft[f.key] ?? '')}
                        onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                        placeholder={f.placeholder}
                        className={INPUT_CLS}
                      />
                    </Field>
                  );
                }
                if (f.type === 'select') {
                  return (
                    <Field key={f.key} label={f.label} hint={f.hint}>
                      <select
                        required={f.required}
                        value={String(draft[f.key] ?? f.options?.[0] ?? '')}
                        onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                        className={INPUT_CLS}
                      >
                        {(f.options || []).map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </Field>
                  );
                }
                return (
                  <Field key={f.key} label={f.label} hint={f.hint}>
                    <input
                      type={f.type === 'number' ? 'number' : 'text'}
                      required={f.required}
                      value={String(draft[f.key] ?? '')}
                      onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                      placeholder={f.placeholder}
                      className={INPUT_CLS}
                    />
                  </Field>
                );
              })}

              <div className="pt-3 border-t border-line flex items-center justify-between gap-4">
                <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.published)}
                    onChange={(e) => setDraft({ ...draft, published: e.target.checked })}
                    className="w-4 h-4 accent-[var(--vk-accent)]"
                  />
                  Published on public portfolio
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-line text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
                  >
                    {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingItem)}
        title={`Delete ${title} Record`}
        message={
          deletingItem
            ? `Permanently delete "${getPrimaryLabel(deletingItem)}"? This immediately removes it from your portfolio.`
            : ''
        }
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeletingItem(null)}
      />
    </div>
  );
}
