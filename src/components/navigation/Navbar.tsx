import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  FileText,
  Github,
  Linkedin,
  Lock,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { publicApi } from '../../api/portfolioApi';
import { useAnimationSettings } from '../../contexts/AnimationContext';
import { useTheme } from '../../contexts/ThemeContext';
import type { CareerPilotPublicStatus, PersonalInfo } from '../../types/portfolio';
import { safeExternalHref } from '../../utils/url';
import { EASE_SMOOTH } from '../common/MotionPrimitives';

// Desktop top bar keeps ONLY these 7 links as requested (hidden on mobile/tablet)
const DESKTOP_TOP_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'education', label: 'Education' },
  { id: 'experience', label: 'Experience' },
  { id: 'blog', label: 'Blog' },
];

// Full menu for hamburger drawer (includes the same 7 links plus all remaining sections)
const ALL_MENU_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'education', label: 'Education' },
  { id: 'experience', label: 'Experience' },
  { id: 'blog', label: 'Blog' },
  { id: 'learning', label: 'Learning Journey' },
  { id: 'roadmap', label: 'Skills Roadmap' },
  { id: 'updates', label: 'Developer Updates' },
  { id: 'certifications', label: 'Certifications' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'leetcode', label: 'LeetCode' },
  { id: 'resume', label: 'Resume' },
  { id: 'contact', label: 'Contact' },
];

const BOX_BTN_CLS =
  'h-10 w-10 lg:h-11 lg:w-11 inline-flex items-center justify-center rounded-xl border border-slate-300/80 dark:border-white/15 bg-white/80 dark:bg-[#0a1326]/75 text-slate-700 dark:text-slate-200 hover:border-[#3979E8]/70 hover:text-[#2861B8] dark:hover:text-white transition-all duration-150 cursor-pointer shrink-0';

export function Navbar({ profile }: { profile: PersonalInfo }) {
  const { theme, toggleTheme } = useTheme();
  const { isGlobalEnabled } = useAnimationSettings();
  const reduce = useReducedMotion() || !isGlobalEnabled('navigation');

  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeId, setActiveId] = useState('home');
  const [scrolled, setScrolled] = useState(false);
  const [cpStatus, setCpStatus] = useState<CareerPilotPublicStatus | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let mounted = true;
    publicApi
      .getCareerPilotStatus()
      .then((res) => {
        if (mounted) setCpStatus(res);
      })
      .catch(() => {
        if (mounted) setCpStatus(null);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const cpShowInMenu = Boolean(cpStatus && cpStatus.enabled && cpStatus.showInMenuBar !== false);
  const cpHref = cpStatus?.applicationUrl?.trim() || '/careerpilot';
  const cpIsExternal = /^https?:\/\//i.test(cpHref);
  const cpNewTab = Boolean(cpStatus?.openInNewTab || cpIsExternal);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const ids = ALL_MENU_LINKS.map((s) => s.id);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35] }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen((wasOpen) => {
          if (wasOpen) {
            requestAnimationFrame(() => menuButtonRef.current?.focus());
          }
          return false;
        });
        setSettingsOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const jumpTo = (id: string) => {
    setMenuOpen(false);
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  };

  return (
    <motion.header
      initial={reduce ? false : { opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE_SMOOTH }}
      className={`fixed top-0 inset-x-0 z-50 w-full transition-colors duration-200 border-b backdrop-blur-md ${
        scrolled
          ? 'bg-white/80 dark:bg-[#03091C]/72 border-slate-200/80 dark:border-white/12'
          : 'bg-white/62 dark:bg-[#03091C]/52 border-slate-200/50 dark:border-white/8'
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 h-[72px] lg:h-[88px] flex items-center justify-between gap-4">
        {/* Left: Square Hamburger Menu Button + Desktop Horizontal Links */}
        <div className="flex items-center gap-4 min-[900px]:gap-6 lg:gap-7 xl:gap-9 min-w-0">
          <div ref={menuRef} className="relative shrink-0">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              aria-controls="portfolio-menu-drawer"
              className={`${BOX_BTN_CLS} ${
                menuOpen
                  ? 'border-[#3979E8]/70 text-[#2861B8] dark:text-[#3979E8]'
                  : ''
              }`}
            >
              {menuOpen ? (
                <X className="w-[18px] h-[18px]" strokeWidth={2} />
              ) : (
                <Menu className="w-[18px] h-[18px]" strokeWidth={2} />
              )}
            </button>

            {/* Vertical Dropdown Menu Bar */}
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  id="portfolio-menu-drawer"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
                  animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
                  transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                  className="absolute top-[52px] lg:top-[56px] left-0 w-64 max-h-[calc(100svh-104px)] overflow-y-auto rounded-2xl border border-slate-200 dark:border-white/12 bg-white/98 dark:bg-[#050d21]/98 backdrop-blur-xl shadow-[0_20px_50px_rgba(2,6,23,0.3)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.7)] p-2.5 space-y-2 origin-top-left z-50"
                >
                  <nav className="flex flex-col gap-0.5" aria-label="Menu navigation">
                    {ALL_MENU_LINKS.map((item) => {
                      const isActive = activeId === item.id;
                      return (
                        <a
                          key={item.id}
                          href={`#${item.id}`}
                          aria-current={isActive ? 'true' : undefined}
                          onClick={(e) => {
                            e.preventDefault();
                            jumpTo(item.id);
                          }}
                          className={`relative flex items-center justify-between px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                            isActive
                              ? 'bg-[#3979E8]/12 text-[#2861B8] dark:text-[#3979E8]'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <span>{item.label}</span>
                        </a>
                      );
                    })}
                  </nav>

                  {/* Dedicated CareerPilot AI Application Entry (Admin-controlled) */}
                  {cpShowInMenu && (
                    <div className="pt-2 border-t border-slate-200 dark:border-white/10">
                      {cpNewTab ? (
                        <a
                          href={cpIsExternal ? safeExternalHref(cpHref) : cpHref}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-[#3979E8]/35 bg-[#3979E8]/10 text-sm font-semibold text-[#2861B8] dark:text-[#60a5fa] hover:bg-[#3979E8]/18 transition-colors"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Compass className="w-4 h-4 shrink-0" strokeWidth={2} />
                            CareerPilot AI
                          </span>
                          <span className="text-[10px] font-medium uppercase tracking-wider opacity-80">App</span>
                        </a>
                      ) : (
                        <Link
                          to={cpHref}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-[#3979E8]/35 bg-[#3979E8]/10 text-sm font-semibold text-[#2861B8] dark:text-[#60a5fa] hover:bg-[#3979E8]/18 transition-colors"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Compass className="w-4 h-4 shrink-0" strokeWidth={2} />
                            CareerPilot AI
                          </span>
                          <span className="text-[10px] font-medium uppercase tracking-wider opacity-80">App</span>
                        </Link>
                      )}
                    </div>
                  )}

                  {/* Settings Accordion containing Admin Control Panel */}
                  <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-1">
                    <button
                      type="button"
                      onClick={() => setSettingsOpen((prev) => !prev)}
                      aria-expanded={settingsOpen}
                      className="w-full flex items-center justify-between px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Settings className="w-4 h-4 text-[#2861B8] dark:text-[#3979E8]" strokeWidth={1.9} />
                        Settings
                      </span>
                      {settingsOpen ? (
                        <ChevronUp className="w-4 h-4 text-muted" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-muted" />
                      )}
                    </button>

                    <AnimatePresence initial={false}>
                      {settingsOpen && (
                        <motion.div
                          initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                          animate={reduce ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                          exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                          transition={{ duration: 0.18, ease: EASE_SMOOTH }}
                          className="overflow-hidden pl-4 space-y-1"
                        >
                          <Link
                            to="/admin"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#2861B8] dark:text-[#60a5fa] hover:bg-[#3979E8]/10 transition-colors"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            Admin Control Panel
                          </Link>
                          <Link
                            to="/careerpilot/admin"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#2861B8] dark:text-[#60a5fa] hover:bg-[#3979E8]/10 transition-colors"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            CareerPilot Admin
                          </Link>
                          <button
                            type="button"
                            onClick={toggleTheme}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                          >
                            {theme === 'dark' ? (
                              <Sun className="w-3.5 h-3.5" />
                            ) : (
                              <Moon className="w-3.5 h-3.5" />
                            )}
                            {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Social quick links on mobile/tablet */}
                    <div className="flex items-center gap-2 pt-1.5 lg:hidden">
                      {profile.githubUrl && (
                        <a
                          href={safeExternalHref(profile.githubUrl)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => setMenuOpen(false)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0a1326] text-xs font-medium text-slate-800 dark:text-slate-200"
                        >
                          <Github className="w-3.5 h-3.5" />
                          GitHub
                        </a>
                      )}
                      {profile.linkedinUrl && (
                        <a
                          href={safeExternalHref(profile.linkedinUrl)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => setMenuOpen(false)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0a1326] text-xs font-medium text-slate-800 dark:text-slate-200"
                        >
                          <Linkedin className="w-3.5 h-3.5" />
                          LinkedIn
                        </a>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Desktop Horizontal Navigation Links (hidden on mobile & portrait tablets) */}
          <nav
            aria-label="Primary navigation"
            className="hidden min-[900px]:flex items-center gap-5 lg:gap-7 xl:gap-9"
          >
            {DESKTOP_TOP_LINKS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={isActive ? 'true' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    jumpTo(item.id);
                  }}
                  className={`relative py-1 text-sm lg:text-[15px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    isActive
                      ? 'text-[#2861B8] dark:text-[#3979E8]'
                      : 'text-slate-600 dark:text-[#b4c0d4] hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        </div>

        {/* Right: Theme Toggle + Resume Button + Circular VK. Initials Button */}
        <div className="flex items-center gap-2.5 lg:gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className={BOX_BTN_CLS}
          >
            {theme === 'dark' ? (
              <Sun className="w-[18px] h-[18px]" strokeWidth={1.9} />
            ) : (
              <Moon className="w-[18px] h-[18px]" strokeWidth={1.9} />
            )}
          </button>

          <a
            href="#resume"
            onClick={(e) => {
              e.preventDefault();
              jumpTo('resume');
            }}
            className="h-10 lg:h-11 px-3.5 lg:px-5 inline-flex items-center gap-2 rounded-xl border border-slate-300/80 dark:border-white/15 bg-white/80 dark:bg-[#0a1326]/75 text-sm font-semibold text-slate-900 dark:text-white hover:border-[#3979E8]/70 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText
              className="w-4 h-4 text-[#2861B8] dark:text-[#3979E8] shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>Resume</span>
          </a>

          <a
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              jumpTo('about');
            }}
            aria-label="Go to About section"
            className="h-10 w-10 lg:h-11 lg:w-11 inline-flex items-center justify-center rounded-full border border-slate-300/80 dark:border-white/15 bg-white/80 dark:bg-[#0a1326]/75 font-display text-sm lg:text-[15px] font-extrabold tracking-tight text-[#2861B8] dark:text-[#3979E8] hover:border-[#3979E8] hover:shadow-[0_0_16px_rgba(57,121,232,0.35)] transition-all duration-150 shrink-0 cursor-pointer"
          >
            VK.
          </a>
        </div>
      </div>
    </motion.header>
  );
}
