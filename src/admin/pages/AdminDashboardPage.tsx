import {
  Award,
  BadgeCheck,
  BookOpen,
  Briefcase,
  Check,
  Code2,
  Compass,
  Database,
  Download,
  ExternalLink,
  FileText,
  FolderKanban,
  FolderOpen,
  GraduationCap,
  Image,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Moon,
  Newspaper,
  NotebookPen,
  Palette,
  Settings,
  ShieldAlert,
  Sun,
  Trash2,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/authApi';
import { extractApiError } from '../../api/axiosInstance';
import { adminApi } from '../../api/portfolioApi';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import type {
  AchievementItem,
  AnimationSettings,
  CertificationItem,
  ContactMessage,
  DashboardStats,
  EducationItem,
  ExperienceItem,
  LeetCodeProfile,
  LeetCodeSyncLog,
  PersonalInfo,
  ProjectItem,
  ResumeRecord,
  SkillItem,
  SocialLinkItem,
  WebsiteSettings,
} from '../../types/portfolio';
import { formatBytes, formatShortDate, getGmailComposeUrl, safeExternalHref } from '../../utils/url';
import { Field, FileUploadField, INPUT_CLS, ToastBanner, type ToastState } from '../components/AdminPrimitives';
import { AnimationSettingsManager } from '../components/AnimationSettingsManager';
import { BlogManager } from '../components/BlogManager';
import { CareerPilotManager } from '../components/CareerPilotManager';
import { CrudManager } from '../components/CrudManager';
import { DeveloperUpdatesManager } from '../components/DeveloperUpdatesManager';
import { LearningManager } from '../components/LearningManager';
import { LeetCodeManager } from '../components/LeetCodeManager';
import { MediaLibraryManager } from '../components/MediaLibraryManager';
import { RoadmapManager } from '../components/RoadmapManager';
import { SKILL_CATEGORY_NAMES } from '../../data/skillsCatalog';

type SectionId =
  | 'dashboard'
  | 'personal'
  | 'images'
  | 'resumes'
  | 'experiences'
  | 'education'
  | 'projects'
  | 'skills'
  | 'certificates'
  | 'achievements'
  | 'social'
  | 'leetcode'
  | 'blogs'
  | 'learning'
  | 'roadmap'
  | 'updates'
  | 'media'
  | 'messages'
  | 'animations'
  | 'careerpilot'
  | 'settings'
  | 'password';

const NAV_ITEMS: Array<{ id: SectionId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'personal', label: 'Personal Information', icon: User },
  { id: 'images', label: 'Profile & Images', icon: Image },
  { id: 'resumes', label: 'Resume Manager', icon: FileText },
  { id: 'experiences', label: 'Experience Manager', icon: Briefcase },
  { id: 'education', label: 'Education Manager', icon: GraduationCap },
  { id: 'projects', label: 'Projects Manager', icon: FolderKanban },
  { id: 'skills', label: 'Skills Manager', icon: Wrench },
  { id: 'certificates', label: 'Certificates Manager', icon: BadgeCheck },
  { id: 'achievements', label: 'Achievements Manager', icon: Award },
  { id: 'social', label: 'Social Links', icon: Link2 },
  { id: 'leetcode', label: 'LeetCode Manager', icon: Code2 },
  { id: 'blogs', label: 'Blog Manager', icon: BookOpen },
  { id: 'learning', label: 'Learning Journal', icon: NotebookPen },
  { id: 'roadmap', label: 'Roadmap Manager', icon: Compass },
  { id: 'updates', label: 'Developer Updates', icon: Newspaper },
  { id: 'media', label: 'Media Library', icon: FolderOpen },
  { id: 'messages', label: 'Inbox Messages', icon: Inbox },
  { id: 'animations', label: 'Appearance & Animations', icon: Palette },
  { id: 'careerpilot', label: 'CareerPilot AI Settings', icon: ShieldAlert },
  { id: 'settings', label: 'Website Settings', icon: Settings },
  { id: 'password', label: 'Change Password', icon: KeyRound },
];

export function AdminDashboardPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [active, setActive] = useState<SectionId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [profile, setProfile] = useState<PersonalInfo | null>(null);
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [education, setEducation] = useState<EducationItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [certificates, setCertificates] = useState<CertificationItem[]>([]);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>([]);
  const [leetcodeProfile, setLeetcodeProfile] = useState<LeetCodeProfile | null>(null);
  const [leetcodeHistory, setLeetcodeHistory] = useState<LeetCodeSyncLog[]>([]);
  const [animationSettings, setAnimationSettings] = useState<AnimationSettings | null>(null);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);

  // Resume form
  const [newResume, setNewResume] = useState({
    title: 'Vinay Kumar — Resume',
    fileUrl: '',
    sourceType: 'EXTERNAL_LINK' as 'UPLOAD' | 'EXTERNAL_LINK',
    fileName: 'Vinay_Kumar_Resume.pdf',
    fileSizeBytes: 0,
    uploadDate: new Date().toISOString().slice(0, 10),
    isActive: true,
    notes: '',
  });

  // Password form
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });

  const notify = useCallback((kind: 'success' | 'error', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast((cur) => (cur?.text === text ? null : cur)), 4000);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [d, p, r, ex, ed, pr, sk, ce, ac, so, lc, anim, ms, se] = await Promise.all([
        adminApi.getDashboard(),
        adminApi.getProfile(),
        adminApi.listResumes(),
        adminApi.experiences.list(),
        adminApi.education.list(),
        adminApi.projects.list(),
        adminApi.skills.list(),
        adminApi.certifications.list(),
        adminApi.achievements.list(),
        adminApi.socialLinks.list(),
        adminApi.leetcode.get(),
        adminApi.animationSettings.get(),
        adminApi.listMessages(),
        adminApi.getSettings(),
      ]);
      setStats(d);
      setProfile(p);
      setResumes(r);
      setExperiences(ex);
      setEducation(ed);
      setProjects(pr);
      setSkills(sk);
      setCertificates(ce);
      setAchievements(ac);
      setSocialLinks(so);
      setLeetcodeProfile(lc.profile);
      setLeetcodeHistory(lc.syncHistory);
      setAnimationSettings(anim);
      setMessages(ms);
      setSettings(se);
    } catch (err) {
      notify('error', extractApiError(err, 'Failed to load admin data.'));
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (user) loadAll();
  }, [user, loadAll]);

  const refreshStats = useCallback(async () => {
    try {
      const d = await adminApi.getDashboard();
      setStats(d);
    } catch {
      // Non-critical
    }
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center text-sm text-muted">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    try {
      const updated = await adminApi.updateProfile(profile);
      setProfile(updated);
      notify('success', 'Profile information saved and published.');
    } catch (err) {
      notify('error', extractApiError(err));
    }
  };

  const handleAddResume = async (e: FormEvent) => {
    e.preventDefault();
    if (!newResume.fileUrl.trim()) {
      notify('error', 'Upload a PDF or paste a valid Google Drive/PDF link.');
      return;
    }
    try {
      await adminApi.createResume(newResume);
      setNewResume({
        title: 'Vinay Kumar — Resume',
        fileUrl: '',
        sourceType: 'EXTERNAL_LINK',
        fileName: 'Vinay_Kumar_Resume.pdf',
        fileSizeBytes: 0,
        uploadDate: new Date().toISOString().slice(0, 10),
        isActive: true,
        notes: '',
      });
      await loadAll();
      notify('success', 'Resume record saved.');
    } catch (err) {
      notify('error', extractApiError(err));
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    try {
      const updated = await adminApi.updateSettings(settings);
      setSettings(updated);
      notify('success', 'Website settings updated.');
    } catch (err) {
      notify('error', extractApiError(err));
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirm) {
      notify('error', 'New passwords do not match.');
      return;
    }
    try {
      const resp = await authApi.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
      notify('success', resp.message);
    } catch (err) {
      notify('error', extractApiError(err));
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const activeLabel = NAV_ITEMS.find((n) => n.id === active)?.label || 'Dashboard';

  return (
    <div className="min-h-screen bg-canvas text-ink flex">
      {/* Desktop Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-surface border-r border-line flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-line flex items-center justify-between">
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-ink truncate">Admin Control Panel</p>
            <p className="text-[11px] text-muted truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-lg border border-line text-muted hover:text-ink cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5" aria-label="Admin sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id;
            const badge =
              item.id === 'messages' && stats?.totals.unreadMessages
                ? stats.totals.unreadMessages
                : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActive(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-accent-soft text-accent'
                    : 'text-muted hover:text-ink hover:bg-surface-subtle'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {badge > 0 && (
                  <span className="font-mono text-[11px] font-semibold text-accent tabular-nums">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-line space-y-1">
          <Link
            to="/"
            target="_blank"
            rel="noreferrer"
            className="w-full px-3 py-2 rounded-lg text-xs font-medium text-muted hover:text-ink hover:bg-surface-subtle flex items-center gap-2.5 transition-colors"
          >
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
            View Public Portfolio
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full px-3 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Logout
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
        />
      )}

      {/* Main Area */}
      <div className="flex-1 lg:pl-64 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-surface/90 backdrop-blur-md border-b border-line px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-line text-muted hover:text-ink cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <p className="text-xs text-muted truncate">
              Admin <span className="mx-1.5 text-line">/</span>
              <span className="text-ink font-semibold">{activeLabel}</span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-line text-muted hover:text-ink hover:bg-surface-subtle cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              to="/"
              className="px-3.5 py-2 rounded-lg border border-line text-xs font-semibold text-ink hover:bg-surface-subtle whitespace-nowrap"
            >
              Public Site
            </Link>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-6 lg:p-8 max-w-6xl w-full">
          {loading ? (
            <div className="space-y-4">
              <div className="h-24 rounded-xl border border-line bg-surface animate-pulse" />
              <div className="h-64 rounded-xl border border-line bg-surface animate-pulse" />
            </div>
          ) : (
            <>
              {/* 1. Dashboard */}
              {active === 'dashboard' && stats && (
                <div className="space-y-8">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                      <h1 className="font-display text-2xl font-bold text-ink">Dashboard</h1>
                      <p className="mt-1 text-xs text-muted">
                        Changes published here update the public portfolio immediately.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        adminApi
                          .downloadSqlSchema()
                          .then(() => notify('success', 'Downloaded V1__init_vinay_portfolio.sql'))
                          .catch((err) => notify('error', extractApiError(err)))
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer self-start sm:self-auto"
                    >
                      <Database className="w-3.5 h-3.5 text-accent" />
                      Download MySQL 8 Flyway SQL
                    </button>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                      { label: 'Projects', val: stats.totals.projects, go: 'projects' as SectionId },
                      { label: 'Experience', val: stats.totals.experiences, go: 'experiences' as SectionId },
                      { label: 'Education', val: stats.totals.education, go: 'education' as SectionId },
                      { label: 'Skills', val: stats.totals.skills, go: 'skills' as SectionId },
                      { label: 'Certificates', val: stats.totals.certifications, go: 'certificates' as SectionId },
                      { label: 'Achievements', val: stats.totals.achievements, go: 'achievements' as SectionId },
                      { label: 'Published Items', val: stats.publishedCount, go: 'dashboard' as SectionId },
                      { label: 'Draft Items', val: stats.draftCount, go: 'dashboard' as SectionId },
                    ].map((card) => (
                      <button
                        key={card.label}
                        type="button"
                        onClick={() => setActive(card.go)}
                        className="p-5 rounded-xl border border-line bg-surface text-left hover:bg-surface-elevated transition-colors cursor-pointer"
                      >
                        <p className="text-xs text-muted">{card.label}</p>
                        <p className="mt-2 font-mono text-2xl font-bold text-ink tabular-nums">
                          {card.val}
                        </p>
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl border border-line bg-surface overflow-hidden">
                    <div className="px-5 py-4 border-b border-line flex items-center justify-between">
                      <h2 className="font-display text-sm font-bold text-ink">Recent Updates</h2>
                      <span className="text-xs text-muted tabular-nums">
                        {stats.totals.unreadMessages} unread inbox message{stats.totals.unreadMessages === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div className="divide-y divide-line">
                      {stats.recentUpdates.map((item) => (
                        <div key={`${item.module}-${item.id}`} className="px-5 py-3 flex items-center justify-between gap-4 text-xs">
                          <div className="min-w-0">
                            <p className="font-medium text-ink truncate">{item.title}</p>
                            <p className="text-muted mt-0.5">{item.module}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className={item.status === 'PUBLISHED' ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-amber-600 dark:text-amber-400 font-medium'}>
                              {item.status === 'PUBLISHED' ? 'Published' : 'Draft'}
                            </p>
                            <p className="text-muted font-mono tabular-nums mt-0.5">
                              {formatShortDate(item.updatedAt)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 2. Personal Information */}
              {active === 'personal' && profile && (
                <form onSubmit={handleSaveProfile} className="space-y-6">
                  <div>
                    <h1 className="font-display text-xl font-bold text-ink">Personal Information</h1>
                    <p className="mt-1 text-xs text-muted">Edit your identity, hero headline, bio, and contact information.</p>
                  </div>
                  <div className="rounded-2xl border border-line bg-surface p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Full Name">
                      <input type="text" required value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} className={INPUT_CLS} />
                    </Field>
                    <Field label="Professional Title">
                      <input type="text" required value={profile.professionalTitle} onChange={(e) => setProfile({ ...profile, professionalTitle: e.target.value })} className={INPUT_CLS} />
                    </Field>
                    <Field label="Availability Status">
                      <input type="text" value={profile.availabilityStatus} onChange={(e) => setProfile({ ...profile, availabilityStatus: e.target.value })} className={INPUT_CLS} />
                    </Field>
                    <Field label="Location">
                      <input type="text" value={profile.location} onChange={(e) => setProfile({ ...profile, location: e.target.value })} className={INPUT_CLS} />
                    </Field>
                    <Field label="Email">
                      <input type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} className={INPUT_CLS} />
                    </Field>
                    <Field label="Phone">
                      <input type="text" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className={INPUT_CLS} />
                    </Field>
                    <Field label="LinkedIn URL">
                      <input type="url" value={profile.linkedinUrl} onChange={(e) => setProfile({ ...profile, linkedinUrl: e.target.value })} className={INPUT_CLS} />
                    </Field>
                    <Field label="GitHub URL">
                      <input type="url" value={profile.githubUrl} onChange={(e) => setProfile({ ...profile, githubUrl: e.target.value })} className={INPUT_CLS} />
                    </Field>
                    <div className="md:col-span-2">
                      <Field label="Hero Headline">
                        <input type="text" value={profile.heroHeadline} onChange={(e) => setProfile({ ...profile, heroHeadline: e.target.value })} className={INPUT_CLS} />
                      </Field>
                    </div>
                    <div className="md:col-span-2">
                      <Field label="Technology Headline Line">
                        <input type="text" value={profile.stackHeadline} onChange={(e) => setProfile({ ...profile, stackHeadline: e.target.value })} className={INPUT_CLS} />
                      </Field>
                    </div>
                    <div className="md:col-span-2">
                      <Field label="Short Introduction (Hero)">
                        <textarea rows={3} value={profile.shortIntro} onChange={(e) => setProfile({ ...profile, shortIntro: e.target.value })} className={INPUT_CLS} />
                      </Field>
                    </div>
                    <div className="md:col-span-2">
                      <Field label="About Me Subtitle (Shown Before Location)">
                        <input
                          type="text"
                          value={profile.aboutSubtitle ?? 'Computer Science & Engineering'}
                          onChange={(e) => setProfile({ ...profile, aboutSubtitle: e.target.value })}
                          placeholder="Computer Science & Engineering"
                          className={INPUT_CLS}
                        />
                      </Field>
                    </div>
                    <div className="md:col-span-2">
                      <Field label="About Me (Lead Paragraph)">
                        <textarea rows={3} value={profile.aboutMe} onChange={(e) => setProfile({ ...profile, aboutMe: e.target.value })} className={INPUT_CLS} />
                      </Field>
                    </div>
                    <div className="md:col-span-2">
                      <Field label="Detailed Biography">
                        <textarea rows={4} value={profile.detailedBio} onChange={(e) => setProfile({ ...profile, detailedBio: e.target.value })} className={INPUT_CLS} />
                      </Field>
                    </div>
                  </div>
                  <button type="submit" className="px-5 py-2.5 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover cursor-pointer">
                    Save Personal Information
                  </button>
                </form>
              )}

              {/* 3. Profile & Images */}
              {active === 'images' && profile && (
                <form onSubmit={handleSaveProfile} className="space-y-6">
                  <div>
                    <h1 className="font-display text-xl font-bold text-ink">Profile &amp; Images</h1>
                    <p className="mt-1 text-xs text-muted">
                      Upload your real professional portrait headshot to display inside the interactive 3D hero frame on the right side of the homepage.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-line bg-surface p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                    <FileUploadField
                      label="Profile Photograph (Hero 3D Portrait)"
                      value={profile.profileImageUrl}
                      category="profile"
                      accept="image/jpeg,image/png,image/webp"
                      kind="image"
                      onChange={(url) => setProfile({ ...profile, profileImageUrl: url })}
                      onError={(msg) => notify('error', msg)}
                    />
                    <FileUploadField
                      label="Cover / Banner Image (Optional)"
                      value={profile.coverImageUrl}
                      category="cover"
                      accept="image/jpeg,image/png,image/webp"
                      kind="image"
                      onChange={(url) => setProfile({ ...profile, coverImageUrl: url })}
                      onError={(msg) => notify('error', msg)}
                    />
                  </div>
                  <button type="submit" className="px-5 py-2.5 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover cursor-pointer">
                    Save &amp; Publish Images
                  </button>
                </form>
              )}

              {/* 4. Resume Manager */}
              {active === 'resumes' && (
                <div className="space-y-8">
                  <div>
                    <h1 className="font-display text-xl font-bold text-ink">Resume Manager</h1>
                    <p className="mt-1 text-xs text-muted">
                      Upload a PDF resume or manage Google Drive links. Mark one record active to serve it publicly.
                    </p>
                  </div>

                  <form onSubmit={handleAddResume} className="rounded-2xl border border-line bg-surface p-6 space-y-4">
                    <h2 className="font-display text-sm font-bold text-ink">Add or Upload Resume</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Field label="Title">
                        <input type="text" required value={newResume.title} onChange={(e) => setNewResume({ ...newResume, title: e.target.value })} className={INPUT_CLS} />
                      </Field>
                      <Field label="Updated Date">
                        <input type="date" value={newResume.uploadDate} onChange={(e) => setNewResume({ ...newResume, uploadDate: e.target.value })} className={INPUT_CLS} />
                      </Field>
                    </div>
                    <FileUploadField
                      label="Resume PDF or External Google Drive URL"
                      value={newResume.fileUrl}
                      category="resume"
                      accept="application/pdf"
                      kind="pdf"
                      onChange={(url) => setNewResume({ ...newResume, fileUrl: url })}
                      onUploaded={(meta) =>
                        setNewResume((prev) => ({
                          ...prev,
                          fileUrl: meta.url,
                          fileName: meta.originalName,
                          fileSizeBytes: meta.sizeBytes,
                          sourceType: 'UPLOAD',
                        }))
                      }
                      onError={(msg) => notify('error', msg)}
                    />
                    <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                      <input type="checkbox" checked={newResume.isActive} onChange={(e) => setNewResume({ ...newResume, isActive: e.target.checked })} className="w-4 h-4 accent-[var(--vk-accent)]" />
                      Set as active public resume immediately
                    </label>
                    <button type="submit" className="px-5 py-2.5 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover cursor-pointer">
                      Save Resume Record
                    </button>
                  </form>

                  <div className="rounded-xl border border-line bg-surface divide-y divide-line">
                    {resumes.map((r) => (
                      <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold text-ink truncate">
                            {r.title}
                            {r.isActive && <span className="ml-2 text-xs font-mono text-accent">Active</span>}
                          </p>
                          <p className="text-xs text-muted mt-0.5">
                            {r.fileName} · {formatBytes(r.fileSizeBytes)} · Updated {r.uploadDate}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <a href={safeExternalHref(r.fileUrl)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-line text-xs font-medium text-ink hover:bg-surface-subtle">
                            <Download className="w-3.5 h-3.5" />
                            Open
                          </a>
                          {!r.isActive && (
                            <button
                              type="button"
                              onClick={async () => {
                                await adminApi.activateResume(r.id);
                                await loadAll();
                                notify('success', 'Active public resume updated.');
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-line text-xs font-medium text-accent hover:bg-accent-soft cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Set Active
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              await adminApi.deleteResume(r.id);
                              await loadAll();
                              notify('success', 'Resume removed.');
                            }}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-line text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. Experience Manager */}
              {active === 'experiences' && (
                <CrudManager<ExperienceItem>
                  title="Experience Manager"
                  subtitle="Manage internships, leadership roles, and work experience."
                  items={experiences}
                  defaultValues={{ employmentType: 'INTERNSHIP', isCurrent: false, responsibilities: [], technologies: [] }}
                  getPrimaryLabel={(x) => `${x.jobTitle} — ${x.companyName}`}
                  getSecondaryLabel={(x) => `${x.employmentType} · ${x.startDate}`}
                  fields={[
                    { key: 'jobTitle', label: 'Job Title', type: 'text', required: true },
                    { key: 'companyName', label: 'Company / Organization', type: 'text', required: true },
                    { key: 'employmentType', label: 'Type', type: 'select', options: ['INTERNSHIP', 'LEADERSHIP', 'FULL_TIME', 'PART_TIME', 'FREELANCE'] },
                    { key: 'location', label: 'Location', type: 'text' },
                    { key: 'startDate', label: 'Start Date', type: 'text' },
                    { key: 'endDate', label: 'End Date', type: 'text' },
                    { key: 'isCurrent', label: 'Currently working here', type: 'checkbox' },
                    { key: 'description', label: 'Description', type: 'textarea' },
                    { key: 'responsibilities', label: 'Responsibilities (one per line)', type: 'lines' },
                    { key: 'technologies', label: 'Technologies (comma-separated)', type: 'csv' },
                    { key: 'companyWebsite', label: 'Company Website URL', type: 'text' },
                    { key: 'displayOrder', label: 'Display Order', type: 'number' },
                  ]}
                  onCreate={async (p) => { const c = await adminApi.experiences.create(p); await loadAll(); return c; }}
                  onUpdate={async (id, p) => { const u = await adminApi.experiences.update(id, p); await loadAll(); return u; }}
                  onTogglePublish={async (id, pub) => { const u = await adminApi.experiences.setPublished(id, pub); await loadAll(); return u; }}
                  onDelete={async (id) => { await adminApi.experiences.remove(id); await loadAll(); }}
                  onNotify={notify}
                />
              )}

              {/* 6. Education Manager */}
              {active === 'education' && (
                <CrudManager<EducationItem>
                  title="Education Manager"
                  subtitle="Manage academic degrees, schooling, coursework, and verified marksheets."
                  items={education}
                  defaultValues={{ status: 'Completed', coursework: [], achievements: [] }}
                  getPrimaryLabel={(x) => x.degree}
                  getSecondaryLabel={(x) => `${x.institution} · ${x.startYear}–${x.graduationYear}`}
                  fields={[
                    { key: 'degree', label: 'Degree', type: 'text', required: true },
                    { key: 'specialization', label: 'Course / Specialization', type: 'text' },
                    { key: 'institution', label: 'University / School', type: 'text', required: true },
                    { key: 'location', label: 'Location', type: 'text' },
                    { key: 'startYear', label: 'Start Year', type: 'text' },
                    { key: 'graduationYear', label: 'Graduation Year', type: 'text' },
                    { key: 'status', label: 'Status', type: 'text' },
                    { key: 'scoreLabel', label: 'CGPA / Percentage (leave blank if unverified)', type: 'text' },
                    { key: 'description', label: 'Description', type: 'textarea' },
                    { key: 'coursework', label: 'Relevant Coursework (comma-separated)', type: 'csv' },
                    { key: 'documentUrl', label: 'Marksheet / Document (optional)', type: 'file', fileCategory: 'general', accept: 'application/pdf,image/*', fileKind: 'any' },
                    { key: 'displayOrder', label: 'Display Order', type: 'number' },
                  ]}
                  onCreate={async (p) => { const c = await adminApi.education.create(p); await loadAll(); return c; }}
                  onUpdate={async (id, p) => { const u = await adminApi.education.update(id, p); await loadAll(); return u; }}
                  onTogglePublish={async (id, pub) => { const u = await adminApi.education.setPublished(id, pub); await loadAll(); return u; }}
                  onDelete={async (id) => { await adminApi.education.remove(id); await loadAll(); }}
                  onNotify={notify}
                />
              )}

              {/* 7. Projects Manager */}
              {active === 'projects' && (
                <CrudManager<ProjectItem>
                  title="Projects Manager"
                  subtitle="Full CRUD control for public featured projects and architecture case studies."
                  items={projects}
                  defaultValues={{ category: 'Spring Boot', projectType: 'Personal Project', keyFeatures: [], technologies: [], featured: true, isEditablePlaceholder: false }}
                  getPrimaryLabel={(x) => x.title}
                  getSecondaryLabel={(x) => `${x.category} · ${x.projectType}`}
                  fields={[
                    { key: 'title', label: 'Project Title', type: 'text', required: true },
                    { key: 'category', label: 'Category', type: 'select', options: ['Java', 'Spring Boot', 'Backend', 'Microservices', 'AI / ML', 'Python', 'Full Stack'] },
                    { key: 'projectType', label: 'Project Type', type: 'select', options: ['Personal Project', 'Academic Project', 'Architecture Study', 'Internship Project'] },
                    { key: 'thumbnailUrl', label: 'Project Thumbnail', type: 'file', fileCategory: 'project', accept: 'image/jpeg,image/png,image/webp', fileKind: 'image' },
                    { key: 'shortDescription', label: 'Short Description', type: 'textarea', required: true },
                    { key: 'detailedDescription', label: 'Detailed Description', type: 'textarea' },
                    { key: 'problemStatement', label: 'Problem Statement', type: 'textarea' },
                    { key: 'solutionSummary', label: 'Solution Summary', type: 'textarea' },
                    { key: 'architectureOverview', label: 'Architecture Overview', type: 'textarea' },
                    { key: 'technicalImplementation', label: 'Technical Implementation', type: 'textarea' },
                    { key: 'challengesAndSolutions', label: 'Challenges & Solutions', type: 'textarea' },
                    { key: 'keyFeatures', label: 'Key Features (one per line)', type: 'lines' },
                    { key: 'technologies', label: 'Technologies (comma-separated)', type: 'csv' },
                    { key: 'githubUrl', label: 'GitHub Repository URL', type: 'text' },
                    { key: 'liveDemoUrl', label: 'Live Demo URL', type: 'text' },
                    { key: 'documentationUrl', label: 'Documentation URL', type: 'text' },
                    { key: 'startDate', label: 'Start Date', type: 'text' },
                    { key: 'completionDate', label: 'Completion Date', type: 'text' },
                    { key: 'isEditablePlaceholder', label: 'Mark as Editable Template', type: 'checkbox' },
                    { key: 'featured', label: 'Featured Project', type: 'checkbox' },
                    { key: 'displayOrder', label: 'Display Order', type: 'number' },
                  ]}
                  onCreate={async (p) => { const c = await adminApi.projects.create(p); await loadAll(); return c; }}
                  onUpdate={async (id, p) => { const u = await adminApi.projects.update(id, p); await loadAll(); return u; }}
                  onTogglePublish={async (id, pub) => { const u = await adminApi.projects.setPublished(id, pub); await loadAll(); return u; }}
                  onDelete={async (id) => { await adminApi.projects.remove(id); await loadAll(); }}
                  onNotify={notify}
                />
              )}

              {/* 8. Skills Manager */}
              {active === 'skills' && (
                <CrudManager<SkillItem>
                  title="Skills Manager"
                  subtitle="Organize technical skills by category and display order."
                  items={skills}
                  defaultValues={{ category: 'Backend Development', iconKey: 'code', featured: false }}
                  getPrimaryLabel={(x) => x.name}
                  getSecondaryLabel={(x) => x.category}
                  fields={[
                    { key: 'name', label: 'Skill Name', type: 'text', required: true },
                    {
                      key: 'category',
                      label: 'Category',
                      type: 'select',
                      options: SKILL_CATEGORY_NAMES,
                    },
                    { key: 'iconKey', label: 'Icon Key', type: 'text', hint: 'e.g. code, server, database, shield, cloud, terminal, zap' },
                    { key: 'description', label: 'Description', type: 'textarea' },
                    { key: 'featured', label: 'Featured Skill', type: 'checkbox' },
                    { key: 'displayOrder', label: 'Display Order', type: 'number' },
                  ]}
                  onCreate={async (p) => { const c = await adminApi.skills.create(p); await loadAll(); return c; }}
                  onUpdate={async (id, p) => { const u = await adminApi.skills.update(id, p); await loadAll(); return u; }}
                  onTogglePublish={async (id, pub) => { const u = await adminApi.skills.setPublished(id, pub); await loadAll(); return u; }}
                  onDelete={async (id) => { await adminApi.skills.remove(id); await loadAll(); }}
                  onNotify={notify}
                />
              )}

              {/* 9. Certificates Manager */}
              {active === 'certificates' && (
                <CrudManager<CertificationItem>
                  title="Certificates Manager"
                  subtitle="Upload verified certificate PDFs or images with credential IDs and verification URLs."
                  items={certificates}
                  defaultValues={{ relatedSkills: [] }}
                  getPrimaryLabel={(x) => x.title}
                  getSecondaryLabel={(x) => `${x.issuingOrganization} · ${x.issueDate || 'Date unset'}`}
                  fields={[
                    { key: 'title', label: 'Certificate Title', type: 'text', required: true },
                    { key: 'issuingOrganization', label: 'Issuing Organization', type: 'text', required: true },
                    { key: 'issueDate', label: 'Issue Date', type: 'text' },
                    { key: 'expirationDate', label: 'Expiration Date', type: 'text' },
                    { key: 'credentialId', label: 'Credential ID', type: 'text' },
                    { key: 'credentialUrl', label: 'Verification URL', type: 'text' },
                    { key: 'fileUrl', label: 'Certificate PDF or Image', type: 'file', fileCategory: 'certificate', accept: 'application/pdf,image/*', fileKind: 'any' },
                    { key: 'description', label: 'Description', type: 'textarea' },
                    { key: 'relatedSkills', label: 'Related Skills (comma-separated)', type: 'csv' },
                    { key: 'displayOrder', label: 'Display Order', type: 'number' },
                  ]}
                  onCreate={async (p) => { const c = await adminApi.certifications.create(p); await loadAll(); return c; }}
                  onUpdate={async (id, p) => { const u = await adminApi.certifications.update(id, p); await loadAll(); return u; }}
                  onTogglePublish={async (id, pub) => { const u = await adminApi.certifications.setPublished(id, pub); await loadAll(); return u; }}
                  onDelete={async (id) => { await adminApi.certifications.remove(id); await loadAll(); }}
                  onNotify={notify}
                />
              )}

              {/* 10. Achievements Manager */}
              {active === 'achievements' && (
                <CrudManager<AchievementItem>
                  title="Achievements Manager"
                  subtitle="Document verified academic, leadership, competition, and project milestones."
                  items={achievements}
                  defaultValues={{ category: 'Technical', featured: false }}
                  getPrimaryLabel={(x) => x.title}
                  getSecondaryLabel={(x) => `${x.category} · ${x.organization}`}
                  fields={[
                    { key: 'title', label: 'Achievement Title', type: 'text', required: true },
                    { key: 'organization', label: 'Organization', type: 'text' },
                    { key: 'category', label: 'Category', type: 'text' },
                    { key: 'achievementDate', label: 'Date', type: 'text' },
                    { key: 'description', label: 'Description', type: 'textarea' },
                    { key: 'imageUrl', label: 'Achievement Image (optional)', type: 'file', fileCategory: 'achievement', accept: 'image/*', fileKind: 'image' },
                    { key: 'documentUrl', label: 'Supporting Document URL', type: 'text' },
                    { key: 'featured', label: 'Featured Achievement', type: 'checkbox' },
                    { key: 'displayOrder', label: 'Display Order', type: 'number' },
                  ]}
                  onCreate={async (p) => { const c = await adminApi.achievements.create(p); await loadAll(); return c; }}
                  onUpdate={async (id, p) => { const u = await adminApi.achievements.update(id, p); await loadAll(); return u; }}
                  onTogglePublish={async (id, pub) => { const u = await adminApi.achievements.setPublished(id, pub); await loadAll(); return u; }}
                  onDelete={async (id) => { await adminApi.achievements.remove(id); await loadAll(); }}
                  onNotify={notify}
                />
              )}

              {/* 11. Social Links */}
              {active === 'social' && (
                <CrudManager<SocialLinkItem>
                  title="Social Links"
                  subtitle="Manage GitHub, LinkedIn, Email, and additional external links."
                  items={socialLinks}
                  defaultValues={{ iconKey: 'globe' }}
                  getPrimaryLabel={(x) => x.platform}
                  getSecondaryLabel={(x) => x.url}
                  fields={[
                    { key: 'platform', label: 'Platform', type: 'text', required: true },
                    { key: 'label', label: 'Display Label', type: 'text', required: true },
                    { key: 'url', label: 'URL', type: 'text', required: true },
                    { key: 'iconKey', label: 'Icon Key', type: 'text', hint: 'github, linkedin, mail, globe' },
                    { key: 'displayOrder', label: 'Display Order', type: 'number' },
                  ]}
                  onCreate={async (p) => { const c = await adminApi.socialLinks.create(p); await loadAll(); return c; }}
                  onUpdate={async (id, p) => { const u = await adminApi.socialLinks.update(id, p); await loadAll(); return u; }}
                  onTogglePublish={async (id, pub) => { const u = await adminApi.socialLinks.setPublished(id, pub); await loadAll(); return u; }}
                  onDelete={async (id) => { await adminApi.socialLinks.remove(id); await loadAll(); }}
                  onNotify={notify}
                />
              )}

              {/* LeetCode Integration Manager */}
              {active === 'leetcode' && leetcodeProfile && (
                <LeetCodeManager
                  profile={leetcodeProfile}
                  syncHistory={leetcodeHistory}
                  onUpdated={(nextProfile, nextHistory) => {
                    setLeetcodeProfile(nextProfile);
                    setLeetcodeHistory(nextHistory);
                  }}
                  onNotify={notify}
                />
              )}

              {/* 12. Inbox Messages */}
              {active === 'messages' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-xl font-bold text-ink">Inbox Messages</h1>
                    <p className="mt-1 text-xs text-muted">Submissions sent through your public portfolio contact form.</p>
                  </div>
                  {messages.length === 0 ? (
                    <div className="p-10 rounded-xl border border-line bg-surface text-center text-sm text-muted">
                      No messages received yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {messages.map((m) => (
                        <article key={m.id} className={`p-5 rounded-xl border bg-surface ${m.read ? 'border-line' : 'border-accent/50'}`}>
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div>
                              <h2 className="font-display text-sm font-bold text-ink">{m.subject}</h2>
                              <p className="text-xs text-muted mt-0.5">
                                {m.name} ·{' '}
                                <a
                                  href={getGmailComposeUrl(m.email, `Re: ${m.subject}`)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-accent hover:underline"
                                >
                                  {m.email}
                                </a>{' '}
                                · {formatShortDate(m.createdAt)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={async () => {
                                  await adminApi.markMessageRead(m.id, !m.read);
                                  setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, read: !m.read } : x)));
                                  refreshStats();
                                }}
                                className="px-3 py-1.5 rounded-lg border border-line text-xs font-medium text-ink hover:bg-surface-subtle cursor-pointer"
                              >
                                {m.read ? 'Mark Unread' : 'Mark Read'}
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await adminApi.deleteMessage(m.id);
                                  setMessages((prev) => prev.filter((x) => x.id !== m.id));
                                  refreshStats();
                                  notify('success', 'Message deleted.');
                                }}
                                className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-line text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <p className="mt-3 text-sm text-muted leading-relaxed whitespace-pre-wrap">{m.message}</p>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Content Management Suite */}
              {active === 'blogs' && <BlogManager onToast={setToast} />}
              {active === 'learning' && <LearningManager onToast={setToast} />}
              {active === 'roadmap' && <RoadmapManager onToast={setToast} />}
              {active === 'updates' && <DeveloperUpdatesManager onToast={setToast} />}
              {active === 'media' && <MediaLibraryManager onToast={setToast} />}

              {/* 13. Appearance & Animation Settings */}
              {active === 'animations' && animationSettings && (
                <AnimationSettingsManager
                  settings={animationSettings}
                  onSaved={(next) => setAnimationSettings(next)}
                  onNotify={notify}
                />
              )}

              {/* Hidden CareerPilot AI Access Control */}
              {active === 'careerpilot' && <CareerPilotManager onNotify={notify} />}

              {/* 14. Website Settings */}
              {active === 'settings' && settings && (
                <form onSubmit={handleSaveSettings} className="space-y-6">
                  <div>
                    <h1 className="font-display text-xl font-bold text-ink">Website Settings</h1>
                    <p className="mt-1 text-xs text-muted">SEO metadata, footer copy, GitHub username, and section toggles.</p>
                  </div>
                  <div className="rounded-2xl border border-line bg-surface p-6 space-y-4">
                    <Field label="Site Title">
                      <input type="text" value={settings.siteTitle} onChange={(e) => setSettings({ ...settings, siteTitle: e.target.value })} className={INPUT_CLS} />
                    </Field>
                    <Field label="Meta Description">
                      <textarea rows={2} value={settings.metaDescription} onChange={(e) => setSettings({ ...settings, metaDescription: e.target.value })} className={INPUT_CLS} />
                    </Field>
                    <Field label="Footer Tagline">
                      <input type="text" value={settings.footerTagline} onChange={(e) => setSettings({ ...settings, footerTagline: e.target.value })} className={INPUT_CLS} />
                    </Field>
                    <Field label="Copyright Text">
                      <input type="text" value={settings.copyrightText} onChange={(e) => setSettings({ ...settings, copyrightText: e.target.value })} className={INPUT_CLS} />
                    </Field>
                    <Field label="GitHub Username (for live API proxy)">
                      <input type="text" value={settings.githubUsername} onChange={(e) => setSettings({ ...settings, githubUsername: e.target.value })} className={INPUT_CLS} />
                    </Field>
                    <div className="pt-2 space-y-2.5 text-sm text-ink">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input type="checkbox" checked={settings.contactFormEnabled} onChange={(e) => setSettings({ ...settings, contactFormEnabled: e.target.checked })} className="w-4 h-4 accent-[var(--vk-accent)]" />
                        Enable public contact form
                      </label>
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input type="checkbox" checked={settings.showGithubActivity} onChange={(e) => setSettings({ ...settings, showGithubActivity: e.target.checked })} className="w-4 h-4 accent-[var(--vk-accent)]" />
                        Show GitHub Developer Activity section
                      </label>
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input type="checkbox" checked={settings.showEngineeringShowcase} onChange={(e) => setSettings({ ...settings, showEngineeringShowcase: e.target.checked })} className="w-4 h-4 accent-[var(--vk-accent)]" />
                        Show Backend Engineering Showcase section
                      </label>
                    </div>
                  </div>
                  <button type="submit" className="px-5 py-2.5 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover cursor-pointer">
                    Save Settings
                  </button>
                </form>
              )}

              {/* 14. Change Password */}
              {active === 'password' && (
                <form onSubmit={handleChangePassword} className="space-y-6 max-w-md">
                  <div>
                    <h1 className="font-display text-xl font-bold text-ink">Change Password</h1>
                    <p className="mt-1 text-xs text-muted">Updating your password revokes all existing refresh tokens.</p>
                  </div>
                  <div className="rounded-2xl border border-line bg-surface p-6 space-y-4">
                    <Field label="Current Password">
                      <input type="password" required value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} className={INPUT_CLS} />
                    </Field>
                    <Field label="New Password">
                      <input type="password" required minLength={8} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} className={INPUT_CLS} />
                    </Field>
                    <Field label="Confirm New Password">
                      <input type="password" required minLength={8} value={pwForm.confirm} onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })} className={INPUT_CLS} />
                    </Field>
                  </div>
                  <button type="submit" className="px-5 py-2.5 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover cursor-pointer">
                    Update Password
                  </button>
                </form>
              )}
            </>
          )}
        </main>
      </div>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
