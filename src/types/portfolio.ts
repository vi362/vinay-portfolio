export type PublishStatus = 'PUBLISHED' | 'DRAFT';

export interface PersonalInfo {
  id: string;
  fullName: string;
  professionalTitle: string;
  stackHeadline: string;
  heroHeadline: string;
  shortIntro: string;
  aboutSubtitle?: string;
  aboutMe: string;
  detailedBio: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  profileImageUrl: string;
  coverImageUrl: string;
  availabilityStatus: string;
  resumeUrl: string;
  resumeUpdatedAt: string;
  updatedAt: string;
}

export interface ResumeRecord {
  id: string;
  title: string;
  fileUrl: string;
  sourceType: 'UPLOAD' | 'EXTERNAL_LINK';
  fileName: string;
  fileSizeBytes: number;
  uploadDate: string;
  isActive: boolean;
  published: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type ExperienceType = 'INTERNSHIP' | 'LEADERSHIP' | 'FULL_TIME' | 'PART_TIME' | 'FREELANCE';

export interface ExperienceItem {
  id: string;
  jobTitle: string;
  companyName: string;
  companyLogoUrl: string;
  employmentType: ExperienceType;
  location: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
  responsibilities: string[];
  technologies: string[];
  companyWebsite: string;
  displayOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EducationItem {
  id: string;
  degree: string;
  specialization: string;
  institution: string;
  institutionLogoUrl: string;
  location: string;
  startYear: string;
  graduationYear: string;
  status: string;
  scoreLabel: string;
  description: string;
  coursework: string[];
  achievements: string[];
  documentUrl: string;
  displayOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ProjectCategory =
  | 'Java'
  | 'Spring Boot'
  | 'Backend'
  | 'Microservices'
  | 'AI / ML'
  | 'Python'
  | 'Full Stack';

export interface ProjectItem {
  id: string;
  title: string;
  shortDescription: string;
  detailedDescription: string;
  problemStatement: string;
  solutionSummary: string;
  architectureOverview: string;
  technicalImplementation: string;
  challengesAndSolutions: string;
  myContribution: string;
  keyFeatures: string[];
  technologies: string[];
  thumbnailUrl: string;
  galleryUrls: string[];
  category: ProjectCategory;
  projectType: 'Personal Project' | 'Academic Project' | 'Architecture Study' | 'Internship Project';
  githubUrl: string;
  liveDemoUrl: string;
  documentationUrl: string;
  startDate: string;
  completionDate: string;
  featured: boolean;
  isEditablePlaceholder: boolean;
  displayOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SkillCategory =
  | 'Languages'
  | 'Fundamentals'
  | 'Java & Spring Core'
  | 'Backend Development'
  | 'Spring AI & Generative AI'
  | 'AI & Machine Learning'
  | 'Deep Learning & Computer Vision'
  | 'Persistence & Databases'
  | 'API Development & Documentation'
  | 'Security'
  | 'Messaging'
  | 'Testing'
  | 'Architecture & System Design'
  | 'Cloud & DevOps'
  | 'Tools'
  | 'Other Technical Skills';

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategory;
  iconKey: string;
  description: string;
  stage: 'Implemented' | 'Studied' | 'Learning';
  featured: boolean;
  displayOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SoftSkillItem {
  id: string;
  name: string;
  iconKey: string;
  description: string;
  displayOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CertificationItem {
  id: string;
  title: string;
  issuingOrganization: string;
  issuerLogoUrl: string;
  issueDate: string;
  expirationDate: string;
  credentialId: string;
  credentialUrl: string;
  fileUrl: string;
  description: string;
  relatedSkills: string[];
  displayOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AchievementItem {
  id: string;
  title: string;
  organization: string;
  category: string;
  achievementDate: string;
  description: string;
  imageUrl: string;
  documentUrl: string;
  featured: boolean;
  displayOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SocialLinkItem {
  id: string;
  platform: string;
  label: string;
  url: string;
  iconKey: string;
  displayOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WebsiteSettings {
  id: string;
  siteTitle: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  footerTagline: string;
  copyrightText: string;
  contactFormEnabled: boolean;
  showGithubActivity: boolean;
  showEngineeringShowcase: boolean;
  githubUsername: string;
  maintenanceNote: string;
  updatedAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface FileMetadata {
  id: string;
  originalName: string;
  storedName: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  category: 'profile' | 'cover' | 'resume' | 'project' | 'certificate' | 'achievement' | 'general';
  createdAt: string;
}

export type LeetCodeSyncStatus = 'NEVER' | 'SUCCESS' | 'PARTIAL' | 'FAILED';
export type LeetCodeSyncTrigger = 'MANUAL' | 'SCHEDULED';

export interface LeetCodeSyncLog {
  id: string;
  profileId: string;
  triggerType: LeetCodeSyncTrigger;
  status: 'SUCCESS' | 'PARTIAL' | 'FAILED' | 'SKIPPED';
  message: string;
  errorDetails: string | null;
  totalSolvedSnapshot: number | null;
  contestRatingSnapshot: number | null;
  globalRankingSnapshot: number | null;
  durationMs: number | null;
  syncedAt: string;
}

export interface LeetCodeProfile {
  id: string;
  username: string;
  profileUrl: string;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  contestRating: number | null;
  globalRanking: number | null;
  topPercentage: number | null;
  attendedContests: number;
  maxStreak: number;
  activeDays: number;
  reputation: number;
  enabled: boolean;
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
  lastSyncedAt: string | null;
  lastSyncStatus: LeetCodeSyncStatus;
  lastSyncError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicLeetCodeProfile {
  username: string;
  profileUrl: string;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  contestRating: number | null;
  globalRanking: number | null;
  topPercentage: number | null;
  attendedContests: number;
  maxStreak: number;
  activeDays: number;
  reputation: number;
  lastSyncedAt: string | null;
  updatedAt: string;
}

export interface LeetCodeAdminResponse {
  profile: LeetCodeProfile;
  syncHistory: LeetCodeSyncLog[];
}

export type AnimationPreset = 'MINIMAL' | 'PROFESSIONAL' | 'DYNAMIC' | 'CUSTOM';

export type AnimationType =
  | 'none'
  | 'fade-in'
  | 'fade-up'
  | 'fade-down'
  | 'fade-left'
  | 'fade-right'
  | 'scale-in'
  | 'stagger-reveal'
  | 'slide-reveal';

export type AnimationTrigger = 'viewport' | 'load';
export type AnimationIntensity = 'subtle' | 'balanced' | 'expressive';

export type AnimationSectionKey =
  | 'hero'
  | 'about'
  | 'skills'
  | 'projects'
  | 'experience'
  | 'education'
  | 'leetcode'
  | 'certificates'
  | 'contact'
  | 'footer';

export interface GlobalAnimationSettings {
  enabled: boolean;
  entrance: boolean;
  scroll: boolean;
  hover: boolean;
  pageTransitions: boolean;
  countUp: boolean;
  charts: boolean;
  navigation: boolean;
  images: boolean;
}

export interface SectionAnimationConfig {
  enabled: boolean;
  animationType: AnimationType;
  duration: number;
  delay: number;
  stagger: number;
  trigger: AnimationTrigger;
  intensity: AnimationIntensity;
}

export interface AnimationSettings {
  id: string;
  preset: AnimationPreset;
  global: GlobalAnimationSettings;
  sections: Record<AnimationSectionKey, SectionAnimationConfig>;
  updatedAt: string;
}

export interface PortfolioPayload {
  profile: PersonalInfo;
  activeResume: ResumeRecord | null;
  experiences: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  skills: SkillItem[];
  softSkills: SoftSkillItem[];
  certifications: CertificationItem[];
  achievements: AchievementItem[];
  socialLinks: SocialLinkItem[];
  leetcodeProfile?: PublicLeetCodeProfile | null;
  animationSettings?: AnimationSettings;
  settings: WebsiteSettings;
}

export interface DashboardStats {
  totals: {
    projects: number;
    experiences: number;
    education: number;
    certifications: number;
    achievements: number;
    skills: number;
    softSkills: number;
    socialLinks: number;
    resumes: number;
    messages: number;
    unreadMessages: number;
  };
  publishedCount: number;
  draftCount: number;
  recentUpdates: Array<{
    id: string;
    module: string;
    title: string;
    status: PublishStatus;
    updatedAt: string;
  }>;
}

export interface GithubRepo {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  updated_at: string;
  topics: string[];
  fork: boolean;
}

export interface GithubActivityResponse {
  available: boolean;
  source: 'live' | 'fallback';
  message?: string;
  profile: {
    login: string;
    html_url: string;
    name: string | null;
    bio: string | null;
    avatar_url: string | null;
    public_repos: number;
    followers: number;
    following: number;
    location: string | null;
  } | null;
  repos: GithubRepo[];
  fetchedAt: string;
}

// ---------- Blog, Learning Journey & Developer Activity ----------

export type BlogStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  category: string;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  status: BlogStatus;
  featured: boolean;
  publishedAt: string | null;
  readingTimeMinutes: number;
  createdAt: string;
  updatedAt: string;
}

export type LearningStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED';

export interface LearningResourceLink {
  label: string;
  url: string;
}

export interface LearningEntry {
  id: string;
  dayNumber: number;
  learningDate: string;
  title: string;
  technology: string;
  topics: string[];
  notes: string;
  codeExample: string;
  codeLanguage: string;
  whatILearned: string;
  challenges: string;
  resources: LearningResourceLink[];
  attachments: string[];
  status: LearningStatus;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LearningHeatmapDay {
  date: string;
  count: number;
  titles: string[];
  dayNumbers: number[];
}

export interface LearningTechProgress {
  technology: string;
  entriesCount: number;
  completedCount: number;
  completionRate: number;
  latestDate: string;
}

export interface LearningPeriodSummary {
  period: string;
  entriesCount: number;
  completedCount: number;
  technologies: string[];
}

export interface LearningAnalytics {
  totalDaysLogged: number;
  totalEntries: number;
  completedEntries: number;
  pendingEntries: number;
  completedGoals: number;
  pendingGoals: number;
  currentStreak: number;
  longestStreak: number;
  heatmap: LearningHeatmapDay[];
  technologyProgress: LearningTechProgress[];
  monthlySummary: LearningPeriodSummary[];
  yearlySummary: LearningPeriodSummary[];
  timeline: Array<{
    id: string;
    dayNumber: number;
    learningDate: string;
    title: string;
    technology: string;
    status: LearningStatus;
  }>;
}

export type RoadmapStatus = 'PLANNED' | 'CURRENTLY_LEARNING' | 'COMPLETED';

export interface RoadmapMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface RoadmapItem {
  id: string;
  technology: string;
  category: string;
  status: RoadmapStatus;
  progress: number;
  goal: string;
  milestones: RoadmapMilestone[];
  targetDate: string;
  displayOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DeveloperUpdateCategory =
  | 'PROJECT_UPDATE'
  | 'ACHIEVEMENT'
  | 'CERTIFICATION'
  | 'CODING_MILESTONE'
  | 'TECHNICAL_DISCOVERY'
  | 'GENERAL';

export interface DeveloperUpdate {
  id: string;
  title: string;
  category: DeveloperUpdateCategory;
  summary: string;
  updateDate: string;
  imageUrl: string;
  externalUrl: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  categories?: string[];
  tags?: string[];
  technologies?: string[];
}

export interface CareerPilotSettings {
  id: string;
  enabled: boolean;
  showInMenuBar: boolean;
  allowDirectAccess: boolean;
  openInNewTab: boolean;
  maintenanceMode: boolean;
  scheduledStart: string;
  scheduledEnd: string;
  disabledMessage: string;
  maintenanceMessage: string;
  applicationUrl: string;
  updatedAt: string;
}

export interface CareerPilotPublicStatus {
  enabled: boolean;
  showInMenuBar: boolean;
  allowDirectAccess: boolean;
  openInNewTab: boolean;
  maintenanceMode: boolean;
  scheduledStart: string;
  scheduledEnd: string;
  disabledMessage: string;
  maintenanceMessage: string;
  applicationUrl: string;
  canAccess: boolean;
  blockReason: 'NONE' | 'DISABLED' | 'MAINTENANCE' | 'DIRECT_ACCESS_DISABLED' | 'SCHEDULED_OFFLINE';
}

export interface CareerPilotHealthStatus {
  status: 'HEALTHY' | 'MAINTENANCE' | 'DISABLED' | 'SCHEDULED_OFFLINE';
  backendReachable: boolean;
  targetType: 'INTERNAL' | 'EXTERNAL';
  applicationUrl: string;
  uptimeSec: number;
  lastCheckedAt: string;
}
