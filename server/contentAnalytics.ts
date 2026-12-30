import type {
  LearningAnalytics,
  LearningEntry,
  LearningHeatmapDay,
  LearningPeriodSummary,
  LearningTechProgress,
  RoadmapItem,
} from '../src/types/portfolio.ts';

export function slugifyText(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || `post-${Date.now()}`;
}

export function calculateReadingTimeMinutes(markdown: string): number {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/[#>*_~\-[\]()]/g, ' ');
  const words = plain.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function isoDateOnly(input: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(input)) return input;
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
}

function diffDaysUtc(laterIso: string, earlierIso: string): number {
  const a = Date.parse(`${laterIso}T00:00:00Z`);
  const b = Date.parse(`${earlierIso}T00:00:00Z`);
  return Math.round((a - b) / 86_400_000);
}

/**
 * Computes real learning analytics exclusively from stored database records.
 * Never fabricates entries or assumes every calendar day has an entry.
 */
export function computeLearningAnalytics(
  entries: LearningEntry[],
  roadmapItems: RoadmapItem[]
): LearningAnalytics {
  const publishedEntries = entries.filter((e) => e.published);
  const publishedRoadmap = roadmapItems.filter((r) => r.published);

  const byDate = new Map<string, LearningEntry[]>();
  for (const entry of publishedEntries) {
    const dateKey = isoDateOnly(entry.learningDate);
    if (!dateKey) continue;
    const list = byDate.get(dateKey) ?? [];
    list.push(entry);
    byDate.set(dateKey, list);
  }

  const sortedDatesAsc = Array.from(byDate.keys()).sort((a, b) => a.localeCompare(b));
  const totalDaysLogged = sortedDatesAsc.length;

  // Streaks calculated strictly from distinct logged calendar dates
  let longestStreak = 0;
  let running = 0;
  for (let i = 0; i < sortedDatesAsc.length; i += 1) {
    if (i === 0) {
      running = 1;
    } else if (diffDaysUtc(sortedDatesAsc[i], sortedDatesAsc[i - 1]) === 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
  }

  let currentStreak = 0;
  if (sortedDatesAsc.length > 0) {
    const todayIso = new Date().toISOString().slice(0, 10);
    const lastDate = sortedDatesAsc[sortedDatesAsc.length - 1];
    const gapFromToday = diffDaysUtc(todayIso, lastDate);
    if (gapFromToday <= 1 && gapFromToday >= 0) {
      currentStreak = 1;
      for (let i = sortedDatesAsc.length - 1; i > 0; i -= 1) {
        if (diffDaysUtc(sortedDatesAsc[i], sortedDatesAsc[i - 1]) === 1) {
          currentStreak += 1;
        } else {
          break;
        }
      }
    }
  }

  // Last 365 calendar days heatmap (zero-filled for empty days, populated strictly from DB)
  const heatmap: LearningHeatmapDay[] = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let i = 181; i >= 0; i -= 1) {
    const d = new Date(today.getTime() - i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    const list = byDate.get(key) ?? [];
    heatmap.push({
      date: key,
      count: list.length,
      titles: list.map((x) => x.title),
      dayNumbers: list.map((x) => x.dayNumber),
    });
  }

  // Technology-wise progress
  const techMap = new Map<string, { entries: number; completed: number; latestDate: string }>();
  for (const entry of publishedEntries) {
    const tech = entry.technology.trim() || 'General';
    const cur = techMap.get(tech) ?? { entries: 0, completed: 0, latestDate: '' };
    cur.entries += 1;
    if (entry.status === 'COMPLETED') cur.completed += 1;
    const d = isoDateOnly(entry.learningDate);
    if (d && d > cur.latestDate) cur.latestDate = d;
    techMap.set(tech, cur);
  }
  const technologyProgress: LearningTechProgress[] = Array.from(techMap.entries())
    .map(([technology, stats]) => ({
      technology,
      entriesCount: stats.entries,
      completedCount: stats.completed,
      completionRate: stats.entries > 0 ? Math.round((stats.completed / stats.entries) * 100) : 0,
      latestDate: stats.latestDate,
    }))
    .sort((a, b) => b.entriesCount - a.entriesCount);

  // Monthly & yearly summaries
  const monthMap = new Map<string, { entries: number; completed: number; techs: Set<string> }>();
  const yearMap = new Map<string, { entries: number; completed: number; techs: Set<string> }>();
  for (const entry of publishedEntries) {
    const d = isoDateOnly(entry.learningDate);
    if (!d) continue;
    const m = d.slice(0, 7);
    const y = d.slice(0, 4);
    const tech = entry.technology.trim() || 'General';

    const mc = monthMap.get(m) ?? { entries: 0, completed: 0, techs: new Set<string>() };
    mc.entries += 1;
    if (entry.status === 'COMPLETED') mc.completed += 1;
    mc.techs.add(tech);
    monthMap.set(m, mc);

    const yc = yearMap.get(y) ?? { entries: 0, completed: 0, techs: new Set<string>() };
    yc.entries += 1;
    if (entry.status === 'COMPLETED') yc.completed += 1;
    yc.techs.add(tech);
    yearMap.set(y, yc);
  }

  const monthlySummary: LearningPeriodSummary[] = Array.from(monthMap.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([period, s]) => ({
      period,
      entriesCount: s.entries,
      completedCount: s.completed,
      technologies: Array.from(s.techs),
    }));

  const yearlySummary: LearningPeriodSummary[] = Array.from(yearMap.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([period, s]) => ({
      period,
      entriesCount: s.entries,
      completedCount: s.completed,
      technologies: Array.from(s.techs),
    }));

  const completedEntries = publishedEntries.filter((e) => e.status === 'COMPLETED').length;
  const pendingEntries = publishedEntries.length - completedEntries;

  const completedRoadmapGoals = publishedRoadmap.filter((r) => r.status === 'COMPLETED').length;
  const pendingRoadmapGoals = publishedRoadmap.length - completedRoadmapGoals;

  const timeline = [...publishedEntries]
    .sort((a, b) => {
      const dateCmp = b.learningDate.localeCompare(a.learningDate);
      return dateCmp !== 0 ? dateCmp : b.dayNumber - a.dayNumber;
    })
    .slice(0, 20)
    .map((e) => ({
      id: e.id,
      dayNumber: e.dayNumber,
      learningDate: e.learningDate,
      title: e.title,
      technology: e.technology,
      status: e.status,
    }));

  return {
    totalDaysLogged,
    totalEntries: publishedEntries.length,
    completedEntries,
    pendingEntries,
    completedGoals: completedEntries + completedRoadmapGoals,
    pendingGoals: pendingEntries + pendingRoadmapGoals,
    currentStreak,
    longestStreak,
    heatmap,
    technologyProgress,
    monthlySummary,
    yearlySummary,
    timeline,
  };
}
