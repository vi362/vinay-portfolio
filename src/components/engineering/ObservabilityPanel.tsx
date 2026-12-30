import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { OBSERVABILITY_SAMPLES, OBSERVABILITY_TOOLS } from '../../data/engineeringData';

type RangeKey = '1h' | '6h' | '24h';

export function ObservabilityPanel() {
  const [range, setRange] = useState<RangeKey>('1h');
  const current = OBSERVABILITY_SAMPLES[range];

  const categories = [
    {
      title: 'Application Metrics',
      metrics: [
        { label: 'Requests / min', value: current.summary.requestsPerMin },
        { label: 'Error Rate', value: current.summary.errorRate },
        { label: 'p95 Latency', value: current.summary.p95Latency },
      ],
    },
    {
      title: 'Infrastructure Metrics',
      metrics: [
        { label: 'CPU Utilization', value: current.summary.cpuPct },
        { label: 'Memory Usage', value: current.summary.memoryPct },
        { label: 'Disk / Network', value: `${current.summary.diskPct} · ${current.summary.networkMbps}` },
      ],
    },
    {
      title: 'Database Metrics',
      metrics: [
        { label: 'Connection Pool', value: current.summary.dbPoolPct },
        { label: 'Avg Query Time', value: current.summary.queryMs },
        { label: 'Replica Lag', value: current.summary.replicaLagMs },
      ],
    },
    {
      title: 'Cache & Business Metrics',
      metrics: [
        { label: 'Redis Hit Ratio', value: `${current.summary.cacheHitPct} (${current.summary.redisLatencyMs})` },
        { label: 'Orders / Logins', value: `${current.summary.ordersPerMin}/m · ${current.summary.loginsPerMin}/m` },
        { label: 'Payment Success', value: current.summary.paymentsSuccessPct },
      ],
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h3 className="font-display text-xl font-bold text-ink">
            Monitoring &amp; Observability Preview
          </h3>
          <p className="mt-1 text-xs text-muted">
            Illustrative sample dataset only — these charts demonstrate observability layout and are not live production metrics.
          </p>
        </div>

        <div
          role="group"
          aria-label="Select sample time window"
          className="inline-flex p-1 rounded-lg border border-line bg-surface-subtle self-start sm:self-auto"
        >
          {(['1h', '6h', '24h'] as RangeKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                range === key
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      {/* Grouped sample KPI rows */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {categories.map((cat) => (
          <div key={cat.title} className="p-5 rounded-xl border border-line bg-surface space-y-3">
            <h4 className="font-display text-xs font-semibold text-muted">{cat.title}</h4>
            <dl className="space-y-2.5">
              {cat.metrics.map((m) => (
                <div key={m.label} className="flex items-baseline justify-between gap-2">
                  <dt className="text-xs text-muted">{m.label}</dt>
                  <dd className="font-mono text-xs font-semibold text-ink tabular-nums text-right">
                    {m.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-xl border border-line bg-surface">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h4 className="font-display text-sm font-semibold text-ink">
              Response Latency (p50 vs p95, ms)
            </h4>
            <span className="text-[11px] font-mono text-muted">Sample · {range}</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={current.latencySeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--vk-surface)',
                    borderColor: 'var(--vk-line)',
                    borderRadius: 10,
                    fontSize: 12,
                    color: 'var(--vk-ink)',
                  }}
                />
                <Line type="monotone" dataKey="p95" name="p95 (ms)" stroke="#38BDF8" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="p50" name="p50 (ms)" stroke="#94A3B8" strokeWidth={2} dot={{ r: 2.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-xl border border-line bg-surface">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h4 className="font-display text-sm font-semibold text-ink">
              CPU, Memory &amp; DB Pool (%)
            </h4>
            <span className="text-[11px] font-mono text-muted">Sample · {range}</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={current.resourceSeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--vk-surface)',
                    borderColor: 'var(--vk-line)',
                    borderRadius: 10,
                    fontSize: 12,
                    color: 'var(--vk-ink)',
                  }}
                />
                <Bar dataKey="cpu" name="CPU %" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="memory" name="Memory %" fill="#64748B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="dbPool" name="DB Pool %" fill="#0284C7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Monitoring Stack */}
      <div className="pt-6 border-t border-line">
        <h4 className="font-display text-base font-bold text-ink">
          Observability Stack &amp; Tooling
        </h4>
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {OBSERVABILITY_TOOLS.map((tool) => (
            <div key={tool.name} className="p-4 rounded-xl border border-line bg-surface">
              <h5 className="font-display text-sm font-semibold text-ink">{tool.name}</h5>
              <p className="mt-1.5 text-xs text-muted leading-relaxed">{tool.role}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
