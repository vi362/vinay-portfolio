import { type FormEvent, type ReactNode, useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { cpTokenStore } from '../api/careerPilotApi';
import { cpAdminApi, cpAdminExtractError, type CPAdminIdentity } from './api/cpAdminApi';
import { CPAdminLayout, hasAdminPerm } from './components/CPAdminLayout';
import {
  AdminBanner,
  AdminLoading,
  adminBtnPrimaryCls,
  adminInputCls,
} from './components/CPAdminUI';
import {
  CPAdminActivityPage,
  CPAdminOverviewPage,
  CPAdminRolesPage,
  CPAdminUsageLimitsPage,
  CPAdminUsersPage,
} from './pages/CPAdminOverviewAndAccess';
import {
  CPAdminAIBudgetsPage,
  CPAdminAIModelsPage,
  CPAdminAIProvidersPage,
  CPAdminAgentsPage,
  CPAdminPromptsPage,
  CPAdminRagPage,
} from './pages/CPAdminAIAndPrompts';
import {
  CPAdminAnalyticsPage,
  CPAdminAutomationPage,
  CPAdminFeaturesPage,
  CPAdminHealthPage,
  CPAdminIntegrationsPage,
  CPAdminJobSourcesPage,
  CPAdminMaintenancePage,
  CPAdminMatchingPage,
  CPAdminNotificationsPage,
} from './pages/CPAdminCareerAndOps';
import {
  CPAdminAuditLogsPage,
  CPAdminSecurityPolicyPage,
  CPAdminSessionsPage,
  CPAdminSettingsPage,
} from './pages/CPAdminSecurityAndSystem';

function PermGuard({
  admin,
  perm,
  children,
}: {
  admin: CPAdminIdentity;
  perm: string;
  children: ReactNode;
}) {
  if (!hasAdminPerm(admin, perm)) {
    return (
      <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-200">
        Permission denied: your role ({admin.role}) does not include <span className="font-semibold">{perm}</span>.
      </div>
    );
  }
  return <>{children}</>;
}

export function CPAdminApp() {
  const [admin, setAdmin] = useState<CPAdminIdentity | null>(null);
  const [initialized, setInitialized] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(true);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const status = await cpAdminApi.setupStatus();
        if (!active) return;
        setInitialized(status.initialized);
        if (cpTokenStore.getAccess()) {
          try {
            const me = await cpAdminApi.me();
            if (active) setAdmin(me);
          } catch {
            // Token belongs to regular user or expired; stay on admin sign-in screen
          }
        }
      } catch (e) {
        if (active) setError(cpAdminExtractError(e));
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleBootstrap = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const me = await cpAdminApi.bootstrap({ fullName: fullName.trim() || 'Super Admin', email, password });
      setAdmin(me);
      setInitialized(true);
      setPassword('');
    } catch (err) {
      setError(cpAdminExtractError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const me = await cpAdminApi.login({ email, password });
      setAdmin(me);
      setPassword('');
    } catch (err) {
      cpTokenStore.clear();
      setError(cpAdminExtractError(err, 'Invalid administrator credentials or insufficient role.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await cpAdminApi.logout();
    setAdmin(null);
    setPassword('');
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#10141C] p-6">
        <div className="w-full max-w-md">
          <AdminLoading label="Verifying CareerPilot Admin access..." />
        </div>
      </div>
    );
  }

  if (!admin) {
    const isBootstrap = initialized === false;
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#10141C] px-4 py-10 text-[#F4F6FA]">
        <div className="w-full max-w-md rounded-2xl border border-[#303B4A] bg-[#1D2633] p-7">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#527FBD]/40 bg-[#527FBD]/15 text-[#9BBCEB]">
              {isBootstrap ? <ShieldCheck className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </div>
            <div>
              <h1 className="text-lg font-semibold text-[#F4F6FA]">
                {isBootstrap ? 'Initialize Super Admin' : 'CareerPilot Admin Sign In'}
              </h1>
              <p className="text-xs text-[#A5B0C0]">
                {isBootstrap
                  ? 'First-run setup creates the Level 2 Super Admin account.'
                  : 'Level 2 Control Center • Restricted RBAC access'}
              </p>
            </div>
          </div>

          {error && <AdminBanner tone="error" message={error} onDismiss={() => setError('')} />}

          <form onSubmit={isBootstrap ? handleBootstrap : handleLogin} className="space-y-4 text-xs">
            {isBootstrap && (
              <div>
                <label className="mb-1 block text-[#A5B0C0]">Full Name</label>
                <input
                  className={adminInputCls}
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Vinay Kumar"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-[#A5B0C0]">Email Address</label>
              <input
                type="email"
                className={adminInputCls}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#A5B0C0]">Password</label>
              <input
                type="password"
                className={adminInputCls}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </div>
            <button type="submit" disabled={submitting} className={`${adminBtnPrimaryCls} w-full justify-center py-2.5`}>
              {submitting ? 'Authenticating...' : isBootstrap ? 'Create Super Admin Account' : 'Sign In to Control Center'}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between border-t border-[#303B4A] pt-4 text-[11px] text-[#A5B0C0]">
            <Link to="/careerpilot" className="hover:text-[#F4F6FA]">← CareerPilot User App</Link>
            <Link to="/" className="hover:text-[#F4F6FA]">Portfolio</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <CPAdminLayout admin={admin} onLogout={() => void handleLogout()}>
      <Routes>
        <Route index element={<PermGuard admin={admin} perm="DASHBOARD_VIEW"><CPAdminOverviewPage /></PermGuard>} />
        <Route path="activity" element={<PermGuard admin={admin} perm="DASHBOARD_VIEW"><CPAdminActivityPage /></PermGuard>} />
        <Route path="users" element={<PermGuard admin={admin} perm="USER_VIEW"><CPAdminUsersPage admin={admin} /></PermGuard>} />
        <Route path="admins" element={<PermGuard admin={admin} perm="USER_VIEW"><CPAdminUsersPage admin={admin} adminsOnly /></PermGuard>} />
        <Route path="roles" element={<PermGuard admin={admin} perm="DASHBOARD_VIEW"><CPAdminRolesPage admin={admin} /></PermGuard>} />
        <Route path="limits" element={<PermGuard admin={admin} perm="USER_VIEW"><CPAdminUsageLimitsPage /></PermGuard>} />
        <Route path="ai-providers" element={<PermGuard admin={admin} perm="AI_CONFIG_VIEW"><CPAdminAIProvidersPage admin={admin} /></PermGuard>} />
        <Route path="ai-models" element={<PermGuard admin={admin} perm="AI_CONFIG_VIEW"><CPAdminAIModelsPage admin={admin} /></PermGuard>} />
        <Route path="ai-budgets" element={<PermGuard admin={admin} perm="AI_CONFIG_VIEW"><CPAdminAIBudgetsPage admin={admin} /></PermGuard>} />
        <Route path="agents" element={<PermGuard admin={admin} perm="AGENT_VIEW"><CPAdminAgentsPage admin={admin} /></PermGuard>} />
        <Route path="prompts" element={<PermGuard admin={admin} perm="DASHBOARD_VIEW"><CPAdminPromptsPage admin={admin} /></PermGuard>} />
        <Route path="rag" element={<PermGuard admin={admin} perm="AI_CONFIG_VIEW"><CPAdminRagPage admin={admin} /></PermGuard>} />
        <Route path="job-sources" element={<PermGuard admin={admin} perm="JOB_SOURCE_VIEW"><CPAdminJobSourcesPage admin={admin} /></PermGuard>} />
        <Route path="matching" element={<PermGuard admin={admin} perm="DASHBOARD_VIEW"><CPAdminMatchingPage admin={admin} /></PermGuard>} />
        <Route path="automation" element={<PermGuard admin={admin} perm="DASHBOARD_VIEW"><CPAdminAutomationPage admin={admin} /></PermGuard>} />
        <Route path="notifications" element={<PermGuard admin={admin} perm="DASHBOARD_VIEW"><CPAdminNotificationsPage admin={admin} /></PermGuard>} />
        <Route path="integrations" element={<PermGuard admin={admin} perm="DASHBOARD_VIEW"><CPAdminIntegrationsPage admin={admin} /></PermGuard>} />
        <Route path="analytics" element={<PermGuard admin={admin} perm="ANALYTICS_VIEW"><CPAdminAnalyticsPage /></PermGuard>} />
        <Route path="health" element={<PermGuard admin={admin} perm="DASHBOARD_VIEW"><CPAdminHealthPage /></PermGuard>} />
        <Route path="features" element={<PermGuard admin={admin} perm="DASHBOARD_VIEW"><CPAdminFeaturesPage admin={admin} /></PermGuard>} />
        <Route path="maintenance" element={<PermGuard admin={admin} perm="DASHBOARD_VIEW"><CPAdminMaintenancePage admin={admin} /></PermGuard>} />
        <Route path="security" element={<PermGuard admin={admin} perm="SECURITY_CONFIG_UPDATE"><CPAdminSecurityPolicyPage mode="security" /></PermGuard>} />
        <Route path="sessions" element={<PermGuard admin={admin} perm="USER_VIEW"><CPAdminSessionsPage admin={admin} /></PermGuard>} />
        <Route path="audit-logs" element={<PermGuard admin={admin} perm="AUDIT_LOG_VIEW"><CPAdminAuditLogsPage /></PermGuard>} />
        <Route path="retention" element={<PermGuard admin={admin} perm="SECURITY_CONFIG_UPDATE"><CPAdminSecurityPolicyPage mode="retention" /></PermGuard>} />
        <Route path="settings" element={<PermGuard admin={admin} perm="DASHBOARD_VIEW"><CPAdminSettingsPage admin={admin} /></PermGuard>} />
        <Route path="*" element={<Navigate to="/careerpilot/admin" replace />} />
      </Routes>
    </CPAdminLayout>
  );
}
