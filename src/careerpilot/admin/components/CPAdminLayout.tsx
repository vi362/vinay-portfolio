import { type ReactNode, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Bell,
  Bot,
  Cpu,
  Database,
  DollarSign,
  FileCode2,
  Flag,
  Gauge,
  Globe,
  HardDrive,
  HeartPulse,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Plug,
  Scale,
  ScrollText,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sliders,
  UserCog,
  Users,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import type { CPAdminIdentity } from '../api/cpAdminApi';
import { AdminBadge } from './CPAdminUI';

interface NavItem {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  perm?: string;
}

interface NavGroup {
  section: string;
  items: NavItem[];
}

export const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    section: 'GENERAL',
    items: [
      { label: 'Overview', to: '/careerpilot/admin', icon: LayoutDashboard, perm: 'DASHBOARD_VIEW' },
      { label: 'Activity Center', to: '/careerpilot/admin/activity', icon: Activity, perm: 'DASHBOARD_VIEW' },
    ],
  },
  {
    section: 'ACCESS MANAGEMENT',
    items: [
      { label: 'User Management', to: '/careerpilot/admin/users', icon: Users, perm: 'USER_VIEW' },
      { label: 'Admin Management', to: '/careerpilot/admin/admins', icon: UserCog, perm: 'USER_VIEW' },
      { label: 'Roles & Permissions', to: '/careerpilot/admin/roles', icon: ShieldCheck, perm: 'DASHBOARD_VIEW' },
      { label: 'Usage Limits', to: '/careerpilot/admin/limits', icon: Gauge, perm: 'USER_VIEW' },
    ],
  },
  {
    section: 'AI MANAGEMENT',
    items: [
      { label: 'AI Providers & Keys', to: '/careerpilot/admin/ai-providers', icon: KeyRound, perm: 'AI_CONFIG_VIEW' },
      { label: 'AI Models', to: '/careerpilot/admin/ai-models', icon: Cpu, perm: 'AI_CONFIG_VIEW' },
      { label: 'AI Budgets & Costs', to: '/careerpilot/admin/ai-budgets', icon: DollarSign, perm: 'AI_CONFIG_VIEW' },
      { label: 'Agent Control', to: '/careerpilot/admin/agents', icon: Bot, perm: 'AGENT_VIEW' },
      { label: 'Prompt Management', to: '/careerpilot/admin/prompts', icon: FileCode2, perm: 'DASHBOARD_VIEW' },
      { label: 'Knowledge Base / RAG', to: '/careerpilot/admin/rag', icon: Database, perm: 'AI_CONFIG_VIEW' },
    ],
  },
  {
    section: 'CAREER MANAGEMENT',
    items: [
      { label: 'Job Sources', to: '/careerpilot/admin/job-sources', icon: Globe, perm: 'JOB_SOURCE_VIEW' },
      { label: 'Matching Weights', to: '/careerpilot/admin/matching', icon: Scale, perm: 'DASHBOARD_VIEW' },
      { label: 'Automation Rules', to: '/careerpilot/admin/automation', icon: Zap, perm: 'DASHBOARD_VIEW' },
      { label: 'Notifications', to: '/careerpilot/admin/notifications', icon: Bell, perm: 'DASHBOARD_VIEW' },
      { label: 'Integrations', to: '/careerpilot/admin/integrations', icon: Plug, perm: 'DASHBOARD_VIEW' },
    ],
  },
  {
    section: 'OPERATIONS',
    items: [
      { label: 'Analytics & Reports', to: '/careerpilot/admin/analytics', icon: BarChart3, perm: 'ANALYTICS_VIEW' },
      { label: 'System Health', to: '/careerpilot/admin/health', icon: HeartPulse, perm: 'DASHBOARD_VIEW' },
      { label: 'Feature Flags', to: '/careerpilot/admin/features', icon: Flag, perm: 'DASHBOARD_VIEW' },
      { label: 'Maintenance Mode', to: '/careerpilot/admin/maintenance', icon: Wrench, perm: 'DASHBOARD_VIEW' },
    ],
  },
  {
    section: 'SECURITY',
    items: [
      { label: 'Security Policy', to: '/careerpilot/admin/security', icon: Lock, perm: 'SECURITY_CONFIG_UPDATE' },
      { label: 'Active Sessions', to: '/careerpilot/admin/sessions', icon: Shield, perm: 'USER_VIEW' },
      { label: 'Audit Logs', to: '/careerpilot/admin/audit-logs', icon: ScrollText, perm: 'AUDIT_LOG_VIEW' },
    ],
  },
  {
    section: 'SYSTEM',
    items: [
      { label: 'Retention & Backups', to: '/careerpilot/admin/retention', icon: HardDrive, perm: 'SECURITY_CONFIG_UPDATE' },
      { label: 'Dynamic Settings', to: '/careerpilot/admin/settings', icon: Sliders, perm: 'DASHBOARD_VIEW' },
    ],
  },
];

export function hasAdminPerm(admin: CPAdminIdentity, perm?: string): boolean {
  if (!perm) return true;
  if (admin.role === 'SUPER_ADMIN') return true;
  return admin.permissions.includes(perm);
}

export function CPAdminLayout({
  admin,
  onLogout,
  children,
}: {
  admin: CPAdminIdentity;
  onLogout: () => void;
  children: ReactNode;
}) {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ADMIN_NAV_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (item) => hasAdminPerm(admin, item.perm) && (!q || item.label.toLowerCase().includes(q))
      ),
    })).filter((g) => g.items.length > 0);
  }, [admin, search]);

  const currentLabel = useMemo(() => {
    for (const g of ADMIN_NAV_GROUPS) {
      const hit = g.items.find((i) => i.to === location.pathname);
      if (hit) return { section: g.section, label: hit.label };
    }
    return { section: 'GENERAL', label: 'Overview' };
  }, [location.pathname]);

  const renderNav = () => (
    <div className="flex h-full flex-col bg-[#171D27] border-r border-[#303B4A]">
      <div className="flex items-center justify-between border-b border-[#303B4A] px-4 py-4">
        <Link to="/careerpilot/admin" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#527FBD]/40 bg-[#527FBD]/15 text-[#9BBCEB]">
            <Settings className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight text-[#F4F6FA]">CareerPilot AI</p>
            <p className="text-[10px] font-medium uppercase tracking-widest text-[#9BBCEB]">Control Center</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded p-1 text-[#A5B0C0] hover:text-[#F4F6FA] lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-3 py-3 border-b border-[#303B4A]/70">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#A5B0C0]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter modules..."
            className="w-full rounded-lg border border-[#303B4A] bg-[#10141C] py-1.5 pl-8 pr-2.5 text-xs text-[#F4F6FA] placeholder-[#A5B0C0]/60 focus:border-[#527FBD] focus:outline-none"
          />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        {filteredGroups.map((group) => (
          <div key={group.section}>
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-[#A5B0C0]/70">
              {group.section}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = location.pathname === item.to;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                      active
                        ? 'bg-[#527FBD]/20 text-[#F4F6FA] border border-[#527FBD]/40'
                        : 'text-[#A5B0C0] border border-transparent hover:bg-[#1D2633] hover:text-[#F4F6FA]'
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#9BBCEB]' : ''}`} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[#303B4A] p-3 space-y-2">
        <div className="rounded-lg border border-[#303B4A] bg-[#10141C] px-3 py-2">
          <p className="truncate text-xs font-medium text-[#F4F6FA]">{admin.fullName}</p>
          <p className="truncate text-[11px] text-[#A5B0C0]">{admin.email}</p>
          <div className="mt-1.5">
            <AdminBadge label={admin.role} tone="accent" />
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Link
            to="/careerpilot"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#303B4A] bg-[#1D2633] px-2 py-1.5 text-[11px] font-medium text-[#A5B0C0] hover:text-[#F4F6FA]"
          >
            <ArrowLeft className="h-3 w-3" />
            User App
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-[#303B4A] bg-[#1D2633] px-2.5 py-1.5 text-[11px] font-medium text-[#A5B0C0] hover:border-rose-500/40 hover:text-rose-200"
            title="Sign out"
          >
            <LogOut className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#10141C] text-[#F4F6FA]">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block sticky top-0 h-screen">{renderNav()}</aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 max-w-[82vw] h-full">{renderNav()}</div>
          <div className="flex-1 bg-black/60" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#303B4A] bg-[#10141C]/95 px-4 py-3 backdrop-blur lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-[#303B4A] bg-[#171D27] p-1.5 text-[#A5B0C0] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[#A5B0C0]">
              <span className="uppercase tracking-wider text-[11px]">{currentLabel.section}</span>
              <span>/</span>
              <span className="font-medium text-[#F4F6FA]">{currentLabel.label}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <AdminBadge label="LEVEL 2 ADMIN" tone="accent" />
          </div>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
