import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Code2, Download, Github, Linkedin, Rocket } from 'lucide-react';
import { useAnimationSettings } from '../../contexts/AnimationContext';
import type { PersonalInfo } from '../../types/portfolio';
import { getGoogleDriveDownloadUrl, safeExternalHref } from '../../utils/url';
import { EASE_SMOOTH, SectionReveal } from '../common/MotionPrimitives';
import { CosmicBackground } from './CosmicBackground';
import { PlanetHorizon } from './PlanetHorizon';
import { Portrait } from './Portrait';

export function HeroSection({ profile }: { profile: PersonalInfo }) {
  const prefersReduced = Boolean(useReducedMotion());
  const { isGlobalEnabled } = useAnimationSettings();
  const shouldAnimate = !prefersReduced && isGlobalEnabled('entrance');

  const resumeHref = profile.resumeUrl
    ? safeExternalHref(getGoogleDriveDownloadUrl(profile.resumeUrl))
    : '/resume.pdf';

  const githubHref = safeExternalHref(profile.githubUrl || 'https://github.com/vi362');
  const linkedinHref = safeExternalHref(
    profile.linkedinUrl || 'https://www.linkedin.com/in/vinay-kumar-546a35253/'
  );

  const textAnim = (delay: number) =>
    shouldAnimate
      ? {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6, delay, ease: EASE_SMOOTH },
        }
      : {};

  return (
    <>
      <section
        id="home"
        className="relative w-full min-h-[100svh] pt-[72px] lg:pt-[88px] overflow-x-clip overflow-y-hidden flex flex-col justify-end lg:justify-center"
      >
        <CosmicBackground animate={shouldAnimate} />
        <PlanetHorizon animate={shouldAnimate} />

        {/* ===================== DESKTOP TWO-COLUMN HERO (lg+) ===================== */}
        <div className="relative z-10 hidden lg:grid grid-cols-12 items-center w-full max-w-[1440px] mx-auto px-10 xl:px-16 min-h-[calc(100svh-88px)]">
          {/* Left Content (~55% -> 7 cols) */}
          <div className="col-span-7 flex flex-col justify-center py-12 pr-6">
            <motion.p
              {...textAnim(0.06)}
              className="text-slate-600 dark:text-[#94a3b8] text-sm font-medium tracking-[0.14em] uppercase"
            >
              Hello, I&apos;m
            </motion.p>

            <motion.h1
              {...textAnim(0.14)}
              className="mt-3 font-display text-[56px] xl:text-[66px] font-bold tracking-[-0.025em] leading-[1.06]"
            >
              <span className="text-slate-900 dark:text-white">Vinay</span>{' '}
              <span className="text-[#2861B8] dark:text-[#3979E8]">Kumar</span>
            </motion.h1>

            <motion.div
              {...textAnim(0.22)}
              className="mt-4 flex items-center gap-3 text-[32px] xl:text-[36px] font-bold leading-tight tracking-[-0.015em]"
            >
              <Code2
                className="w-8 h-8 xl:w-9 xl:h-9 text-[#2861B8] dark:text-[#3979E8] shrink-0"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <span className="text-slate-900 dark:text-white">Java Backend Developer</span>
            </motion.div>

            <motion.p
              {...textAnim(0.3)}
              className="mt-6 text-slate-600 dark:text-[#a8b3c7] text-lg xl:text-[20px] leading-[1.55] max-w-[400px]"
            >
              Building scalable applications and solving real-world problems.
            </motion.p>

            {/* Primary & Secondary Action Buttons */}
            <motion.div
              {...textAnim(0.38)}
              className="mt-9 flex items-center gap-4"
            >
              <a
                href="#projects"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('projects')?.scrollIntoView({
                    behavior: shouldAnimate ? 'smooth' : 'auto',
                    block: 'start',
                  });
                }}
                className="inline-flex items-center gap-2.5 rounded-full bg-[#2861B8] hover:bg-[#3370CC] px-7 py-3.5 text-[15px] font-semibold text-white shadow-[0_8px_28px_rgba(40,97,184,0.45)] hover:-translate-y-0.5 transition-all duration-150 whitespace-nowrap cursor-pointer"
              >
                <Rocket className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>View Projects</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>

              <a
                href={resumeHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2.5 rounded-full border border-slate-300 dark:border-[#3979E8]/45 bg-white/80 dark:bg-[#050e21]/80 hover:border-[#2861B8] dark:hover:border-[#60a5fa]/70 hover:bg-slate-50 dark:hover:bg-[#0a1833] px-7 py-3.5 text-[15px] font-semibold text-slate-900 dark:text-white hover:-translate-y-0.5 transition-all duration-150 whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Download Resume</span>
              </a>
            </motion.div>

            {/* Square Social Media Buttons */}
            <motion.div
              {...textAnim(0.46)}
              className="mt-7 flex items-center gap-3.5"
            >
              <a
                href={githubHref}
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub profile"
                className="h-11 w-11 inline-flex items-center justify-center rounded-xl border border-slate-300/80 dark:border-white/15 bg-white/80 dark:bg-[#0a1224]/80 text-slate-700 dark:text-white hover:border-[#3979E8] hover:text-[#2861B8] dark:hover:text-[#60a5fa] hover:-translate-y-0.5 transition-all duration-150"
              >
                <Github className="w-[18px] h-[18px]" strokeWidth={1.9} />
              </a>
              <a
                href={linkedinHref}
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn profile"
                className="h-11 w-11 inline-flex items-center justify-center rounded-xl border border-slate-300/80 dark:border-white/15 bg-white/80 dark:bg-[#0a1224]/80 text-slate-700 dark:text-white hover:border-[#3979E8] hover:text-[#2861B8] dark:hover:text-[#60a5fa] hover:-translate-y-0.5 transition-all duration-150"
              >
                <Linkedin className="w-[18px] h-[18px]" strokeWidth={1.9} />
              </a>
            </motion.div>
          </div>

          {/* Right Portrait (~45% -> 5 cols), aligned right & bottom */}
          <div className="col-span-5 relative flex items-end justify-end self-end h-full">
            <Portrait
              imageUrl={profile.profileImageUrl}
              name="Vinay Kumar"
              animate={shouldAnimate}
              variant="desktop"
            />
          </div>
        </div>

        {/* ===================== TABLET LAYOUT (md to lg) ===================== */}
        <div className="relative z-10 hidden md:flex lg:hidden flex-col justify-between w-full max-w-4xl mx-auto px-10 pt-14 min-h-[calc(100svh-72px)]">
          {/* Top-Left Full-Width Typography Block */}
          <div className="relative z-20 max-w-2xl">
            <motion.p
              {...textAnim(0.06)}
              className="text-slate-600 dark:text-[#94a3b8] text-base font-medium tracking-[0.14em] uppercase"
            >
              Hello, I&apos;m
            </motion.p>
            <motion.h1
              {...textAnim(0.14)}
              className="mt-2 font-display text-[60px] font-bold tracking-[-0.025em] leading-[1.06]"
            >
              <span className="text-slate-900 dark:text-white">Vinay</span>{' '}
              <span className="text-[#2861B8] dark:text-[#3979E8]">Kumar</span>
            </motion.h1>
            <motion.div
              {...textAnim(0.22)}
              className="mt-3 flex items-center gap-3 text-[32px] font-bold leading-tight tracking-[-0.015em]"
            >
              <Code2
                className="w-8 h-8 text-[#2861B8] dark:text-[#3979E8] shrink-0"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <span className="text-slate-900 dark:text-white">Java Backend Developer</span>
            </motion.div>
            <motion.p
              {...textAnim(0.3)}
              className="mt-5 text-slate-600 dark:text-[#a8b3c7] text-[20px] leading-[1.55] max-w-[400px]"
            >
              Building scalable applications and solving real-world problems.
            </motion.p>
          </div>

          {/* Lower Split: Stacked Pill CTAs + Square Socials on Left, Large Portrait Flush Bottom-Right */}
          <div className="relative flex-1 flex items-end justify-between gap-4 mt-4">
            <div className="relative z-20 flex flex-col items-start pb-20 sm:pb-24">
              <motion.div
                {...textAnim(0.38)}
                className="flex flex-col items-stretch gap-4 w-[248px]"
              >
                <a
                  href="#projects"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById('projects')?.scrollIntoView({
                      behavior: shouldAnimate ? 'smooth' : 'auto',
                      block: 'start',
                    });
                  }}
                  className="w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-[#2861B8] hover:bg-[#3370CC] px-6 py-3.5 text-[15px] font-semibold text-white shadow-[0_8px_28px_rgba(40,97,184,0.45)] whitespace-nowrap"
                >
                  <Rocket className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>View Projects</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
                <a
                  href={resumeHref}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2.5 rounded-full border border-slate-300 dark:border-[#3979E8]/45 bg-white/85 dark:bg-[#050e21]/80 hover:border-[#2861B8] dark:hover:border-[#60a5fa]/70 px-6 py-3.5 text-[15px] font-semibold text-slate-900 dark:text-white whitespace-nowrap"
                >
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Download Resume</span>
                </a>
              </motion.div>

              <motion.div {...textAnim(0.46)} className="mt-6 flex items-center gap-3.5">
                <a
                  href={githubHref}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub profile"
                  className="h-11 w-11 inline-flex items-center justify-center rounded-xl border border-slate-300/80 dark:border-white/15 bg-white/80 dark:bg-[#0a1224]/80 text-slate-700 dark:text-white hover:border-[#3979E8] transition-colors"
                >
                  <Github className="w-[18px] h-[18px]" strokeWidth={1.9} />
                </a>
                <a
                  href={linkedinHref}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn profile"
                  className="h-11 w-11 inline-flex items-center justify-center rounded-xl border border-slate-300/80 dark:border-white/15 bg-white/80 dark:bg-[#0a1224]/80 text-slate-700 dark:text-white hover:border-[#3979E8] transition-colors"
                >
                  <Linkedin className="w-[18px] h-[18px]" strokeWidth={1.9} />
                </a>
              </motion.div>
            </div>

            <div className="relative z-10 flex items-end justify-end -mr-6 sm:-mr-8 -mt-20">
              <Portrait
                imageUrl={profile.profileImageUrl}
                name="Vinay Kumar"
                animate={shouldAnimate}
                variant="tablet"
              />
            </div>
          </div>
        </div>

        {/* ===================== MOBILE LAYOUT (< md) ===================== */}
        <div className="relative z-10 flex md:hidden flex-col items-center justify-between w-full px-5 pt-8 min-h-[calc(100svh-72px)] text-center">
          <div className="w-full max-w-[360px] mx-auto">
            <motion.p
              {...textAnim(0.06)}
              className="text-slate-600 dark:text-[#94a3b8] text-xs font-medium tracking-[0.16em] uppercase"
            >
              Hello, I&apos;m
            </motion.p>
            <motion.h1
              {...textAnim(0.14)}
              className="mt-2 font-display text-[40px] font-bold tracking-tight leading-[1.08]"
            >
              <span className="text-slate-900 dark:text-white">Vinay</span>{' '}
              <span className="text-[#2861B8] dark:text-[#3979E8]">Kumar</span>
            </motion.h1>
            <motion.div
              {...textAnim(0.22)}
              className="mt-2.5 flex items-center justify-center gap-2 text-xl font-bold"
            >
              <Code2 className="w-5 h-5 text-[#2861B8] dark:text-[#3979E8] shrink-0" strokeWidth={2.2} aria-hidden="true" />
              <span className="text-slate-900 dark:text-white">Java Backend Developer</span>
            </motion.div>
            <motion.p
              {...textAnim(0.3)}
              className="mt-3 text-slate-600 dark:text-[#a8b3c7] text-sm leading-relaxed max-w-[300px] mx-auto"
            >
              Building scalable applications and solving real-world problems.
            </motion.p>

            <motion.div
              {...textAnim(0.38)}
              className="mt-6 flex flex-wrap items-center justify-center gap-2.5"
            >
              <a
                href="#projects"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('projects')?.scrollIntoView({
                    behavior: shouldAnimate ? 'smooth' : 'auto',
                    block: 'start',
                  });
                }}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#2861B8] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_6px_22px_rgba(40,97,184,0.45)] whitespace-nowrap"
              >
                <Rocket className="w-3.5 h-3.5" aria-hidden="true" />
                <span>View Projects</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <a
                href={resumeHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 dark:border-[#3979E8]/45 bg-white/85 dark:bg-[#050e21]/85 px-5 py-2.5 text-sm font-semibold text-slate-900 dark:text-white whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Resume</span>
              </a>
            </motion.div>

            <motion.div {...textAnim(0.44)} className="mt-4 flex items-center justify-center gap-3">
              <a
                href={githubHref}
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub profile"
                className="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-slate-300/80 dark:border-white/15 bg-white/85 dark:bg-[#0a1224]/85 text-slate-700 dark:text-white"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href={linkedinHref}
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn profile"
                className="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-slate-300/80 dark:border-white/15 bg-white/85 dark:bg-[#0a1224]/85 text-slate-700 dark:text-white"
              >
                <Linkedin className="w-4 h-4" />
              </a>
            </motion.div>
          </div>

          <div className="relative mt-4 flex items-end justify-center w-full">
            <Portrait
              imageUrl={profile.profileImageUrl}
              name="Vinay Kumar"
              animate={shouldAnimate}
              variant="mobile"
            />
          </div>
        </div>
      </section>

      {/* Preserved About Me Editorial Band (below the fold) */}
      <section id="about" className="border-t border-line bg-surface/60">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-16 lg:py-24">
          <SectionReveal sectionKey="about">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              <div className="lg:col-span-4">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                  About Me
                </h2>
                <p className="mt-2 text-sm text-subtle">
                  {[profile.aboutSubtitle ?? 'Computer Science & Engineering', profile.location]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <div className="lg:col-span-8 space-y-4 text-base text-muted leading-relaxed max-w-[68ch]">
                <p className="text-ink font-medium">{profile.aboutMe}</p>
                <p>{profile.detailedBio}</p>
              </div>
            </div>
          </SectionReveal>
        </div>
      </section>
    </>
  );
}
