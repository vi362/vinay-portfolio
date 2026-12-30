import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  Briefcase,
  FileText,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type {
  CPAdminAuditLog,
  CPAdminDashboardData,
  CPAdminPermissionDef,
  CPAdminRoleDef,
  CPAdminUserSummary,
  CPAiBudgetPolicy,
  CPSecurityEvent,
} from '../../../types/careerpilotAdmin';
import { cpAdminApi, cpAdminExtractError, type CPAdminIdentity } from '../api/cpAdminApi';
import { hasAdminPerm } from '../components/CPAdminLayout';
import {
  AdminBadge,
  AdminBanner,
  AdminCard,
  AdminEmpty,
  AdminKpi,
  AdminLoading,
  AdminPageHeader,
  adminBtnDangerCls,
  adminBtnPrimaryCls,
  adminBtnSecondaryCls,
  adminInputCls,
  statusTone,
} from '../components/CPAdminUI';

export function CPAdminOverviewPage() {
  const [data, setData] = useState<CPAdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await cpAdminApi.dashboard());
    } catch (e) {
      setError(cpAdminExtractError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader
        title="Platform Overview"
        subtitle="Live CareerPilot AI metrics, health indicators, alerts, and recent governance activity."
        actions={
          <button type="button" onClick={() => void load()} className={adminBtnSecondaryCls}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        }
      />
      {error && <AdminBanner tone="error" message={error} onDismiss={() => setError('')} />}

      {data && (
        <>
          {data.alerts.length > 0 && (
            <div className="mb-5 space-y-2">
              {data.alerts.map((a, idx) => (
                <AdminBanner
                  key={idx}
                  tone={a.level === 'error' ? 'error' : 'info'}
                  message={a.message}
                />
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-6">
            <AdminKpi
              label="Total Users"
              value={data.metrics.totalUsers}
              hint={`${data.metrics.activeUsers} active • ${data.metrics.suspendedUsers} restricted`}
              icon={<Users className="h-4 w-4" />}
            />
            <AdminKpi
              label="Jobs Indexed"
              value={data.metrics.totalJobs}
              hint={`${data.metrics.jobsToday} today • ${data.metrics.jobsMatched} matched`}
              icon={<Briefcase className="h-4 w-4" />}
            />
            <AdminKpi
              label="Applications"
              value={data.metrics.applicationsSubmitted}
              hint={`${data.metrics.applicationsPrepared} prepared • ${data.metrics.interviews} interviews`}
              icon={<FileText className="h-4 w-4" />}
            />
            <AdminKpi
              label="Active Agents"
              value={data.metrics.activeAgents}
              hint={`${data.metrics.failedAgentRuns} failed runs • ${data.metrics.totalTokensUsed} tokens`}
              icon={<Bot className="h-4 w-4" />}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 mb-6">
            <AdminCard
              title="Application Status Breakdown"
              subtitle="Live count of user-tracked applications by stage"
              className="lg:col-span-2"
            >
              {data.applicationBreakdown.length === 0 ? (
                <AdminEmpty
                  title="No applications tracked yet"
                  subtitle="Once users submit or prepare applications, stage counts will appear here."
                />
              ) : (
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.applicationBreakdown}>
                      <CartesianGrid stroke="#303B4A" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="status" stroke="#A5B0C0" fontSize={11} />
                      <YAxis stroke="#A5B0C0" fontSize={11} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#171D27',
                          borderColor: '#303B4A',
                          borderRadius: 8,
                          color: '#F4F6FA',
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="count" fill="#527FBD" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </AdminCard>

            <AdminCard title="Infrastructure Health" subtitle="Current runtime status">
              <div className="space-y-3">
                {[
                  { name: 'Database Store', ...data.health.database },
                  { name: 'Redis Cache', ...data.health.redis },
                  { name: 'Async Queue', ...data.health.queue },
                ].map((h) => (
                  <div
                    key={h.name}
                    className="rounded-lg border border-[#303B4A] bg-[#10141C] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#F4F6FA]">{h.name}</span>
                      <AdminBadge label={h.status} tone={statusTone(h.status)} />
                    </div>
                    <p className="mt-1 text-[11px] text-[#A5B0C0]">{h.detail}</p>
                  </div>
                ))}
                <div className="rounded-lg border border-[#303B4A] bg-[#10141C] p-3 flex items-center justify-between">
                  <span className="text-xs font-medium text-[#F4F6FA]">Internal Maintenance</span>
                  <AdminBadge
                    label={data.health.maintenanceActive ? 'ACTIVE' : 'OFF'}
                    tone={data.health.maintenanceActive ? 'warning' : 'success'}
                  />
                </div>
              </div>
            </AdminCard>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <AdminCard title="Recent Admin Audits" subtitle="Latest privileged configuration changes">
              {data.recentAudits.length === 0 ? (
                <AdminEmpty title="No audit logs yet" subtitle="Administrative changes are recorded automatically." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#303B4A] text-[11px] uppercase text-[#A5B0C0]">
                      <tr>
                        <th className="py-2 pr-3">Action</th>
                        <th className="py-2 pr-3">Actor</th>
                        <th className="py-2 pr-3">Result</th>
                        <th className="py-2">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#303B4A]/50">
                      {data.recentAudits.map((a) => (
                        <tr key={a.id}>
                          <td className="py-2 pr-3 font-medium text-[#F4F6FA]">{a.action}</td>
                          <td className="py-2 pr-3 text-[#A5B0C0]">{a.adminEmail}</td>
                          <td className="py-2 pr-3">
                            <AdminBadge label={a.result} tone={statusTone(a.result)} />
                          </td>
                          <td className="py-2 text-[#A5B0C0] whitespace-nowrap">
                            {new Date(a.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </AdminCard>

            <AdminCard title="Recent Agent Executions" subtitle="Latest AI workflow runs across users">
              {data.recentAgentRuns.length === 0 ? (
                <AdminEmpty title="No agent runs recorded" subtitle="Agent activity appears as users run workflows." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#303B4A] text-[11px] uppercase text-[#A5B0C0]">
                      <tr>
                        <th className="py-2 pr-3">Agent</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 pr-3">Duration</th>
                        <th className="py-2">Summary</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#303B4A]/50">
                      {data.recentAgentRuns.map((run) => (
                        <tr key={run.id}>
                          <td className="py-2 pr-3 font-medium text-[#F4F6FA] whitespace-nowrap">{run.agentName}</td>
                          <td className="py-2 pr-3">
                            <AdminBadge label={run.status} tone={statusTone(run.status)} />
                          </td>
                          <td className="py-2 pr-3 tabular-nums text-[#A5B0C0]">{run.durationMs}ms</td>
                          <td className="py-2 text-[#A5B0C0] max-w-[200px] truncate">{run.summary}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </AdminCard>
          </div>
        </>
      )}
    </div>
  );
}

export function CPAdminActivityPage() {
  const [audits, setAudits] = useState<CPAdminAuditLog[]>([]);
  const [events, setEvents] = useState<CPSecurityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await cpAdminApi.activity();
      setAudits(res.audits);
      setEvents(res.securityEvents);
    } catch (e) {
      setError(cpAdminExtractError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader
        title="Activity Center"
        subtitle="Chronological stream of privileged actions and security events."
        actions={
          <button type="button" onClick={() => void load()} className={adminBtnSecondaryCls}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        }
      />
      {error && <AdminBanner tone="error" message={error} onDismiss={() => setError('')} />}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AdminCard
          title="Security Events"
          subtitle="Bootstrap, permission denials, and auth alerts"
          action={<ShieldAlert className="h-4 w-4 text-[#527FBD]" />}
        >
          {events.length === 0 ? (
            <AdminEmpty title="No security events" subtitle="No security alerts have been logged." />
          ) : (
            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {events.map((ev) => (
                <div key={ev.id} className="rounded-lg border border-[#303B4A] bg-[#10141C] p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#F4F6FA]">{ev.eventType}</span>
                    <AdminBadge label={ev.severity} tone={statusTone(ev.severity)} />
                  </div>
                  <p className="mt-1 text-[#A5B0C0]">{ev.detail}</p>
                  <p className="mt-1 text-[11px] text-[#A5B0C0]/70">{new Date(ev.createdAt).toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </AdminCard>

        <AdminCard
          title="Recent Administrative Actions"
          subtitle="Latest 50 audit entries"
          action={<Activity className="h-4 w-4 text-[#527FBD]" />}
        >
          {audits.length === 0 ? (
            <AdminEmpty title="No audit actions yet" subtitle="Admin updates will appear in real time." />
          ) : (
            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {audits.map((a) => (
                <div key={a.id} className="rounded-lg border border-[#303B4A] bg-[#10141C] p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#F4F6FA]">{a.action}</span>
                    <AdminBadge label={a.module} tone="accent" />
                  </div>
                  <p className="mt-1 text-[#A5B0C0]">
                    {a.adminEmail} ({a.adminRole}) {a.resourceId ? `• ${a.resourceId}` : ''}
                  </p>
                  <p className="mt-1 text-[11px] text-[#A5B0C0]/70">{new Date(a.createdAt).toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </AdminCard>
      </div>
    </div>
  );
}

export function CPAdminUsersPage({
  admin,
  adminsOnly = false,
}: {
  admin: CPAdminIdentity;
  adminsOnly?: boolean;
}) {
  const [users, setUsers] = useState<CPAdminUserSummary[]>([]);
  const [roles, setRoles] = useState<CPAdminRoleDef[]>([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const canUpdate = hasAdminPerm(admin, 'USER_UPDATE');
  const canSuspend = hasAdminPerm(admin, 'USER_SUSPEND');
  const isSuper = admin.role === 'SUPER_ADMIN';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [uList, rList] = await Promise.all([
        cpAdminApi.users.list({ q: q || undefined, status: statusFilter || undefined }),
        cpAdminApi.roles.list(),
      ]);
      setUsers(adminsOnly ? uList.filter((u) => u.role !== 'USER') : uList);
      setRoles(rList);
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter, adminsOnly]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRoleChange = async (userId: string, role: string) => {
    try {
      await cpAdminApi.users.update(userId, { role });
      setMsg({ tone: 'success', text: `Updated role to ${role}.` });
      void load();
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  const handleToggleVerify = async (u: CPAdminUserSummary) => {
    try {
      await cpAdminApi.users.update(u.id, { emailVerified: !u.emailVerified });
      setMsg({ tone: 'success', text: `${u.email} verification updated.` });
      void load();
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  const handleSuspend = async (u: CPAdminUserSummary, block: boolean) => {
    try {
      await cpAdminApi.users.suspend(u.id, { block, reason: 'Admin Control Center action' });
      setMsg({ tone: 'success', text: `${u.email} ${block ? 'blocked' : 'suspended'} and sessions revoked.` });
      void load();
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  const handleReactivate = async (u: CPAdminUserSummary) => {
    try {
      await cpAdminApi.users.reactivate(u.id);
      setMsg({ tone: 'success', text: `${u.email} reactivated.` });
      void load();
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  const handleRevoke = async (u: CPAdminUserSummary) => {
    try {
      const r = await cpAdminApi.users.revokeSessions(u.id);
      setMsg({ tone: 'success', text: `Revoked ${r.revokedSessions} active session(s) for ${u.email}.` });
      void load();
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  return (
    <div>
      <AdminPageHeader
        title={adminsOnly ? 'Admin Management' : 'User Management'}
        subtitle={
          adminsOnly
            ? 'Review privileged administrator accounts and RBAC role assignments.'
            : 'Search users, manage account status, verify emails, and revoke active sessions.'
        }
        actions={
          <button type="button" onClick={() => void load()} className={adminBtnSecondaryCls}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        }
      />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      <AdminCard>
        <div className="mb-4 flex flex-wrap gap-3">
          <input
            className={`${adminInputCls} max-w-xs`}
            placeholder="Search by name or email..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select
            className={`${adminInputCls} max-w-[180px]`}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="BLOCKED">Blocked</option>
          </select>
        </div>

        {loading ? (
          <AdminLoading />
        ) : users.length === 0 ? (
          <AdminEmpty
            title="No matching accounts"
            subtitle={adminsOnly ? 'No administrator accounts matched this filter.' : 'No CareerPilot accounts exist yet.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#303B4A] text-[11px] uppercase text-[#A5B0C0]">
                <tr>
                  <th className="py-2.5 pr-3">Account</th>
                  <th className="py-2.5 pr-3">Role</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 pr-3">Verified</th>
                  <th className="py-2.5 pr-3">Usage</th>
                  <th className="py-2.5 pr-3">Sessions</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#303B4A]/50">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-3">
                      <p className="font-medium text-[#F4F6FA]">{u.fullName}</p>
                      <p className="text-[11px] text-[#A5B0C0]">{u.email}</p>
                    </td>
                    <td className="py-3 pr-3">
                      {isSuper ? (
                        <select
                          className="rounded border border-[#303B4A] bg-[#10141C] px-2 py-1 text-[11px] text-[#F4F6FA]"
                          value={u.role}
                          onChange={(e) => void handleRoleChange(u.id, e.target.value)}
                        >
                          <option value="USER">USER</option>
                          {roles.map((r) => (
                            <option key={r.id} value={r.name}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <AdminBadge label={u.role} tone="accent" />
                      )}
                    </td>
                    <td className="py-3 pr-3">
                      <AdminBadge label={u.accountStatus} tone={statusTone(u.accountStatus)} />
                    </td>
                    <td className="py-3 pr-3">
                      <button
                        type="button"
                        disabled={!canUpdate}
                        onClick={() => void handleToggleVerify(u)}
                        className="disabled:opacity-60"
                      >
                        <AdminBadge
                          label={u.emailVerified ? 'VERIFIED' : 'UNVERIFIED'}
                          tone={u.emailVerified ? 'success' : 'neutral'}
                        />
                      </button>
                    </td>
                    <td className="py-3 pr-3 text-[#A5B0C0] whitespace-nowrap">
                      {u.usage.jobsCount}J / {u.usage.resumesCount}R / {u.usage.applicationsCount}A
                    </td>
                    <td className="py-3 pr-3 tabular-nums text-[#F4F6FA]">{u.activeSessions}</td>
                    <td className="py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {canSuspend && u.activeSessions > 0 && (
                          <button
                            type="button"
                            onClick={() => void handleRevoke(u)}
                            className="rounded border border-[#303B4A] bg-[#171D27] px-2 py-1 text-[11px] text-[#A5B0C0] hover:text-[#F4F6FA]"
                          >
                            Revoke
                          </button>
                        )}
                        {canSuspend && u.accountStatus === 'ACTIVE' && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleSuspend(u, false)}
                              className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[11px] text-amber-200"
                            >
                              <UserX className="h-3 w-3" />
                              Suspend
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSuspend(u, true)}
                              className="rounded border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-[11px] text-rose-200"
                            >
                              Block
                            </button>
                          </>
                        )}
                        {canSuspend && u.accountStatus !== 'ACTIVE' && (
                          <button
                            type="button"
                            onClick={() => void handleReactivate(u)}
                            className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[11px] text-emerald-200"
                          >
                            <UserCheck className="h-3 w-3" />
                            Reactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}

export function CPAdminRolesPage({ admin }: { admin: CPAdminIdentity }) {
  const [roles, setRoles] = useState<CPAdminRoleDef[]>([]);
  const [perms, setPerms] = useState<CPAdminPermissionDef[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [newName, setNewName] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const canManage = hasAdminPerm(admin, 'ROLE_MANAGE');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rList, pList] = await Promise.all([cpAdminApi.roles.list(), cpAdminApi.roles.permissions()]);
      setRoles(rList);
      setPerms(pList);
      setSelectedId((prev) => (prev && rList.some((x) => x.id === prev) ? prev : rList[0]?.id || ''));
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = roles.find((r) => r.id === selectedId);

  const togglePerm = async (code: string) => {
    if (!selected || !canManage || selected.name === 'SUPER_ADMIN') return;
    const next = selected.permissions.includes(code)
      ? selected.permissions.filter((p) => p !== code)
      : [...selected.permissions, code];
    try {
      const updated = await cpAdminApi.roles.setPermissions(selected.id, next);
      setRoles((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setMsg({ tone: 'success', text: `Saved permissions for ${updated.name}.` });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    try {
      const created = await cpAdminApi.roles.create({
        name: newName,
        label: newLabel || newName,
        description: newDesc,
        permissions: ['DASHBOARD_VIEW'],
      });
      setRoles((prev) => [...prev, created]);
      setSelectedId(created.id);
      setNewName('');
      setNewLabel('');
      setNewDesc('');
      setMsg({ tone: 'success', text: `Created custom role ${created.name}.` });
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await cpAdminApi.roles.remove(id);
      setMsg({ tone: 'success', text: 'Custom role deleted.' });
      void load();
    } catch (e) {
      setMsg({ tone: 'error', text: cpAdminExtractError(e) });
    }
  };

  if (loading) return <AdminLoading />;

  const modules = Array.from(new Set(perms.map((p) => p.module)));

  return (
    <div>
      <AdminPageHeader
        title="Roles & Permissions"
        subtitle="Manage granular RBAC policies across CareerPilot Level 2 administrators."
      />
      {msg && <AdminBanner tone={msg.tone} message={msg.text} onDismiss={() => setMsg(null)} />}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-4">
          <AdminCard title="Configured Roles" subtitle={`${roles.length} roles`}>
            <div className="space-y-2">
              {roles.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedId(r.id)}
                  className={`w-full rounded-lg border p-3 text-left transition ${
                    r.id === selectedId
                      ? 'border-[#527FBD] bg-[#527FBD]/15'
                      : 'border-[#303B4A] bg-[#10141C] hover:border-[#527FBD]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#F4F6FA]">{r.label}</span>
                    <AdminBadge label={r.isSystem ? 'SYSTEM' : 'CUSTOM'} tone={r.isSystem ? 'accent' : 'neutral'} />
                  </div>
                  <p className="mt-1 text-[11px] text-[#A5B0C0]">{r.name}</p>
                </button>
              ))}
            </div>
          </AdminCard>

          {canManage && (
            <AdminCard title="Create Custom Role">
              <div className="space-y-2.5">
                <input
                  className={adminInputCls}
                  placeholder="ROLE_CODE (e.g. OPS_REVIEWER)"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
                <input
                  className={adminInputCls}
                  placeholder="Display Label"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                />
                <input
                  className={adminInputCls}
                  placeholder="Description"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
                <button type="button" onClick={() => void handleCreate()} className={`${adminBtnPrimaryCls} w-full justify-center`}>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Create Role
                </button>
              </div>
            </AdminCard>
          )}
        </div>

        <AdminCard
          title={selected ? `${selected.label} (${selected.name})` : 'Select a role'}
          subtitle={selected?.description}
          className="lg:col-span-2"
          action={
            selected && !selected.isSystem && canManage ? (
              <button type="button" onClick={() => void handleDelete(selected.id)} className={adminBtnDangerCls}>
                <Trash2 className="h-3.5 w-3.5" />
                Delete Role
              </button>
            ) : undefined
          }
        >
          {selected && (
            <div className="space-y-5">
              {selected.name === 'SUPER_ADMIN' && (
                <AdminBanner
                  tone="info"
                  message="SUPER_ADMIN permanently retains every permission to prevent accidental lockout."
                />
              )}
              {modules.map((mod) => (
                <div key={mod}>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A5B0C0]">{mod}</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {perms
                      .filter((p) => p.module === mod)
                      .map((p) => {
                        const checked = selected.name === 'SUPER_ADMIN' || selected.permissions.includes(p.code);
                        return (
                          <label
                            key={p.code}
                            className="flex items-start gap-2.5 rounded-lg border border-[#303B4A] bg-[#10141C] p-2.5 text-xs cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={!canManage || selected.name === 'SUPER_ADMIN'}
                              onChange={() => void togglePerm(p.code)}
                              className="mt-0.5 accent-[#527FBD]"
                            />
                            <div>
                              <p className="font-medium text-[#F4F6FA]">{p.code}</p>
                              <p className="text-[11px] text-[#A5B0C0]">{p.description}</p>
                            </div>
                          </label>
                        );
                      })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminCard>
      </div>
    </div>
  );
}

export function CPAdminUsageLimitsPage() {
  const [users, setUsers] = useState<CPAdminUserSummary[]>([]);
  const [budget, setBudget] = useState<CPAiBudgetPolicy | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    void (async () => {
      try {
        const [uList, b] = await Promise.all([cpAdminApi.users.list(), cpAdminApi.ai.getBudgets().catch(() => null)]);
        setUsers(uList);
        setBudget(b);
      } catch (e) {
        setError(cpAdminExtractError(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <AdminLoading />;

  return (
    <div>
      <AdminPageHeader
        title="Usage & Quotas"
        subtitle="Per-account resource consumption alongside global daily token limits."
      />
      {error && <AdminBanner tone="error" message={error} onDismiss={() => setError('')} />}

      {budget && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-6">
          <AdminKpi label="Per-User Daily Tokens" value={budget.perUserDailyTokens.toLocaleString()} />
          <AdminKpi label="Global Daily Tokens" value={budget.dailyTokenLimit.toLocaleString()} />
          <AdminKpi label="Hard Limit Mode" value={budget.hardLimitEnabled ? 'ENFORCED' : 'SOFT WARN'} />
        </div>
      )}

      <AdminCard title="Account Resource Usage" subtitle="Live counts directly from user workspaces">
        {users.length === 0 ? (
          <AdminEmpty title="No users found" subtitle="Per-user usage metrics appear once accounts register." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#303B4A] text-[11px] uppercase text-[#A5B0C0]">
                <tr>
                  <th className="py-2 pr-3">User</th>
                  <th className="py-2 pr-3">Jobs</th>
                  <th className="py-2 pr-3">Resumes</th>
                  <th className="py-2 pr-3">Cover Letters</th>
                  <th className="py-2 pr-3">Applications</th>
                  <th className="py-2">Agent Runs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#303B4A]/50">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-[#F4F6FA]">{u.fullName}</p>
                      <p className="text-[11px] text-[#A5B0C0]">{u.email}</p>
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums">{u.usage.jobsCount}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{u.usage.resumesCount}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{u.usage.coverLettersCount}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{u.usage.applicationsCount}</td>
                    <td className="py-2.5 tabular-nums">{u.usage.agentRunsCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}
