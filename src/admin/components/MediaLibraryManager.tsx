import { Check, Copy, FileText, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { extractApiError } from '../../api/axiosInstance';
import { adminApi } from '../../api/portfolioApi';
import type { FileMetadata } from '../../types/portfolio';
import { formatBytes, formatShortDate, safeExternalHref } from '../../utils/url';
import { ConfirmDialog, type ToastState } from './AdminPrimitives';

export function MediaLibraryManager({ onToast }: { onToast: (t: ToastState) => void }) {
  const [files, setFiles] = useState<FileMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FileMetadata | null>(null);
  const [deleting, setDeleting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    try {
      setFiles(await adminApi.media.list());
    } catch (err) {
      onToast({ kind: 'error', text: extractApiError(err, 'Failed to load media library.') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      await adminApi.uploadFile(file, file.type === 'application/pdf' ? 'resume' : 'general');
      onToast({ kind: 'success', text: 'File uploaded to Media Library.' });
      await load();
    } catch (err) {
      onToast({ kind: 'error', text: extractApiError(err, 'Upload failed.') });
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleCopy = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1600);
    } catch {
      onToast({ kind: 'error', text: 'Clipboard unavailable.' });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.media.remove(deleteTarget.id);
      onToast({ kind: 'success', text: 'File removed.' });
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
          <h2 className="font-display text-xl font-bold text-ink">Media Library</h2>
          <p className="text-xs text-muted mt-0.5">
            Upload, preview, copy URLs, and manage images and PDFs used across blogs, updates, and portfolio sections.
          </p>
        </div>
        <div>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
            className="hidden"
            onChange={(e) => handleUpload(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold disabled:opacity-60 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {uploading ? 'Uploading...' : 'Upload Asset'}
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-xs text-muted">Loading files...</p>
      ) : files.length === 0 ? (
        <div className="p-8 rounded-xl border border-line bg-surface text-center text-sm text-muted">
          No uploaded media assets yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {files.map((file) => {
            const isImg = file.mimeType.startsWith('image/');
            return (
              <div key={file.id} className="rounded-xl border border-line bg-surface overflow-hidden flex flex-col">
                <div className="aspect-[16/10] bg-surface-subtle flex items-center justify-center overflow-hidden">
                  {isImg ? (
                    <img
                      src={safeExternalHref(file.url)}
                      alt={file.originalName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <FileText className="w-10 h-10 text-accent" />
                  )}
                </div>
                <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-semibold text-ink truncate">{file.originalName}</p>
                    <p className="text-[11px] text-muted tabular-nums">
                      {formatBytes(file.sizeBytes)} · {formatShortDate(file.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-line">
                    <button
                      type="button"
                      onClick={() => handleCopy(file.id, file.url)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-line text-xs font-medium text-ink hover:bg-surface-subtle cursor-pointer"
                    >
                      {copiedId === file.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedId === file.id ? 'Copied' : 'Copy URL'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(file)}
                      aria-label={`Delete ${file.originalName}`}
                      className="p-1.5 rounded-lg border border-line text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Media Asset"
        message={`Remove "${deleteTarget?.originalName}" from the Media Library?`}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
