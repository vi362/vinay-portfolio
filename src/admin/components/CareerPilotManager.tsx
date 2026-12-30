import { Activity, Database, ExternalLink, Lock, ShieldCheck, Wrench } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { extractApiError } from '../../api/axiosInstance';
import { adminApi } from '../../api/portfolioApi';
import type { CareerPilotHealthStatus, CareerPilotSettings } from '../../types/portfolio';
import { safeExternalHref } from '../../utils/url';
import { Field, INPUT_CLS } from './AdminPrimitives';

interface CareerPilotManagerProps {
  onNotify: (kind: 'success' | 'error', text: string) => void;
}

export function CareerPilotManager({ onNotify }: CareerPilotManagerProps) {
  const [settings, setSettings] = useState<CareerPilotSettings | null>(null);
  const [health, setHealth] = useState<CareerPilotHealthStatus | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const checkHealth = useCallback(async () => {
    setCheckingHealth(true);
    try {
      const h = await adminApi.careerPilot.getHealth();
      setHealth(h);
    } catch (err) {
      onNotify('error', extractApiError(err, 'Failed to check integration health.'));
    } finally {
      setCheckingHealth(false);
    }
  }, [onNotify]);

  useEffect(() => {
    adminApi.careerPilot
      .getSettings()
      .then((s) => {
        setSettings({
          ...s,
          showInMenuBar: s.showInMenuBar !== false,
          scheduledStart: s.scheduledStart || '',
          scheduledEnd: s.scheduledEnd || '',
        });
      })
      .catch((err) => onNotify('error', extractApiError(err, 'Failed to load CareerPilot AI settings.')))
      .finally(() => setLoading(false));
    void checkHealth();
  }, [onNotify, checkHealth]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const updated = await adminApi.careerPilot.updateSettings(settings);
      setSettings(updated);
      onNotify('success', 'CareerPilot AI access settings saved and enforced immediately.');
    } catch (err) {
      onNotify('error', extractApiError(err, 'Failed to save CareerPilot AI settings.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-64 rounded-2xl border border-line bg-surface animate-pulse" />;
  }

  if (!settings) {
    return (
      <div className="p-8 rounded-2xl border border-line bg-surface text-sm text-muted">
        Unable to load CareerPilot AI settings.
      </div>
    );
  }

  const dest = settings.applicationUrl?.trim() || '/careerpilot';
  const isExternal = /^https?:\/\//i.test(dest);
  const safeDest = isExternal ? safeExternalHref(dest) : dest.startsWith('/') ? dest : '/careerpilot';

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-ink">CareerPilot AI Settings</h1>
          <p className="mt-1 text-xs text-muted">
            Control access and menu-bar visibility for the dedicated <span className="font-mono text-ink">/careerpilot</span> application. It is never added to the primary top navigation ribbon, project cards, or footer.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              adminApi
                .downloadSqlSchema('v5')
                .then(() => onNotify('success', 'Downloaded V5__careerpilot_settings.sql'))
                .catch((err) => onNotify('error', extractApiError(err)))
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer"
          >
            <Database className="w-3.5 h-3.5 text-accent" />
            V5 SQL
          </button>
          <button
            type="button"
            onClick={() =>
              adminApi
                .downloadSqlSchema('v6')
                .then(() => onNotify('success', 'Downloaded V6__careerpilot_postgres_schema.sql'))
                .catch((err) => onNotify('error', extractApiError(err)))
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer"
          >
            <Database className="w-3.5 h-3.5 text-accent" />
            V6 Postgres
          </button>
          <button
            type="button"
            onClick={() =>
              adminApi
                .downloadSqlSchema('v7')
                .then(() => onNotify('success', 'Downloaded V7__careerpilot_admin_center.sql'))
                .catch((err) => onNotify('error', extractApiError(err)))
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer"
          >
            <Database className="w-3.5 h-3.5 text-accent" />
            V7 Admin SQL
          </button>
          {isExternal ? (
            <a
              href={safeDest}
              target={settings.openInNewTab ? '_blank' : undefined}
              rel={settings.openInNewTab ? 'noreferrer noopener' : undefined}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover"
            >
              Launch CareerPilot AI
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <Link
              to={safeDest}
              target={settings.openInNewTab ? '_blank' : undefined}
              rel={settings.openInNewTab ? 'noreferrer noopener' : undefined}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover"
            >
              Launch CareerPilot AI
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Live Gate Status Banner */}
      <div className="p-4 rounded-xl border border-line bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {!settings.enabled ? (
            <Lock className="w-5 h-5 text-rose-500 shrink-0" />
          ) : settings.maintenanceMode ? (
            <Wrench className="w-5 h-5 text-amber-500 shrink-0" />
          ) : (
            <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
          )}
          <div>
            <p className="text-sm font-semibold text-ink">
              Gateway Status:{' '}
              {!settings.enabled
                ? 'Disabled (All access blocked)'
                : settings.maintenanceMode
                ? 'Maintenance Mode Active'
                : !settings.allowDirectAccess
                ? 'Direct URL Access Blocked'
                : 'Active & Reachable via Direct URL'}
            </p>
            <p className="text-xs text-muted">
              Enforced server-side on every <span className="font-mono">/api/careerpilot/*</span> request without rebuilding. CareerPilot user accounts &amp; database remain isolated from this admin panel.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {health && (
            <div className="text-right text-[11px] text-muted">
              <p className="font-semibold text-ink">
                Health: {health.status} ({health.targetType})
              </p>
              <p>Checked {new Date(health.lastCheckedAt).toLocaleTimeString()} • {health.uptimeSec}s up</p>
            </div>
          )}
          <button
            type="button"
            disabled={checkingHealth}
            onClick={() => void checkHealth()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line bg-surface-subtle text-xs font-semibold text-ink hover:border-accent/50 disabled:opacity-60 cursor-pointer"
          >
            <Activity className="w-3.5 h-3.5 text-accent" />
            {checkingHealth ? 'Checking...' : 'Check Health'}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-6 space-y-5">
        <h2 className="font-display text-sm font-bold text-ink">Access &amp; Menu-Bar Controls</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ToggleCard
            label="Show in Menu Bar"
            description="Show or hide the dedicated CareerPilot AI entry inside the portfolio hamburger menu bar."
            checked={settings.showInMenuBar !== false}
            onChange={(v) => setSettings({ ...settings, showInMenuBar: v })}
          />
          <ToggleCard
            label="Enable CareerPilot AI"
            description="Master switch. Turning OFF blocks all routes and API calls immediately."
            checked={settings.enabled}
            onChange={(v) => setSettings({ ...settings, enabled: v })}
          />
          <ToggleCard
            label="Allow Direct URL Access"
            description="Permit users who know /careerpilot to open the application directly."
            checked={settings.allowDirectAccess}
            onChange={(v) => setSettings({ ...settings, allowDirectAccess: v })}
          />
          <ToggleCard
            label="Open in New Tab"
            description="Applies to the menu-bar entry and the launch button above."
            checked={settings.openInNewTab}
            onChange={(v) => setSettings({ ...settings, openInNewTab: v })}
          />
          <ToggleCard
            label="Maintenance Mode"
            description="Temporarily block user access and display your maintenance notice."
            checked={settings.maintenanceMode}
            onChange={(v) => setSettings({ ...settings, maintenanceMode: v })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Scheduled Availability Start" hint="Optional. Leave blank for always available.">
            <input
              type="datetime-local"
              value={settings.scheduledStart}
              onChange={(e) => setSettings({ ...settings, scheduledStart: e.target.value })}
              className={INPUT_CLS}
            />
          </Field>
          <Field label="Scheduled Availability End" hint="Optional. Leave blank for no closing time.">
            <input
              type="datetime-local"
              value={settings.scheduledEnd}
              onChange={(e) => setSettings({ ...settings, scheduledEnd: e.target.value })}
              className={INPUT_CLS}
            />
          </Field>
        </div>

        <Field label="Application URL" hint="Default is /careerpilot. Or set your deployed external CareerPilot URL (https://...).">
          <input
            type="text"
            value={settings.applicationUrl}
            onChange={(e) => setSettings({ ...settings, applicationUrl: e.target.value })}
            placeholder="/careerpilot"
            className={INPUT_CLS}
          />
        </Field>

        <Field label="Disabled Access Message">
          <textarea
            rows={2}
            value={settings.disabledMessage}
            onChange={(e) => setSettings({ ...settings, disabledMessage: e.target.value })}
            className={INPUT_CLS}
          />
        </Field>

        <Field label="Maintenance Mode Message">
          <textarea
            rows={2}
            value={settings.maintenanceMessage}
            onChange={(e) => setSettings({ ...settings, maintenanceMessage: e.target.value })}
            className={INPUT_CLS}
          />
        </Field>

        <div className="pt-1 flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save CareerPilot Settings'}
          </button>
          <span className="text-[11px] text-muted">
            Public portfolio navigation remains unaffected regardless of these settings.
          </span>
        </div>
      </div>
    </form>
  );
}

function ToggleCard({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-start justify-between gap-4 p-4 rounded-xl border border-line bg-surface-subtle/50 cursor-pointer hover:border-accent/40 transition-colors">
      <div>
        <p className="text-xs font-semibold text-ink">{label}</p>
        <p className="mt-1 text-[11px] text-muted leading-relaxed">{description}</p>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 w-4 h-4 accent-[var(--vk-accent)] shrink-0"
      />
    </label>
  );
}
