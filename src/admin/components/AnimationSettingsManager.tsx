import { motion } from 'framer-motion';
import {
  Database,
  Download,
  Moon,
  Play,
  RotateCcw,
  Save,
  Sun,
  Undo2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { extractApiError } from '../../api/axiosInstance';
import { adminApi } from '../../api/portfolioApi';
import {
  EASE_SMOOTH,
  getMotionAnimate,
  getMotionInitial,
} from '../../components/common/MotionPrimitives';
import { useTheme } from '../../contexts/ThemeContext';
import {
  ANIMATION_SECTION_KEYS,
  ANIMATION_SECTION_LABELS,
  ANIMATION_TYPES,
  buildPresetSettings,
} from '../../data/animationDefaults';
import type {
  AnimationIntensity,
  AnimationPreset,
  AnimationSectionKey,
  AnimationSettings,
  AnimationTrigger,
  AnimationType,
  GlobalAnimationSettings,
} from '../../types/portfolio';
import { Field, INPUT_CLS } from './AdminPrimitives';

const PRESET_CARDS: Array<{
  id: Exclude<AnimationPreset, 'CUSTOM'>;
  title: string;
  description: string;
}> = [
  {
    id: 'MINIMAL',
    title: 'Minimal',
    description: 'Almost no entrance motion; ultra-restrained transitions.',
  },
  {
    id: 'PROFESSIONAL',
    title: 'Professional',
    description: 'Smooth entrances, gentle hover lift, balanced editorial pacing (default).',
  },
  {
    id: 'DYNAMIC',
    title: 'Dynamic',
    description: 'Pronounced staggered reveals, count-up numbers, and expressive curves.',
  },
];

const GLOBAL_TOGGLES: Array<{
  key: keyof GlobalAnimationSettings;
  label: string;
  hint: string;
}> = [
  { key: 'enabled', label: 'Enable All Animations', hint: 'Master switch for every animation on the site.' },
  { key: 'entrance', label: 'Entrance Animations', hint: 'Above-the-fold hero reveal on page load.' },
  { key: 'scroll', label: 'Scroll Animations', hint: 'Fade/slide reveals as sections enter viewport.' },
  { key: 'hover', label: 'Hover Interactions', hint: 'Card elevation, button lift, subtle icon motion.' },
  { key: 'pageTransitions', label: 'Page Transitions', hint: 'Smooth view transitions across filters and modals.' },
  { key: 'countUp', label: 'Count-Up Numbers', hint: 'One-time number roll on LeetCode counters.' },
  { key: 'charts', label: 'Chart Animations', hint: 'Smooth donut and progress bar entrance on charts.' },
  { key: 'navigation', label: 'Navigation Animations', hint: 'Smooth drawer and active link transitions.' },
  { key: 'images', label: 'Image Animations', hint: 'Gentle portrait and thumbnail scale reveals.' },
];

interface AnimationSettingsManagerProps {
  settings: AnimationSettings;
  onSaved: (next: AnimationSettings) => void;
  onNotify: (kind: 'success' | 'error', text: string) => void;
}

export function AnimationSettingsManager({
  settings: savedSettings,
  onSaved,
  onNotify,
}: AnimationSettingsManagerProps) {
  const { theme, setTheme } = useTheme();
  const [draft, setDraft] = useState<AnimationSettings>(() => structuredClone(savedSettings));
  const [selectedSection, setSelectedSection] = useState<AnimationSectionKey>('hero');
  const [previewKey, setPreviewKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(savedSettings),
    [draft, savedSettings]
  );

  const activeConfig = draft.sections[selectedSection];

  const applyPreset = (preset: Exclude<AnimationPreset, 'CUSTOM'>) => {
    const next = buildPresetSettings(preset, draft.updatedAt);
    setDraft(next);
    setPreviewKey((k) => k + 1);
  };

  const updateGlobal = (key: keyof GlobalAnimationSettings, value: boolean) => {
    setDraft((cur) => ({
      ...cur,
      preset: 'CUSTOM',
      global: { ...cur.global, [key]: value },
    }));
    setPreviewKey((k) => k + 1);
  };

  const updateSection = (
    key: AnimationSectionKey,
    patch: Partial<AnimationSettings['sections'][AnimationSectionKey]>
  ) => {
    setDraft((cur) => ({
      ...cur,
      preset: 'CUSTOM',
      sections: {
        ...cur.sections,
        [key]: { ...cur.sections[key], ...patch },
      },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await adminApi.animationSettings.update(draft);
      setDraft(structuredClone(updated));
      onSaved(updated);
      onNotify('success', 'Animation settings saved and published to your live portfolio.');
    } catch (err) {
      onNotify('error', extractApiError(err, 'Failed to save animation settings.'));
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      const reset = await adminApi.animationSettings.reset();
      setDraft(structuredClone(reset));
      onSaved(reset);
      setPreviewKey((k) => k + 1);
      onNotify('success', 'Animation settings reset to the Professional default preset.');
    } catch (err) {
      onNotify('error', extractApiError(err, 'Could not reset animation settings.'));
    } finally {
      setResetting(false);
    }
  };

  const handleDiscard = () => {
    setDraft(structuredClone(savedSettings));
    setPreviewKey((k) => k + 1);
    onNotify('success', 'Unsaved animation changes discarded.');
  };

  const previewAllowed =
    draft.global.enabled && activeConfig.enabled && activeConfig.animationType !== 'none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-ink">
            Appearance &amp; Animation Settings
          </h1>
          <p className="mt-1 text-xs text-muted">
            Control theme, global motion flags, presets, and per-section animations without redeploying.
            Visitors with <span className="font-mono">prefers-reduced-motion</span> always receive reduced motion.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isDirty && (
            <button
              type="button"
              onClick={handleDiscard}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line bg-surface text-xs font-medium text-muted hover:text-ink cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Discard
            </button>
          )}
          <button
            type="button"
            disabled={resetting}
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line bg-surface text-xs font-medium text-ink hover:bg-surface-subtle disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : isDirty ? 'Save & Publish' : 'Save Settings'}
          </button>
        </div>
      </div>

      {/* Theme Appearance Card */}
      <div className="rounded-2xl border border-line bg-surface p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-sm font-bold text-ink">Editor Preview Theme</h2>
          <p className="text-xs text-muted mt-0.5">
            Switch between the primary Dark Editorial palette (#171A20) and Light Editorial palette (#F5F6F8).
          </p>
        </div>
        <div className="flex items-center gap-2 p-1 rounded-lg border border-line bg-surface-subtle shrink-0">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              theme === 'dark' ? 'bg-accent text-accent-ink' : 'text-muted hover:text-ink'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            Dark Editorial
          </button>
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              theme === 'light' ? 'bg-accent text-accent-ink' : 'text-muted hover:text-ink'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            Light Editorial
          </button>
        </div>
      </div>

      {/* Presets */}
      <div className="rounded-2xl border border-line bg-surface p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-bold text-ink">Animation Presets</h2>
            <p className="text-xs text-muted">
              Select a preset to preview locally, then click Save &amp; Publish to apply publicly.
            </p>
          </div>
          <span className="font-mono text-xs text-accent-light font-semibold">
            Active: {draft.preset}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PRESET_CARDS.map((p) => {
            const active = draft.preset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-accent bg-accent-soft'
                    : 'border-line bg-canvas/50 hover:bg-surface-subtle'
                }`}
              >
                <p className="font-display text-sm font-bold text-ink">{p.title}</p>
                <p className="mt-1 text-xs text-muted leading-relaxed">{p.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Global Switches */}
      <div className="rounded-2xl border border-line bg-surface p-6 space-y-4">
        <div>
          <h2 className="font-display text-sm font-bold text-ink">Global Animation Controls</h2>
          <p className="text-xs text-muted">Turn entire categories of motion on or off globally.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {GLOBAL_TOGGLES.map((t) => {
            const checked = draft.global[t.key];
            return (
              <label
                key={t.key}
                className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-colors ${
                  checked ? 'border-line bg-canvas/60' : 'border-line bg-surface opacity-75'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => updateGlobal(t.key, e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[var(--vk-accent)] shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink">{t.label}</p>
                  <p className="text-[11px] text-muted leading-snug mt-0.5">{t.hint}</p>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      {/* Section Editor + Live Unsaved Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-line bg-surface p-6 space-y-5">
          <div>
            <h2 className="font-display text-sm font-bold text-ink">Individual Section Controls</h2>
            <p className="text-xs text-muted">
              Fine-tune entrance style, duration, delay, stagger, trigger, and intensity per section.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ANIMATION_SECTION_KEYS.map((secKey) => {
              const isSelected = selectedSection === secKey;
              const secEnabled = draft.sections[secKey].enabled;
              return (
                <button
                  key={secKey}
                  type="button"
                  onClick={() => {
                    setSelectedSection(secKey);
                    setPreviewKey((k) => k + 1);
                  }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-accent text-accent-ink border-accent'
                      : secEnabled
                      ? 'bg-canvas/60 border-line text-ink hover:bg-surface-subtle'
                      : 'bg-surface border-line text-subtle line-through'
                  }`}
                >
                  {ANIMATION_SECTION_LABELS[secKey].split(' ')[0]}
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-line space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-sm font-bold text-ink">
                {ANIMATION_SECTION_LABELS[selectedSection]}
              </h3>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeConfig.enabled}
                  onChange={(e) => {
                    updateSection(selectedSection, { enabled: e.target.checked });
                    setPreviewKey((k) => k + 1);
                  }}
                  className="w-4 h-4 accent-[var(--vk-accent)]"
                />
                Section enabled
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Animation Type">
                <select
                  value={activeConfig.animationType}
                  onChange={(e) => {
                    updateSection(selectedSection, {
                      animationType: e.target.value as AnimationType,
                    });
                    setPreviewKey((k) => k + 1);
                  }}
                  className={INPUT_CLS}
                >
                  {ANIMATION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Trigger">
                <select
                  value={activeConfig.trigger}
                  onChange={(e) =>
                    updateSection(selectedSection, {
                      trigger: e.target.value as AnimationTrigger,
                    })
                  }
                  className={INPUT_CLS}
                >
                  <option value="viewport">On Scroll (Viewport)</option>
                  <option value="load">On Page Load</option>
                </select>
              </Field>
              <Field label={`Duration (${activeConfig.duration} ms)`}>
                <input
                  type="range"
                  min={0}
                  max={1500}
                  step={20}
                  value={activeConfig.duration}
                  onChange={(e) =>
                    updateSection(selectedSection, { duration: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--vk-accent)]"
                />
              </Field>
              <Field label={`Delay (${activeConfig.delay} ms)`}>
                <input
                  type="range"
                  min={0}
                  max={1200}
                  step={20}
                  value={activeConfig.delay}
                  onChange={(e) =>
                    updateSection(selectedSection, { delay: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--vk-accent)]"
                />
              </Field>
              <Field label={`Stagger Interval (${activeConfig.stagger} ms)`}>
                <input
                  type="range"
                  min={0}
                  max={300}
                  step={5}
                  value={activeConfig.stagger}
                  onChange={(e) =>
                    updateSection(selectedSection, { stagger: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--vk-accent)]"
                />
              </Field>
              <Field label="Intensity">
                <select
                  value={activeConfig.intensity}
                  onChange={(e) => {
                    updateSection(selectedSection, {
                      intensity: e.target.value as AnimationIntensity,
                    });
                    setPreviewKey((k) => k + 1);
                  }}
                  className={INPUT_CLS}
                >
                  <option value="subtle">Subtle (10px)</option>
                  <option value="balanced">Balanced (18px)</option>
                  <option value="expressive">Expressive (28px)</option>
                </select>
              </Field>
            </div>
          </div>
        </div>

        {/* Interactive Unsaved Live Preview */}
        <div className="lg:col-span-5 rounded-2xl border border-line bg-surface p-6 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold text-ink">Live Preview</h2>
              <p className="text-xs text-muted">
                Unpublished draft preview for {ANIMATION_SECTION_LABELS[selectedSection]}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPreviewKey((k) => k + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-canvas text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 text-accent-light" />
              Replay
            </button>
          </div>

          <div className="min-h-[220px] rounded-xl border border-line bg-canvas p-5 flex flex-col justify-center gap-3 overflow-hidden">
            {[0, 1, 2].map((idx) =>
              previewAllowed ? (
                <motion.div
                  key={`${previewKey}-${selectedSection}-${activeConfig.animationType}-${idx}`}
                  initial={getMotionInitial(activeConfig.animationType, activeConfig.intensity)}
                  animate={getMotionAnimate(activeConfig.animationType)}
                  transition={{
                    duration: Math.max(0.05, activeConfig.duration / 1000),
                    delay: (activeConfig.delay + idx * activeConfig.stagger) / 1000,
                    ease: EASE_SMOOTH,
                  }}
                  className="p-3.5 rounded-lg border border-line bg-surface flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-display text-xs font-bold text-ink">
                      {idx === 0
                        ? ANIMATION_SECTION_LABELS[selectedSection]
                        : `Sample Item ${idx + 1}`}
                    </p>
                    <p className="text-[11px] text-subtle mt-0.5 font-mono">
                      {activeConfig.animationType} · {activeConfig.duration}ms
                    </p>
                  </div>
                </motion.div>
              ) : (
                <div
                  key={`static-${idx}`}
                  className="p-3.5 rounded-lg border border-line bg-surface flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-display text-xs font-bold text-ink">
                      {idx === 0
                        ? ANIMATION_SECTION_LABELS[selectedSection]
                        : `Sample Item ${idx + 1}`}
                    </p>
                    <p className="text-[11px] text-subtle mt-0.5 font-mono">
                      Animation disabled (instant render)
                    </p>
                  </div>
                </div>
              )
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line text-[11px] text-muted">
            <span>
              {isDirty ? 'Unsaved changes ready to publish.' : 'Matches live site configuration.'}
            </span>
            <button
              type="button"
              onClick={() => adminApi.downloadSqlSchema('v3')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-light hover:underline cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              V3 SQL Migration
              <Download className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
