import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react';

export function AdminCard({
  title,
  subtitle,
  action,
  children,
  className = '',
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-xl border border-[#303B4A] bg-[#1D2633] p-5 ${className}`}
    >
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[#303B4A]/70 pb-3">
          <div>
            {title && <h2 className="text-sm font-semibold tracking-wide text-[#F4F6FA]">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-[#A5B0C0]">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function AdminPageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-semibold text-[#F4F6FA]">{title}</h1>
        <p className="mt-1 text-sm text-[#A5B0C0]">{subtitle}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function AdminKpi({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[#303B4A] bg-[#1D2633] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-[#A5B0C0]">{label}</span>
        {icon && <span className="text-[#527FBD]">{icon}</span>}
      </div>
      <div className="mt-2 text-2xl font-semibold tabular-nums text-[#F4F6FA]">{value}</div>
      {hint && <p className="mt-1 text-xs text-[#A5B0C0]">{hint}</p>}
    </div>
  );
}

export function AdminBadge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
}) {
  const styles: Record<string, string> = {
    neutral: 'border-[#303B4A] bg-[#171D27] text-[#A5B0C0]',
    accent: 'border-[#527FBD]/50 bg-[#527FBD]/15 text-[#9BBCEB]',
    success: 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300',
    warning: 'border-amber-500/40 bg-amber-500/12 text-amber-300',
    danger: 'border-rose-500/40 bg-rose-500/12 text-rose-300',
  };
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${styles[tone]}`}>
      {label}
    </span>
  );
}

export function statusTone(status: string): 'neutral' | 'accent' | 'success' | 'warning' | 'danger' {
  const s = status.toUpperCase();
  if (['UP', 'ACTIVE', 'CONNECTED', 'COMPLETED', 'SUCCESS', 'APPROVED'].includes(s)) return 'success';
  if (['CONFIGURED', 'RUNNING', 'AVAILABLE', 'IDLE', 'INFO'].includes(s)) return 'accent';
  if (['PAUSED', 'MAINTENANCE', 'SUSPENDED', 'WARNING', 'TESTING', 'REVIEW', 'DRAFT'].includes(s)) return 'warning';
  if (['ERROR', 'FAILED', 'BLOCKED', 'STOPPED', 'DENIED', 'DOWN', 'CRITICAL'].includes(s)) return 'danger';
  return 'neutral';
}

export function AdminToggle({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
        checked ? 'border-[#527FBD] bg-[#527FBD]' : 'border-[#303B4A] bg-[#10141C]'
      } ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-[#F4F6FA] transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

export function AdminBanner({
  tone = 'info',
  message,
  onDismiss,
}: {
  tone?: 'info' | 'success' | 'error';
  message: string;
  onDismiss?: () => void;
}) {
  if (!message) return null;
  const cls =
    tone === 'success'
      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
      : tone === 'error'
      ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
      : 'border-[#527FBD]/40 bg-[#527FBD]/10 text-[#C8DCF7]';
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'error' ? AlertCircle : Info;
  return (
    <div className={`mb-4 flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs ${cls}`}>
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="text-[11px] opacity-80 hover:opacity-100">
          Dismiss
        </button>
      )}
    </div>
  );
}

export function AdminLoading({ label = 'Loading control center data...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 rounded-xl border border-[#303B4A] bg-[#1D2633] p-12 text-sm text-[#A5B0C0]">
      <Loader2 className="h-4 w-4 animate-spin text-[#527FBD]" />
      <span>{label}</span>
    </div>
  );
}

export function AdminEmpty({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="rounded-lg border border-dashed border-[#303B4A] bg-[#10141C]/50 px-6 py-8 text-center">
      <p className="text-sm font-medium text-[#F4F6FA]">{title}</p>
      <p className="mt-1 text-xs text-[#A5B0C0]">{subtitle}</p>
    </div>
  );
}

export const adminInputCls =
  'w-full rounded-lg border border-[#303B4A] bg-[#10141C] px-3 py-2 text-xs text-[#F4F6FA] placeholder-[#A5B0C0]/60 focus:border-[#527FBD] focus:outline-none';

export const adminBtnPrimaryCls =
  'inline-flex items-center gap-1.5 rounded-lg bg-[#527FBD] px-3.5 py-2 text-xs font-medium text-[#F4F6FA] transition hover:bg-[#6190cf] disabled:cursor-not-allowed disabled:opacity-50';

export const adminBtnSecondaryCls =
  'inline-flex items-center gap-1.5 rounded-lg border border-[#303B4A] bg-[#171D27] px-3 py-2 text-xs font-medium text-[#F4F6FA] transition hover:border-[#527FBD]/70 disabled:cursor-not-allowed disabled:opacity-50';

export const adminBtnDangerCls =
  'inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-50';
