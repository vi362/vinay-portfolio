import { useReducedMotion } from 'framer-motion';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_ANIMATION_SETTINGS, normalizeAnimationSettings } from '../data/animationDefaults';
import type {
  AnimationSectionKey,
  AnimationSettings,
  GlobalAnimationSettings,
  SectionAnimationConfig,
} from '../types/portfolio';

interface AnimationContextValue {
  settings: AnimationSettings;
  prefersReducedMotion: boolean;
  setSettings: (next: AnimationSettings) => void;
  isGlobalEnabled: (flag?: keyof GlobalAnimationSettings) => boolean;
  getSectionConfig: (key: AnimationSectionKey) => SectionAnimationConfig;
}

const AnimationContext = createContext<AnimationContextValue | null>(null);

export function AnimationProvider({
  initialSettings,
  children,
}: {
  initialSettings?: AnimationSettings;
  children: ReactNode;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [settings, setSettingsState] = useState<AnimationSettings>(() =>
    normalizeAnimationSettings(initialSettings, DEFAULT_ANIMATION_SETTINGS)
  );

  const setSettings = useCallback((next: AnimationSettings) => {
    setSettingsState(normalizeAnimationSettings(next, DEFAULT_ANIMATION_SETTINGS));
  }, []);

  const isGlobalEnabled = useCallback(
    (flag?: keyof GlobalAnimationSettings) => {
      // Accessibility preference ALWAYS overrides admin animation configuration
      if (prefersReducedMotion) return false;
      if (!settings.global.enabled) return false;
      return flag ? Boolean(settings.global[flag]) : true;
    },
    [prefersReducedMotion, settings.global]
  );

  const getSectionConfig = useCallback(
    (key: AnimationSectionKey): SectionAnimationConfig => settings.sections[key],
    [settings.sections]
  );

  const value = useMemo(
    () => ({ settings, prefersReducedMotion, setSettings, isGlobalEnabled, getSectionConfig }),
    [settings, prefersReducedMotion, setSettings, isGlobalEnabled, getSectionConfig]
  );

  return <AnimationContext.Provider value={value}>{children}</AnimationContext.Provider>;
}

export function useAnimationSettings(): AnimationContextValue {
  const ctx = useContext(AnimationContext);
  if (!ctx) {
    return {
      settings: DEFAULT_ANIMATION_SETTINGS,
      prefersReducedMotion: false,
      setSettings: () => undefined,
      isGlobalEnabled: () => true,
      getSectionConfig: (key) => DEFAULT_ANIMATION_SETTINGS.sections[key],
    };
  }
  return ctx;
}
