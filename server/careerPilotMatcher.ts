import type {
  CPJob,
  CPJobMatchResult,
  CPScheduleFrequency,
  CPUserProfile,
} from '../src/types/careerpilot.ts';

// Dictionary of common industry skill tokens for deterministic extraction (role-agnostic)
const KNOWN_SKILLS = [
  'Java', 'Spring Boot', 'Spring Security', 'Microservices', 'REST API', 'GraphQL', 'Hibernate', 'JPA',
  'Python', 'Django', 'FastAPI', 'Flask', 'TypeScript', 'JavaScript', 'React', 'Next.js', 'Vue', 'Angular',
  'Node.js', 'Express', 'Go', 'Rust', 'C++', 'C#', '.NET', 'Kotlin', 'Swift', 'Ruby', 'PHP', 'SQL',
  'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Elasticsearch', 'Kafka', 'RabbitMQ', 'Docker', 'Kubernetes',
  'Terraform', 'AWS', 'GCP', 'Azure', 'CI/CD', 'Git', 'GitHub Actions', 'Jenkins', 'Linux', 'Nginx',
  'Tailwind CSS', 'HTML', 'CSS', 'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch', 'NLP',
  'Pandas', 'NumPy', 'Tableau', 'Power BI', 'Figma', 'Product Management', 'Agile', 'Scrum', 'Jira',
  'System Design', 'Data Structures', 'Algorithms', 'Unit Testing', 'JUnit', 'Playwright', 'Selenium',
  'Excel', 'Accounting', 'SEO', 'Marketing', 'Sales', 'CRM', 'Salesforce', 'SAP', 'Spark', 'Airflow',
];

function norm(s: string): string {
  return s.trim().toLowerCase();
}

export function extractSkillsFromText(text: string): string[] {
  if (!text) return [];
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    if (regex.test(lower)) {
      found.push(skill);
    }
  }
  return Array.from(new Set(found));
}

export function computeJobMatch(
  job: Pick<
    CPJob,
    | 'title'
    | 'location'
    | 'workMode'
    | 'experienceMinYears'
    | 'experienceMaxYears'
    | 'salaryMin'
    | 'salaryMax'
    | 'requiredSkills'
    | 'preferredSkills'
    | 'description'
  >,
  profile: CPUserProfile
): CPJobMatchResult {
  const userSkillMap = new Map<string, string>();
  for (const s of profile.skills || []) {
    if (s.trim()) userSkillMap.set(norm(s), s.trim());
  }

  const jobSkills = Array.from(
    new Set([...(job.requiredSkills || []), ...(job.preferredSkills || [])].filter(Boolean))
  );
  const extracted = jobSkills.length > 0 ? jobSkills : extractSkillsFromText(job.description);

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  for (const skill of extracted) {
    if (userSkillMap.has(norm(skill))) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  // Component scores (weighted to 100)
  const skillScore =
    extracted.length === 0
      ? userSkillMap.size > 0
        ? 25
        : 15
      : Math.round((matchedSkills.length / extracted.length) * 50);

  const roleTitleLower = job.title.toLowerCase();
  const preferredRoles = (profile.preferredRoles || []).map(norm).filter(Boolean);
  const roleMatch =
    preferredRoles.length === 0
      ? false
      : preferredRoles.some(
          (r) =>
            roleTitleLower.includes(r) ||
            r.split(/\s+/).some((tok) => tok.length > 2 && roleTitleLower.includes(tok))
        );
  const roleScore = preferredRoles.length === 0 ? 10 : roleMatch ? 20 : 4;

  const jobLocLower = (job.location || '').toLowerCase();
  const userLocs = (profile.locations || []).map(norm).filter(Boolean);
  const locationMatch =
    job.workMode === 'REMOTE' ||
    userLocs.length === 0 ||
    userLocs.some((loc) => jobLocLower.includes(loc) || loc.includes(jobLocLower));
  const locScore = locationMatch ? 12 : 3;

  const workModeMatch =
    profile.workMode === 'ANY' || job.workMode === 'ANY' || job.workMode === profile.workMode;
  const workModeScore = workModeMatch ? 8 : 2;

  const expYears = Number(profile.experienceYears) || 0;
  const expMin = job.experienceMinYears ?? 0;
  const expMax = job.experienceMaxYears ?? 99;
  const experienceMatch = expYears >= expMin && expYears <= expMax;
  const expScore = experienceMatch ? 10 : expYears < expMin ? Math.max(0, 10 - (expMin - expYears) * 3) : 6;

  let salaryMatch: boolean | null = null;
  if (profile.expectedSalaryMin !== null && job.salaryMax !== null) {
    salaryMatch = job.salaryMax >= profile.expectedSalaryMin;
  }

  const score = Math.min(100, Math.max(0, skillScore + roleScore + locScore + workModeScore + expScore));

  const explanation: string[] = [];
  if (extracted.length > 0) {
    explanation.push(`Matched ${matchedSkills.length} of ${extracted.length} extracted job skills.`);
  } else {
    explanation.push('No structured skills detected in this listing — add skills manually for tighter scoring.');
  }
  if (preferredRoles.length > 0) {
    explanation.push(roleMatch ? 'Title aligns with your preferred target roles.' : 'Title does not directly match your preferred roles yet.');
  }
  if (locationMatch) {
    explanation.push(job.workMode === 'REMOTE' ? 'Remote role matches any location preference.' : 'Location fits your configured preferences.');
  } else {
    explanation.push('Location differs from your preferred regions.');
  }
  if (experienceMatch) {
    explanation.push(`Experience (${expYears} yrs) fits the stated range.`);
  } else if (expYears < expMin) {
    explanation.push(`Role requests around ${expMin}+ years (your profile lists ${expYears} yrs).`);
  }
  if (salaryMatch === false) {
    explanation.push('Listed salary ceiling is below your expected minimum.');
  } else if (salaryMatch === true) {
    explanation.push('Listed salary overlaps your target range.');
  }

  return {
    score,
    matchedSkills,
    missingSkills,
    roleMatch,
    locationMatch,
    workModeMatch,
    experienceMatch,
    salaryMatch,
    explanation,
  };
}

export function analyzeAtsKeywords(
  resumeText: string,
  targetText: string
): { score: number; matched: string[]; missing: string[] } {
  const targetSkills = extractSkillsFromText(targetText);
  const resumeLower = (resumeText || '').toLowerCase();
  if (targetSkills.length === 0) {
    return { score: resumeText.trim().length > 100 ? 60 : 0, matched: [], missing: [] };
  }
  const matched: string[] = [];
  const missing: string[] = [];
  for (const sk of targetSkills) {
    const escaped = sk.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(resumeLower)) {
      matched.push(sk);
    } else {
      missing.push(sk);
    }
  }
  const score = Math.round((matched.length / targetSkills.length) * 100);
  return { score, matched, missing };
}

export function extractTextFromBuffer(buffer: Buffer, mimeType: string, originalName: string): string {
  const lower = originalName.toLowerCase();
  if (mimeType.startsWith('text/') || lower.endsWith('.txt') || lower.endsWith('.md')) {
    return buffer.toString('utf8').slice(0, 60000).trim();
  }
  // Best-effort plain ASCII extraction for PDF/DOCX without native dependencies; user can always edit/paste
  const raw = buffer.toString('latin1');
  const printable = raw
    .replace(/[^\x20-\x7E\r\n]/g, ' ')
    .replace(/\s{3,}/g, ' ')
    .trim();
  if (printable.length > 80) {
    // Prefer readable text lines matching words rather than binary header noise
    const words = printable.match(/[A-Za-z][A-Za-z0-9+#._-]{2,}/g) || [];
    return words.slice(0, 1200).join(' ');
  }
  return '';
}

export function frequencyToMinutes(freq: CPScheduleFrequency, customMinutes = 60): number {
  switch (freq) {
    case '15m':
      return 15;
    case '30m':
      return 30;
    case '1h':
      return 60;
    case '3h':
      return 180;
    case '6h':
      return 360;
    case '12h':
      return 720;
    case '24h':
      return 1440;
    case '7d':
      return 10080;
    case 'custom':
    default:
      return Math.min(43200, Math.max(15, Math.round(customMinutes || 60)));
  }
}

export function computeNextRunIso(freq: CPScheduleFrequency, customMinutes = 60): string {
  const mins = frequencyToMinutes(freq, customMinutes);
  return new Date(Date.now() + mins * 60 * 1000).toISOString();
}
