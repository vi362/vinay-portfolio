import type {
  AnimationIntensity,
  AnimationPreset,
  AnimationSectionKey,
  AnimationSettings,
  AnimationTrigger,
  AnimationType,
  GlobalAnimationSettings,
  SectionAnimationConfig,
} from '../types/portfolio.ts';

export const ANIMATION_SECTION_KEYS: AnimationSectionKey[] = [
  'hero',
  'about',
  'skills',
  'projects',
  'experience',
  'education',
  'leetcode',
  'certificates',
  'contact',
  'footer',
];

export const ANIMATION_SECTION_LABELS: Record<AnimationSectionKey, string> = {
  hero: 'Hero (Centered Stack)',
  about: 'About Me',
  skills: 'Technical Skills',
  projects: 'Projects',
  experience: 'Experience Timeline',
  education: 'Education',
  leetcode: 'LeetCode Dashboard',
  certificates: 'Certificates & Achievements',
  contact: 'Contact & Resume',
  footer: 'Footer',
};

export const ANIMATION_TYPES: Array<{ value: AnimationType; label: string }> = [
  { value: 'fade-up', label: 'Fade Up' },
  { value: 'fade-in', label: 'Fade In' },
  { value: 'fade-down', label: 'Fade Down' },
  { value: 'fade-left', label: 'Fade Left' },
  { value: 'fade-right', label: 'Fade Right' },
  { value: 'scale-in', label: 'Scale In' },
  { value: 'stagger-reveal', label: 'Stagger Reveal' },
  { value: 'slide-reveal', label: 'Slide Reveal' },
  { value: 'none', label: 'None' },
];

export const VALID_ANIMATION_TYPES = new Set<AnimationType>(ANIMATION_TYPES.map((t) => t.value));
export const VALID_TRIGGERS = new Set<AnimationTrigger>(['viewport', 'load']);
export const VALID_INTENSITIES = new Set<AnimationIntensity>(['subtle', 'balanced', 'expressive']);
export const VALID_PRESETS = new Set<AnimationPreset>(['MINIMAL', 'PROFESSIONAL', 'DYNAMIC', 'CUSTOM']);

function makeSection(
  animationType: AnimationType,
  duration: number,
  delay = 0,
  stagger = 45,
  trigger: AnimationTrigger = 'viewport',
  intensity: AnimationIntensity = 'balanced',
  enabled = true
): SectionAnimationConfig {
  return { enabled, animationType, duration, delay, stagger, trigger, intensity };
}

export function buildPresetSettings(
  preset: Exclude<AnimationPreset, 'CUSTOM'>,
  updatedAt = new Date().toISOString()
): AnimationSettings {
  if (preset === 'MINIMAL') {
    return {
      id: 'animation-primary',
      preset: 'MINIMAL',
      global: {
        enabled: true,
        entrance: true,
        scroll: false,
        hover: true,
        pageTransitions: true,
        countUp: false,
        charts: false,
        navigation: true,
        images: false,
      },
      sections: {
        hero: makeSection('fade-in', 280, 0, 20, 'load', 'subtle'),
        about: makeSection('fade-in', 260, 0, 0, 'viewport', 'subtle', false),
        skills: makeSection('fade-in', 260, 0, 0, 'viewport', 'subtle', false),
        projects: makeSection('fade-in', 260, 0, 0, 'viewport', 'subtle', false),
        experience: makeSection('fade-in', 260, 0, 0, 'viewport', 'subtle', false),
        education: makeSection('fade-in', 260, 0, 0, 'viewport', 'subtle', false),
        leetcode: makeSection('fade-in', 260, 0, 0, 'viewport', 'subtle', false),
        certificates: makeSection('fade-in', 260, 0, 0, 'viewport', 'subtle', false),
        contact: makeSection('fade-in', 260, 0, 0, 'viewport', 'subtle', false),
        footer: makeSection('none', 0, 0, 0, 'viewport', 'subtle', false),
      },
      updatedAt,
    };
  }

  if (preset === 'DYNAMIC') {
    return {
      id: 'animation-primary',
      preset: 'DYNAMIC',
      global: {
        enabled: true,
        entrance: true,
        scroll: true,
        hover: true,
        pageTransitions: true,
        countUp: true,
        charts: true,
        navigation: true,
        images: true,
      },
      sections: {
        hero: makeSection('fade-up', 620, 0, 75, 'load', 'expressive'),
        about: makeSection('fade-up', 580, 0, 60, 'viewport', 'expressive'),
        skills: makeSection('stagger-reveal', 560, 0, 55, 'viewport', 'expressive'),
        projects: makeSection('scale-in', 560, 0, 70, 'viewport', 'expressive'),
        experience: makeSection('slide-reveal', 600, 0, 80, 'viewport', 'expressive'),
        education: makeSection('fade-up', 540, 0, 65, 'viewport', 'expressive'),
        leetcode: makeSection('fade-up', 560, 0, 60, 'viewport', 'expressive'),
        certificates: makeSection('scale-in', 540, 0, 65, 'viewport', 'expressive'),
        contact: makeSection('fade-up', 560, 0, 55, 'viewport', 'expressive'),
        footer: makeSection('fade-in', 480, 0, 30, 'viewport', 'balanced'),
      },
      updatedAt,
    };
  }

  // Default: PROFESSIONAL
  return {
    id: 'animation-primary',
    preset: 'PROFESSIONAL',
    global: {
      enabled: true,
      entrance: true,
      scroll: true,
      hover: true,
      pageTransitions: true,
      countUp: true,
      charts: true,
      navigation: true,
      images: true,
    },
    sections: {
      hero: makeSection('fade-up', 500, 0, 55, 'load', 'balanced'),
      about: makeSection('fade-up', 520, 0, 40, 'viewport', 'subtle'),
      skills: makeSection('stagger-reveal', 480, 0, 35, 'viewport', 'subtle'),
      projects: makeSection('fade-up', 500, 0, 50, 'viewport', 'balanced'),
      experience: makeSection('fade-up', 520, 0, 55, 'viewport', 'subtle'),
      education: makeSection('fade-up', 480, 0, 45, 'viewport', 'subtle'),
      leetcode: makeSection('fade-up', 500, 0, 45, 'viewport', 'balanced'),
      certificates: makeSection('fade-up', 480, 0, 45, 'viewport', 'subtle'),
      contact: makeSection('fade-up', 500, 0, 40, 'viewport', 'subtle'),
      footer: makeSection('fade-in', 420, 0, 20, 'viewport', 'subtle'),
    },
    updatedAt,
  };
}

export const DEFAULT_ANIMATION_SETTINGS: AnimationSettings = buildPresetSettings('PROFESSIONAL', '2026-04-01T00:00:00.000Z');

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function normalizeAnimationSettings(
  raw: Partial<AnimationSettings> | undefined | null,
  fallback: AnimationSettings = DEFAULT_ANIMATION_SETTINGS
): AnimationSettings {
  if (!raw || typeof raw !== 'object') return structuredClone(fallback);

  const preset: AnimationPreset =
    raw.preset && VALID_PRESETS.has(raw.preset) ? raw.preset : fallback.preset;

  const rawGlobal = (raw.global || {}) as Partial<GlobalAnimationSettings>;
  const global: GlobalAnimationSettings = {
    enabled: typeof rawGlobal.enabled === 'boolean' ? rawGlobal.enabled : fallback.global.enabled,
    entrance: typeof rawGlobal.entrance === 'boolean' ? rawGlobal.entrance : fallback.global.entrance,
    scroll: typeof rawGlobal.scroll === 'boolean' ? rawGlobal.scroll : fallback.global.scroll,
    hover: typeof rawGlobal.hover === 'boolean' ? rawGlobal.hover : fallback.global.hover,
    pageTransitions:
      typeof rawGlobal.pageTransitions === 'boolean'
        ? rawGlobal.pageTransitions
        : fallback.global.pageTransitions,
    countUp: typeof rawGlobal.countUp === 'boolean' ? rawGlobal.countUp : fallback.global.countUp,
    charts: typeof rawGlobal.charts === 'boolean' ? rawGlobal.charts : fallback.global.charts,
    navigation:
      typeof rawGlobal.navigation === 'boolean' ? rawGlobal.navigation : fallback.global.navigation,
    images: typeof rawGlobal.images === 'boolean' ? rawGlobal.images : fallback.global.images,
  };

  const rawSections = (raw.sections || {}) as Partial<Record<AnimationSectionKey, Partial<SectionAnimationConfig>>>;
  const sections = {} as Record<AnimationSectionKey, SectionAnimationConfig>;
  for (const key of ANIMATION_SECTION_KEYS) {
    const base = fallback.sections[key];
    const incoming = rawSections[key] || {};
    sections[key] = {
      enabled: typeof incoming.enabled === 'boolean' ? incoming.enabled : base.enabled,
      animationType:
        incoming.animationType && VALID_ANIMATION_TYPES.has(incoming.animationType)
          ? incoming.animationType
          : base.animationType,
      duration: clampNum(incoming.duration, 0, 1500, base.duration),
      delay: clampNum(incoming.delay, 0, 1200, base.delay),
      stagger: clampNum(incoming.stagger, 0, 300, base.stagger),
      trigger:
        incoming.trigger && VALID_TRIGGERS.has(incoming.trigger) ? incoming.trigger : base.trigger,
      intensity:
        incoming.intensity && VALID_INTENSITIES.has(incoming.intensity)
          ? incoming.intensity
          : base.intensity,
    };
  }

  return {
    id: 'animation-primary',
    preset,
    global,
    sections,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}
