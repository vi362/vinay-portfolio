import { CheckCircle2, FileText, Trash2, Upload, X, XCircle } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { extractApiError } from '../../api/axiosInstance';
import { adminApi } from '../../api/portfolioApi';
import type { FileMetadata } from '../../types/portfolio';
import { formatBytes, safeExternalHref } from '../../utils/url';

export interface ToastState {
  kind: 'success' | 'error';
  text: string;
}

export function ToastBanner({ toast, onDismiss }: { toast: ToastState | null; onDismiss: () => void }) {
  if (!toast) return null;
  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-[60] max-w-sm rounded-xl border px-4 py-3 shadow-lg flex items-start gap-2.5 text-xs ${
        toast.kind === 'success'
          ? 'bg-surface border-emerald-500/40 text-ink'
          : 'bg-surface border-rose-500/40 text-ink'
      }`}
    >
      {toast.kind === 'success' ? (
        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
      ) : (
        <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" aria-hidden="true" />
      )}
      <p className="leading-relaxed flex-1">{toast.text}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="text-muted hover:text-ink cursor-pointer shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div onClick={onCancel} className="fixed inset-0 bg-black/60 backdrop-blur-[2px]" />
      <div className="relative w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-2xl">
        <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
        <p className="mt-2 text-sm text-muted leading-relaxed">{message}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-line text-xs font-semibold text-ink hover:bg-surface-subtle transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-ink mb-1.5">{label}</span>
      {children}
      {hint && <span className="block mt-1 text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

export const INPUT_CLS =
  'w-full px-3.5 py-2 rounded-lg border border-line bg-canvas text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none';

export function FileUploadField({
  label,
  value,
  category,
  accept,
  kind = 'image',
  onChange,
  onUploaded,
  onError,
}: {
  label: string;
  value: string;
  category: FileMetadata['category'];
  accept: string;
  kind?: 'image' | 'pdf' | 'any';
  onChange: (url: string) => void;
  onUploaded?: (meta: FileMetadata) => void;
  onError?: (msg: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const handleFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      onError?.('File must be smaller than 15 MB.');
      return;
    }
    setProgress(10);
    try {
      const meta = await adminApi.uploadFile(file, category, (p) => setProgress(p));
      onChange(meta.url);
      onUploaded?.(meta);
    } catch (err) {
      onError?.(extractApiError(err, 'Upload failed.'));
    } finally {
      setTimeout(() => setProgress(null), 400);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2.5">
      <span className="block text-xs font-semibold text-ink">{label}</span>
      {value && kind === 'image' && (
        <div className="relative w-full max-w-[260px] aspect-[4/3] rounded-xl overflow-hidden border border-line bg-surface-subtle">
          <img
            src={safeExternalHref(value)}
            alt={label}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      )}
      {value && kind !== 'image' && (
        <div className="flex items-center gap-2 text-xs text-ink p-2.5 rounded-lg border border-line bg-surface-subtle">
          <FileText className="w-4 h-4 text-accent shrink-0" />
          <a href={safeExternalHref(value)} target="_blank" rel="noreferrer" className="truncate hover:underline">
            {value}
          </a>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="file"
          ref={inputRef}
          accept={accept}
          onChange={(e) => handleFile(e.target.files?.[0])}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={progress !== null}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:bg-surface-subtle disabled:opacity-60 transition-colors cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          {progress !== null ? `Uploading ${progress}%` : value ? 'Replace File' : 'Upload File'}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Remove
          </button>
        )}
      </div>

      {progress !== null && (
        <div className="h-1.5 w-full max-w-xs rounded-full bg-surface-subtle overflow-hidden">
          <div className="h-full bg-accent transition-all duration-150" style={{ width: `${progress}%` }} />
        </div>
      )}

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Or paste a secure URL (e.g. Google Drive or Cloudinary)"
        className={INPUT_CLS}
      />
      <p className="text-[11px] text-muted">Max size {formatBytes(15 * 1024 * 1024)}. Accepted: {accept}</p>
    </div>
  );
}
