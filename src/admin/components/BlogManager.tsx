import { Eye, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { extractApiError } from '../../api/axiosInstance';
import { adminApi } from '../../api/portfolioApi';
import { MarkdownRenderer } from '../../components/common/MarkdownRenderer';
import type { BlogPost, BlogStatus } from '../../types/portfolio';
import { formatShortDate } from '../../utils/url';
import { ConfirmDialog, Field, FileUploadField, INPUT_CLS, type ToastState } from './AdminPrimitives';

const EMPTY_FORM = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  coverImageUrl: '',
  category: 'Backend Engineering',
  tags: '',
  seoTitle: '',
  seoDescription: '',
  status: 'DRAFT' as BlogStatus,
  featured: false,
};

export function BlogManager({ onToast }: { onToast: (t: ToastState) => void }) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await adminApi.blogs.list();
      setPosts(data);
    } catch (err) {
      onToast({ kind: 'error', text: extractApiError(err, 'Failed to load blog posts.') });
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
    setForm(EMPTY_FORM);
    setPreviewMode(false);
    setEditorOpen(true);
  };

  const openEdit = (post: BlogPost) => {
    setEditingId(post.id);
    setForm({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content: post.content,
      coverImageUrl: post.coverImageUrl,
      category: post.category,
      tags: post.tags.join(', '),
      seoTitle: post.seoTitle,
      seoDescription: post.seoDescription,
      status: post.status,
      featured: post.featured,
    });
    setPreviewMode(false);
    setEditorOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      onToast({ kind: 'error', text: 'Title and Markdown content are required.' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        tags: form.tags
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      if (editingId) {
        await adminApi.blogs.update(editingId, payload);
        onToast({ kind: 'success', text: 'Blog post updated.' });
      } else {
        await adminApi.blogs.create(payload);
        onToast({ kind: 'success', text: 'Blog post created.' });
      }
      setEditorOpen(false);
      await load();
    } catch (err) {
      onToast({ kind: 'error', text: extractApiError(err, 'Could not save blog post.') });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (post: BlogPost, status: BlogStatus) => {
    try {
      await adminApi.blogs.setStatus(post.id, status);
      onToast({ kind: 'success', text: `Post marked as ${status}.` });
      await load();
    } catch (err) {
      onToast({ kind: 'error', text: extractApiError(err, 'Status update failed.') });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.blogs.remove(deleteTarget.id);
      onToast({ kind: 'success', text: 'Blog post deleted.' });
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
          <h2 className="font-display text-xl font-bold text-ink">Blog Manager</h2>
          <p className="text-xs text-muted mt-0.5">
            Write Markdown articles with syntax-highlighted code blocks, SEO metadata, cover uploads, and draft/publish controls.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          New Article
        </button>
      </div>

      {editorOpen && (
        <form onSubmit={handleSave} className="p-6 rounded-2xl border border-line bg-surface space-y-5">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="font-display text-base font-bold text-ink">
              {editingId ? 'Edit Blog Post' : 'Create Blog Post'}
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewMode((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line text-xs font-medium text-ink hover:bg-surface-subtle cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                {previewMode ? 'Edit Markdown' : 'Preview'}
              </button>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close editor"
                className="p-1.5 text-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Title">
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={INPUT_CLS}
                placeholder="Designing Idempotent REST APIs in Spring Boot"
              />
            </Field>
            <Field label="URL Slug" hint="Auto-generated if left blank.">
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                className={INPUT_CLS}
                placeholder="idempotent-rest-apis-spring-boot"
              />
            </Field>
            <Field label="Category">
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={INPUT_CLS}
                placeholder="Backend Engineering"
              />
            </Field>
            <Field label="Tags (comma-separated)">
              <input
                type="text"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                className={INPUT_CLS}
                placeholder="Java, Spring Boot, REST, Redis"
              />
            </Field>
          </div>

          <Field label="Short Excerpt">
            <textarea
              rows={2}
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              className={INPUT_CLS}
              placeholder="A brief summary displayed on the portfolio card."
            />
          </Field>

          {previewMode ? (
            <div className="p-5 rounded-xl border border-line bg-canvas max-h-[420px] overflow-y-auto">
              <MarkdownRenderer content={form.content || '*No content yet.*'} />
            </div>
          ) : (
            <Field
              label="Article Content (Markdown)"
              hint="Supports headings (#, ##), **bold**, lists, links, images, and fenced code blocks (```java ... ```)."
            >
              <textarea
                rows={12}
                required
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                className={`${INPUT_CLS} font-mono text-xs`}
                placeholder={'## Introduction\n\n```java\n@RestController\npublic class DemoController {}\n```'}
              />
            </Field>
          )}

          <FileUploadField
            label="Cover Image"
            value={form.coverImageUrl}
            category="general"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(url) => setForm({ ...form, coverImageUrl: url })}
            onError={(msg) => onToast({ kind: 'error', text: msg })}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="SEO Title">
              <input
                type="text"
                value={form.seoTitle}
                onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                className={INPUT_CLS}
              />
            </Field>
            <Field label="SEO Description">
              <input
                type="text"
                value={form.seoDescription}
                onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                className={INPUT_CLS}
              />
            </Field>
            <Field label="Publication Status">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as BlogStatus })}
                className={INPUT_CLS}
              >
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </Field>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="rounded border-line accent-accent"
                />
                Feature this article at the top
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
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
              className="px-5 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Post'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-xs text-muted">Loading articles...</p>
      ) : posts.length === 0 ? (
        <div className="p-8 rounded-xl border border-line bg-surface text-center text-sm text-muted">
          No blog posts yet. Click &ldquo;New Article&rdquo; to publish your first write-up.
        </div>
      ) : (
        <div className="space-y-2.5">
          {posts.map((post) => (
            <div
              key={post.id}
              className="p-4 rounded-xl border border-line bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs text-muted flex flex-wrap items-center gap-x-2">
                  <span className="font-semibold text-ink">{post.status}</span>
                  <span aria-hidden="true">·</span>
                  <span>{post.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{post.readingTimeMinutes} min</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatShortDate(post.publishedAt || post.updatedAt)}</span>
                  {post.featured && <span className="text-accent-light font-semibold">· Featured</span>}
                </p>
                <h4 className="mt-1 font-display text-sm font-bold text-ink truncate">{post.title}</h4>
                <p className="text-[11px] font-mono text-subtle truncate">/blog/{post.slug}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {post.status !== 'PUBLISHED' ? (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(post, 'PUBLISHED')}
                    className="px-2.5 py-1.5 rounded-lg border border-line text-xs font-medium text-emerald-500 hover:bg-emerald-500/10 cursor-pointer"
                  >
                    Publish
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(post, 'DRAFT')}
                    className="px-2.5 py-1.5 rounded-lg border border-line text-xs font-medium text-muted hover:text-ink cursor-pointer"
                  >
                    Unpublish
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEdit(post)}
                  className="p-2 rounded-lg border border-line text-ink hover:bg-surface-subtle cursor-pointer"
                  aria-label={`Edit ${post.title}`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(post)}
                  className="p-2 rounded-lg border border-line text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  aria-label={`Delete ${post.title}`}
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
        title="Delete Blog Post"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
