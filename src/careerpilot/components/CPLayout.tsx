import {
  ArrowLeft,
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  Building2,
  CalendarClock,
  Compass,
  FilePenLine,
  FileText,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  MessageSquareCode,
  PlugZap,
  Search,
  Settings,
  ShieldCheck,
  TrendingUp,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useCareerPilotAuth } from '../contexts/CareerPilotAuthContext';

const CP_NAV = [
  { to: '/careerpilot', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/careerpilot/jobs', label: 'Find Jobs', icon: Search },
  { to: '/careerpilot/profiles', label: 'Search Profiles', icon: Layers },
  { to: '/careerpilot/scheduler', label: 'Search Scheduler', icon: CalendarClock },
  { to: '/careerpilot/resumes', label: 'Resume Studio', icon: FileText },
  { to: '/careerpilot/cover-letters', label: 'Cover Letter Studio', icon: FilePenLine },
  { to: '/careerpilot/applications', label: 'Applications', icon: Briefcase },
  { to: '/careerpilot/assistant', label: 'AI Assistant', icon: MessageSquare },
  { to: '/careerpilot/agents', label: 'AI Agents', icon: Bot },
  { to: '/careerpilot/automation', label: 'Automation Center', icon: ShieldCheck },
  { to: '/careerpilot/notifications', label: 'Notifications', icon: Bell },
  { to: '/careerpilot/companies', label: 'Companies', icon: Building2 },
  { to: '/careerpilot/interviews', label: 'Interview Hub', icon: MessageSquareCode },
  { to: '/careerpilot/growth', label: 'Career Growth', icon: TrendingUp },
  { to: '/careerpilot/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/careerpilot/integrations', label: 'Integrations', icon: PlugZap },
  { to: '/careerpilot/settings', label: 'Settings', icon: Settings },
];

export function CPLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useCareerPilotAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#10141C] text-[#F5F6F8] flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-[#262E3D] bg-[#141923] flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-[#262E3D] flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-[#527FBD] flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4 text-[#F5F6F8]" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold tracking-tight text-[#F5F6F8] truncate">CareerPilot AI</p>
              <p className="text-[10px] text-[#9AA5B5] tracking-wide truncate">Discover · Match · Track</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#2C3545] text-[#9AA5B5] hover:text-[#F5F6F8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5" aria-label="CareerPilot navigation">
          {CP_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'bg-[#527FBD]/15 text-[#F5F6F8] border border-[#527FBD]/30'
                      : 'text-[#9AA5B5] border border-transparent hover:text-[#F5F6F8] hover:bg-[#1A202B]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#262E3D] space-y-1.5">
          {user && (
            <div className="px-3 py-2 rounded-lg bg-[#1A202B] border border-[#262E3D]">
              <p className="text-xs font-medium text-[#F5F6F8] truncate">{user.fullName}</p>
              <p className="text-[11px] text-[#9AA5B5] truncate">{user.email}</p>
            </div>
          )}
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#9AA5B5] hover:text-[#F5F6F8] hover:bg-[#1A202B] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Portfolio
          </Link>
          <button
            type="button"
            onClick={() => logout()}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-14 border-b border-[#262E3D] bg-[#10141C]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#2C3545] text-[#9AA5B5] hover:text-[#F5F6F8] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-xs text-[#9AA5B5] truncate">
              Private Career Workspace · Isolated API
            </span>
          </div>
          <Link
            to="/careerpilot/jobs"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C3545] bg-[#1A202B] px-3 py-1.5 text-xs font-medium text-[#F5F6F8] hover:border-[#527FBD]/60 transition-colors whitespace-nowrap"
          >
            <Search className="w-3.5 h-3.5 text-[#527FBD]" />
            Find Jobs
          </Link>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-7 max-w-[1280px] w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
