import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import type { ReactNode } from 'react';

// CareerPilot AI SaaS design tokens (isolated from portfolio theme)
export const CP_INPUT =
  'w-full rounded-lg border border-[#2C3545] bg-[#10141C] px-3.5 py-2 text-sm text-[#F5F6F8] placeholder-[#6B7689] focus:border-[#527FBD] focus:outline-none transition-colors';

export const CP_BTN_PRIMARY =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-[#527FBD] px-4 py-2 text-sm font-medium text-[#F5F6F8] hover:bg-[#466FA8] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer';

export const CP_BTN_SECONDARY =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-[#2C3545] bg-[#1A202B] px-4 py-2 text-sm font-medium text-[#F5F6F8] hover:border-[#3E4B62] hover:bg-[#222938] disabled:opacity-50 transition-colors cursor-pointer';

export const CP_BTN_DANGER =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-sm font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-50 transition-colors cursor-pointer';

export const CP_CARD = 'rounded-xl border border-[#262E3D] bg-[#1A202B]';

export interface CPToast {
  kind: 'success' | 'error' | 'info';
  text: string;
}

export function CPField({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-medium text-[#9AA5B5]">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-[#6B7689]">{hint}</span>}
    </label>
  );
}

export function CPPageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#262E3D]">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F5F6F8]">{title}</h1>
        <p className="mt-1 text-sm text-[#9AA5B5]">{subtitle}</p>
      </div>
      {action && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{action}</div>}
    </div>
  );
}

export function CPEmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className={`${CP_CARD} p-10 text-center flex flex-col items-center`}>
      <div className="h-11 w-11 rounded-lg border border-[#2C3545] bg-[#10141C] flex items-center justify-center text-[#9AA5B5]">
        {icon}
      </div>
      <h3 className="mt-4 text-base font-medium text-[#F5F6F8]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#9AA5B5]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function CPMatchScore({ score }: { score: number }) {
  const tone =
    score >= 75
      ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
      : score >= 50
      ? 'text-amber-300 border-amber-500/30 bg-amber-500/10'
      : 'text-[#9AA5B5] border-[#2C3545] bg-[#10141C]';
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-medium tabular-nums ${tone}`}>
      {score}% match
    </span>
  );
}

export function CPStatusTag({ status }: { status: string }) {
  const map: Record<string, string> = {
    SAVED: 'text-[#9AA5B5] border-[#2C3545] bg-[#10141C]',
    PREPARED: 'text-[#84a9dc] border-[#527FBD]/35 bg-[#527FBD]/10',
    APPLIED: 'text-sky-300 border-sky-500/30 bg-sky-500/10',
    ASSESSMENT: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
    INTERVIEW: 'text-indigo-300 border-indigo-500/30 bg-indigo-500/10',
    OFFERED: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
    REJECTED: 'text-rose-300 border-rose-500/30 bg-rose-500/10',
    COMPLETED: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
    SCHEDULED: 'text-sky-300 border-sky-500/30 bg-sky-500/10',
    CANCELLED: 'text-rose-300 border-rose-500/30 bg-rose-500/10',
    PENDING: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
    APPROVED: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
    IDLE: 'text-[#9AA5B5] border-[#2C3545] bg-[#10141C]',
    PAUSED: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
    ERROR: 'text-rose-300 border-rose-500/30 bg-rose-500/10',
  };
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider ${map[status] || map.IDLE}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export function CPToastBar({ toast, onDismiss }: { toast: CPToast | null; onDismiss: () => void }) {
  if (!toast) return null;
  const Icon =
    toast.kind === 'success' ? CheckCircle2 : toast.kind === 'error' ? AlertTriangle : Info;
  const tone =
    toast.kind === 'success'
      ? 'border-emerald-500/35 bg-[#16231F] text-emerald-200'
      : toast.kind === 'error'
      ? 'border-rose-500/35 bg-[#24161A] text-rose-200'
      : 'border-[#527FBD]/40 bg-[#182130] text-[#F5F6F8]';
  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-lg border px-4 py-3 text-sm shadow-xl flex items-start gap-2.5 ${tone}`}
    >
      <Icon className="w-4 h-4 mt-0.5 shrink-0" />
      <p className="flex-1 leading-snug">{toast.text}</p>
      <button type="button" onClick={onDismiss} aria-label="Dismiss notification" className="opacity-70 hover:opacity-100 cursor-pointer">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function cpFormatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function cpFormatDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
