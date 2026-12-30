import type {
  AchievementItem,
  AnimationSettings,
  BlogPost,
  CareerPilotSettings,
  CertificationItem,
  ContactMessage,
  DeveloperUpdate,
  EducationItem,
  ExperienceItem,
  FileMetadata,
  LearningEntry,
  LeetCodeProfile,
  LeetCodeSyncLog,
  PersonalInfo,
  ProjectItem,
  ResumeRecord,
  RoadmapItem,
  SkillItem,
  SoftSkillItem,
  SocialLinkItem,
  WebsiteSettings,
} from '../src/types/portfolio.ts';
import { DEFAULT_ANIMATION_SETTINGS } from '../src/data/animationDefaults.ts';
import { buildSkillsSeed } from '../src/data/skillsCatalog.ts';

export interface AdminUserRecord {
  id: string;
  email: string;
  displayName: string;
  role: 'ADMIN';
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface RefreshTokenRecord {
  tokenId: string;
  userId: string;
  expiresAt: string;
  revoked: boolean;
  createdAt: string;
}

export interface PortfolioDatabase {
  adminUsers: AdminUserRecord[];
  refreshTokens: RefreshTokenRecord[];
  profile: PersonalInfo;
  resumes: ResumeRecord[];
  experiences: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  skills: SkillItem[];
  softSkills: SoftSkillItem[];
  certifications: CertificationItem[];
  achievements: AchievementItem[];
  socialLinks: SocialLinkItem[];
  leetcodeProfile: LeetCodeProfile;
  leetcodeSyncLogs: LeetCodeSyncLog[];
  animationSettings: AnimationSettings;
  blogs: BlogPost[];
  learningEntries: LearningEntry[];
  roadmapItems: RoadmapItem[];
  developerUpdates: DeveloperUpdate[];
  careerPilotSettings: CareerPilotSettings;
  settings: WebsiteSettings;
  messages: ContactMessage[];
  files: FileMetadata[];
}

const now = new Date().toISOString();

export const INITIAL_DB: PortfolioDatabase = {
  adminUsers: [],
  refreshTokens: [],
  profile: {
    id: 'profile-primary',
    fullName: 'Vinay Kumar Mahto',
    professionalTitle: 'Java Backend Developer',
    stackHeadline:
      'Java | Spring Boot | REST APIs | Microservices | Spring Security | Kafka | Redis | MySQL | MongoDB | AWS | Docker | CI/CD',
    heroHeadline: 'Building Scalable Backend Systems with Java.',
    shortIntro:
      'Building scalable backend applications and solving real-world problems through software engineering.',
    aboutSubtitle: 'Computer Science & Engineering',
    aboutMe:
      'I am a Computer Science and Engineering graduate with a strong focus on Java Backend Development. My work centers on building reliable server-side applications, designing clean RESTful APIs, working with relational and document databases, and studying scalable software architectures.',
    detailedBio:
      'With a foundation in Core Java, Object-Oriented Programming, Spring Boot, Spring Security, and database systems, I focus on engineering maintainable backend services with thoughtful validation, clear error handling, and production-minded reliability. Through internships, university leadership, and ongoing backend engineering practice, I continue expanding my practical experience across microservices, caching, messaging, observability, and cloud deployment.',
    email: 'kvinay7221@gmail.com',
    phone: '9065934001',
    location: 'Bengaluru, Karnataka, India',
    linkedinUrl: 'https://www.linkedin.com/in/vinay-kumar-546a35253/',
    githubUrl: 'https://github.com/vi362',
    portfolioUrl: '',
    profileImageUrl: '/assets/aistudio/vnuuu_b04692e0.png',
    coverImageUrl: '',
    availabilityStatus: 'Open to Opportunities',
    resumeUrl: 'https://drive.google.com/file/d/1XL2ZQqJ98hfoAc31ZLaTUi_uqLOcIf_Z/view?usp=sharing',
    resumeUpdatedAt: '2026-04-01',
    updatedAt: now,
  },
  resumes: [
    {
      id: 'resume-gdrive-1',
      title: 'Vinay Kumar — Java Backend Developer Resume',
      fileUrl: 'https://drive.google.com/file/d/1XL2ZQqJ98hfoAc31ZLaTUi_uqLOcIf_Z/view?usp=sharing',
      sourceType: 'EXTERNAL_LINK',
      fileName: 'Vinay_Kumar_Resume.pdf',
      fileSizeBytes: 0,
      uploadDate: '2026-04-01',
      isActive: true,
      published: true,
      notes: 'Primary Google Drive resume link configured from verified profile.',
      createdAt: now,
      updatedAt: now,
    },
  ],
  experiences: [
    {
      id: 'exp-caies',
      jobTitle: 'Data Science Intern',
      companyName: 'CAIES Foundation',
      companyLogoUrl: '',
      employmentType: 'INTERNSHIP',
      location: 'Remote / Edit in Admin',
      startDate: 'Dates editable in Admin',
      endDate: '',
      isCurrent: false,
      description:
        'Internship focused on foundational data science workflows, structured data analysis, and problem-solving. Update exact dates, project deliverables, and tools used via the Admin Control Panel.',
      responsibilities: [
        'Add verified internship responsibilities and key deliverables in Admin.',
        'Specify datasets, tools, and engineering methods actually applied.',
      ],
      technologies: ['Python', 'Data Analysis'],
      companyWebsite: '',
      displayOrder: 1,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'exp-bharat-intern',
      jobTitle: 'Data Science Intern',
      companyName: 'Bharat Intern',
      companyLogoUrl: '',
      employmentType: 'INTERNSHIP',
      location: 'Remote / Edit in Admin',
      startDate: 'Dates editable in Admin',
      endDate: '',
      isCurrent: false,
      description:
        'Virtual data science internship covering structured problem-solving and applied Python exercises. Update exact dates and verified project outcomes via the Admin Control Panel.',
      responsibilities: [
        'Document verified tasks completed during the internship in Admin.',
      ],
      technologies: ['Python'],
      companyWebsite: '',
      displayOrder: 2,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'exp-techfest-lead',
      jobTitle: 'Web Design and Development Wing Lead',
      companyName: 'Techfest, Usha Martin University',
      companyLogoUrl: '',
      employmentType: 'LEADERSHIP',
      location: 'Ranchi, Jharkhand, India',
      startDate: 'Dates editable in Admin',
      endDate: '',
      isCurrent: false,
      description:
        'Student technical leadership role leading the Web Design and Development Wing for the university Techfest. Coordinate team collaboration, web deliverables, and event execution details.',
      responsibilities: [
        'Led web wing coordination and student team collaboration for Techfest.',
        'Update exact timeline and specific site outcomes via the Admin Control Panel.',
      ],
      technologies: ['Web Development', 'Leadership', 'Team Collaboration'],
      companyWebsite: '',
      displayOrder: 3,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
  ],
  education: [
    {
      id: 'edu-btech',
      degree: 'Bachelor of Technology (B.Tech)',
      specialization: 'Computer Science and Engineering',
      institution: 'Usha Martin University',
      institutionLogoUrl: '',
      location: 'Ranchi, Jharkhand, India',
      startYear: '2022',
      graduationYear: '2026',
      status: 'Graduated',
      scoreLabel: 'CGPA: 8.47',
      description:
        'Undergraduate degree in Computer Science and Engineering covering Object-Oriented Programming, Data Structures and Algorithms, DBMS, Operating Systems, and Computer Networks.',
      coursework: [
        'Object-Oriented Programming',
        'Data Structures & Algorithms',
        'Database Management Systems',
        'Operating Systems',
        'Computer Networks',
      ],
      achievements: [],
      documentUrl: '',
      displayOrder: 1,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'edu-xii',
      degree: 'Intermediate (Class XII)',
      specialization: 'Senior Secondary Education',
      institution: 'Tender Heart Senior Secondary School',
      institutionLogoUrl: '',
      location: 'Ranchi, Jharkhand, India',
      startYear: '2020',
      graduationYear: '2022',
      status: 'Completed',
      scoreLabel: '',
      description: 'Completed Class XII senior secondary schooling.',
      coursework: [],
      achievements: [],
      documentUrl: '',
      displayOrder: 2,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'edu-x',
      degree: 'Matriculation (Class X)',
      specialization: 'Secondary Education',
      institution: 'Montfort Senior Secondary School',
      institutionLogoUrl: '',
      location: 'Gumla, Jharkhand, India',
      startYear: '2014',
      graduationYear: '2020',
      status: 'Completed',
      scoreLabel: '',
      description: 'Completed Class X secondary schooling.',
      coursework: [],
      achievements: [],
      documentUrl: '',
      displayOrder: 3,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
  ],
  projects: [
    {
      id: 'proj-portfolio-cms',
      title: 'Dynamic Portfolio & Admin Control Panel',
      shortDescription:
        'Database-driven personal portfolio architecture pairing public read-only APIs with a protected owner Admin Control Panel, JWT authentication, and media management.',
      detailedDescription:
        'Designed to replace hardcoded portfolio content with a structured REST API backend, normalized relational schema blueprint (MySQL 8 / Flyway), role-protected Admin CRUD workflows, and validated image/PDF upload pipelines.',
      problemStatement:
        'Static portfolios require editing source code and redeploying for every resume update, new project entry, or certificate addition.',
      solutionSummary:
        'Decoupled public read endpoints from JWT-protected admin mutation endpoints with a dedicated /admin console for live content publishing, draft staging, and resume versioning.',
      architectureOverview:
        'React + TypeScript SPA -> Axios API layer -> Express REST API (plus Flyway MySQL 8 schema ready for Spring Boot 3) -> Role-protected JWT middleware -> Persistent store & media storage.',
      technicalImplementation:
        'Implements scrypt password hashing, HMAC-SHA256 JWT access and refresh token rotation, login rate limiting, request payload validation, MIME/size-checked uploads, and clean separation of published vs. draft content.',
      challengesAndSolutions:
        'Balancing instant public portfolio load performance with owner-only edit security by separating aggregated public read responses from authenticated administrative routes and never embedding credentials in client code.',
      myContribution: 'End-to-end architecture, REST API design, schema modeling, and Admin UI.',
      keyFeatures: [
        'Public read-only portfolio endpoints returning only published records',
        'Single-owner Admin Control Panel with full CRUD, drafts, and ordering',
        'Resume version manager with Google Drive preview and PDF upload support',
        'Normalized MySQL 8 Flyway migration blueprint included for Spring Boot',
      ],
      technologies: ['Java', 'Spring Boot', 'REST APIs', 'Spring Security', 'JWT', 'MySQL', 'React', 'TypeScript'],
      thumbnailUrl: '/src/assets/images/project_security_vault_1798369884705.jpg',
      galleryUrls: ['/src/assets/images/project_security_vault_1798369884705.jpg'],
      category: 'Spring Boot',
      projectType: 'Personal Project',
      githubUrl: 'https://github.com/vi362',
      liveDemoUrl: '',
      documentationUrl: '',
      startDate: '2026',
      completionDate: 'Ongoing',
      featured: true,
      isEditablePlaceholder: false,
      displayOrder: 1,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'proj-backend-blueprint',
      title: 'Java Microservices & Reliability Reference (Template)',
      shortDescription:
        'Editable project entry for showcasing a Java / Spring Boot backend or microservices repository. Replace title, links, and implementation notes from the Admin Panel.',
      detailedDescription:
        'Placeholder entry intended for Vinay Kumar to document a verified Java, Spring Boot, or Microservices repository from GitHub once ready, without fabricating unverified metrics or production claims.',
      problemStatement: 'Replace with the specific engineering problem solved by your repository.',
      solutionSummary: 'Replace with your verified backend implementation and API design.',
      architectureOverview:
        'Document actual controllers, service layers, persistence repositories, caching, and messaging boundaries implemented in your code.',
      technicalImplementation:
        'List verified Spring Boot modules, validation annotations, exception handlers, and database indexing decisions.',
      challengesAndSolutions: 'Record real debugging lessons, bottlenecks resolved, and trade-offs made.',
      myContribution: 'Update with your exact role and modules built.',
      keyFeatures: [
        'Editable placeholder — update details directly inside /admin -> Projects',
        'Connect directly to a verified GitHub repository URL',
      ],
      technologies: ['Java', 'Spring Boot', 'Microservices', 'MySQL', 'Redis', 'Kafka'],
      thumbnailUrl: '/src/assets/images/project_api_architecture_1798369884959.jpg',
      galleryUrls: ['/src/assets/images/project_api_architecture_1798369884959.jpg'],
      category: 'Microservices',
      projectType: 'Architecture Study',
      githubUrl: 'https://github.com/vi362',
      liveDemoUrl: '',
      documentationUrl: '',
      startDate: 'Editable',
      completionDate: '',
      featured: true,
      isEditablePlaceholder: true,
      displayOrder: 2,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
  ],
  skills: buildSkillsSeed(now),
  softSkills: [
    { id: 'ss-1', name: 'Problem-Solving', iconKey: 'compass', description: 'Breaking complex technical bugs and system requirements into manageable, verifiable steps.', displayOrder: 1, published: true, createdAt: now, updatedAt: now },
    { id: 'ss-2', name: 'Analytical Thinking', iconKey: 'search', description: 'Evaluating trade-offs in data models, API contracts, and runtime behavior systematically.', displayOrder: 2, published: true, createdAt: now, updatedAt: now },
    { id: 'ss-3', name: 'Communication', iconKey: 'message-square', description: 'Explaining technical decisions, blockers, and documentation clearly to teammates.', displayOrder: 3, published: true, createdAt: now, updatedAt: now },
    { id: 'ss-4', name: 'Team Collaboration', iconKey: 'users', description: 'Contributing effectively across code reviews, shared branches, and group deliverables.', displayOrder: 4, published: true, createdAt: now, updatedAt: now },
    { id: 'ss-5', name: 'Adaptability', iconKey: 'refresh-cw', description: 'Picking up unfamiliar backend tools, frameworks, and architectural patterns steadily.', displayOrder: 5, published: true, createdAt: now, updatedAt: now },
    { id: 'ss-6', name: 'Time Management', iconKey: 'clock', description: 'Prioritizing core functionality, testing, and documentation to meet deadlines.', displayOrder: 6, published: true, createdAt: now, updatedAt: now },
    { id: 'ss-7', name: 'Continuous Learning', iconKey: 'book-open', description: 'Actively studying Spring Boot internals, security best practices, and reliability engineering.', displayOrder: 7, published: true, createdAt: now, updatedAt: now },
    { id: 'ss-8', name: 'Leadership', iconKey: 'award', description: 'Experience coordinating the Techfest Web Design and Development Wing at Usha Martin University.', displayOrder: 8, published: true, createdAt: now, updatedAt: now },
    { id: 'ss-9', name: 'Critical Thinking', iconKey: 'target', description: 'Questioning assumptions around edge cases, failure modes, and input validation.', displayOrder: 9, published: true, createdAt: now, updatedAt: now },
  ],
  certifications: [
    {
      id: 'cert-nptel-cloud-computing',
      title: 'Cloud Computing Certification',
      issuingOrganization: 'NPTEL',
      issuerLogoUrl: '',
      issueDate: 'May 2026',
      expirationDate: '',
      credentialId: 'NPTEL26CS55S964500129',
      credentialUrl: '',
      fileUrl: '',
      description: '',
      relatedSkills: ['Cloud Computing'],
      displayOrder: 1,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'cert-mckinsey-forward',
      title: 'McKinsey.org Forward Program',
      issuingOrganization: 'McKinsey & Company',
      issuerLogoUrl: '',
      issueDate: 'December 2025',
      expirationDate: '',
      credentialId: 'f38fba65-fa5e-46b5-be01-f728104f2978',
      credentialUrl: '',
      fileUrl: '',
      description: '',
      relatedSkills: ['Problem Solving'],
      displayOrder: 2,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
  ],
  achievements: [
    {
      id: 'ach-techfest-wing',
      title: 'Led Techfest Web Design & Development Wing',
      organization: 'Usha Martin University',
      category: 'Leadership',
      achievementDate: 'Editable in Admin',
      description:
        'Served as Web Design and Development Wing Lead for the university Techfest. Add event year, team size, or supporting links via the Admin Control Panel.',
      imageUrl: '',
      documentUrl: '',
      featured: true,
      displayOrder: 1,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
  ],
  socialLinks: [
    {
      id: 'soc-github',
      platform: 'GitHub',
      label: 'github.com/vi362',
      url: 'https://github.com/vi362',
      iconKey: 'github',
      displayOrder: 1,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'soc-linkedin',
      platform: 'LinkedIn',
      label: 'linkedin.com/in/vinay-kumar-546a35253',
      url: 'https://www.linkedin.com/in/vinay-kumar-546a35253/',
      iconKey: 'linkedin',
      displayOrder: 2,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'soc-email',
      platform: 'Email',
      label: 'kvinay7221@gmail.com',
      url: 'mailto:kvinay7221@gmail.com',
      iconKey: 'mail',
      displayOrder: 3,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
  ],
  settings: {
    id: 'settings-primary',
    siteTitle: 'Vinay Kumar — Java Backend Developer',
    metaDescription:
      'Personal portfolio and Backend Engineering Showcase of Vinay Kumar, Java Backend Developer based in Bengaluru, India.',
    ogTitle: 'Vinay Kumar — Java Backend Developer',
    ogDescription:
      'Building scalable, secure, and reliable backend systems with Java and Spring Boot.',
    footerTagline: 'Building reliable backend solutions, one line of code at a time.',
    copyrightText: 'Vinay Kumar. All rights reserved.',
    contactFormEnabled: true,
    showGithubActivity: true,
    showEngineeringShowcase: true,
    githubUsername: 'vi362',
    maintenanceNote: '',
    updatedAt: now,
  },
  leetcodeProfile: {
    id: 'leetcode-primary',
    username: 'Vinay7221',
    profileUrl: 'https://leetcode.com/u/Vinay7221/',
    totalSolved: 0,
    easySolved: 0,
    mediumSolved: 0,
    hardSolved: 0,
    contestRating: null,
    globalRanking: 5000001,
    topPercentage: null,
    attendedContests: 0,
    maxStreak: 0,
    activeDays: 0,
    reputation: 0,
    enabled: true,
    autoSyncEnabled: true,
    syncIntervalMinutes: 360,
    lastSyncedAt: null,
    lastSyncStatus: 'NEVER',
    lastSyncError: null,
    createdAt: now,
    updatedAt: now,
  },
  leetcodeSyncLogs: [],
  animationSettings: structuredClone(DEFAULT_ANIMATION_SETTINGS),
  blogs: [],
  learningEntries: [],
  roadmapItems: [],
  developerUpdates: [],
  careerPilotSettings: {
    id: 'careerpilot-settings-primary',
    enabled: true,
    showInMenuBar: true,
    allowDirectAccess: true,
    openInNewTab: false,
    maintenanceMode: false,
    scheduledStart: '',
    scheduledEnd: '',
    disabledMessage: 'CareerPilot AI is currently disabled by the administrator. Please check back later.',
    maintenanceMessage: 'CareerPilot AI is undergoing scheduled maintenance. Service will resume shortly.',
    applicationUrl: '/careerpilot',
    updatedAt: now,
  },
  messages: [],
  files: [],
};
