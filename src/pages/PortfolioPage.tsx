import { useEffect, useState } from 'react';
import { publicApi } from '../api/portfolioApi';
import { BlogSection } from '../components/blog/BlogSection';
import { ScrollProgressBar } from '../components/common/MotionPrimitives';
import { CredentialsSection } from '../components/credentials/CredentialsSection';
import { EducationSection } from '../components/education/EducationSection';
import { EngineeringShowcase } from '../components/engineering/EngineeringShowcase';
import { ExperienceSection } from '../components/experience/ExperienceSection';
import { GithubActivitySection } from '../components/github/GithubActivitySection';
import { HeroSection } from '../components/hero/HeroSection';
import { LearningJourneySection } from '../components/learning/LearningJourneySection';
import { LeetCodeSection } from '../components/leetcode/LeetCodeSection';
import { Navbar } from '../components/navigation/Navbar';
import { ProjectsSection } from '../components/projects/ProjectsSection';
import { ResumeContactFooter } from '../components/resume/ResumeContactFooter';
import { SkillsRoadmapSection } from '../components/roadmap/SkillsRoadmapSection';
import { SkillsSection } from '../components/skills/SkillsSection';
import { DeveloperUpdatesSection } from '../components/updates/DeveloperUpdatesSection';
import { AnimationProvider, useAnimationSettings } from '../contexts/AnimationContext';
import { DEFAULT_PORTFOLIO } from '../data/defaultPortfolio';
import type { PortfolioPayload } from '../types/portfolio';

function isValidPortfolioPayload(value: unknown): value is PortfolioPayload {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<PortfolioPayload>;
  return Boolean(
    candidate.profile &&
      typeof candidate.profile.fullName === 'string' &&
      candidate.settings &&
      Array.isArray(candidate.skills) &&
      Array.isArray(candidate.projects)
  );
}

const RETRY_DELAYS_MS = [400, 1000];

async function fetchPortfolioWithRetry(): Promise<PortfolioPayload> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    try {
      const payload = await publicApi.getPortfolio();
      if (!isValidPortfolioPayload(payload)) {
        throw new Error('Portfolio API returned non-JSON content.');
      }
      return payload;
    } catch (err) {
      lastError = err;
      if (attempt < RETRY_DELAYS_MS.length) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
      }
    }
  }
  throw lastError;
}

function PortfolioInner() {
  const [data, setData] = useState<PortfolioPayload>(DEFAULT_PORTFOLIO);
  const { setSettings } = useAnimationSettings();

  useEffect(() => {
    let mounted = true;
    fetchPortfolioWithRetry()
      .then((payload) => {
        if (!mounted) return;
        setData(payload);
        if (payload.animationSettings) {
          setSettings(payload.animationSettings);
        }
        if (payload.settings?.siteTitle) {
          document.title = payload.settings.siteTitle;
        }
      })
      .catch(() => {
        // Keep rendering verified default portfolio snapshot seamlessly if API is offline or static-hosted
      });
    return () => {
      mounted = false;
    };
  }, [setSettings]);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <ScrollProgressBar />
      <Navbar profile={data.profile} />
      <main className="portfolio-main">
        <HeroSection profile={data.profile} />
        <SkillsSection skills={data.skills} softSkills={data.softSkills} />
        <ProjectsSection projects={data.projects} />
        <ExperienceSection experiences={data.experiences} />
        <EducationSection education={data.education} />
        <CredentialsSection
          certifications={data.certifications}
          achievements={data.achievements}
        />
        {data.settings.showGithubActivity && (
          <GithubActivitySection githubUrl={data.profile.githubUrl} />
        )}
        {data.leetcodeProfile && <LeetCodeSection profile={data.leetcodeProfile} />}
        {data.settings.showEngineeringShowcase && <EngineeringShowcase />}
        <BlogSection />
        <LearningJourneySection />
        <SkillsRoadmapSection />
        <DeveloperUpdatesSection />
        <ResumeContactFooter profile={data.profile} settings={data.settings} />
      </main>
    </div>
  );
}

export function PortfolioPage() {
  return (
    <AnimationProvider initialSettings={DEFAULT_PORTFOLIO.animationSettings}>
      <PortfolioInner />
    </AnimationProvider>
  );
}
