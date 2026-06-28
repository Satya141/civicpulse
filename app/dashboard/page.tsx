'use client';
import { useEffect, useState } from 'react';
import { Issue, IssueStats } from '@/types';
import { RefreshCw, MapPin, Phone, Zap } from 'lucide-react';

const CAT: Record<string, { icon: string; label: string }> = {
  pothole:       { icon: '🕳️', label: 'Pothole' },
  water_leakage: { icon: '💧', label: 'Water Leakage' },
  streetlight:   { icon: '💡', label: 'Street Light' },
  garbage:       { icon: '🗑️', label: 'Garbage' },
  sewage:        { icon: '🚰', label: 'Sewage' },
  road_damage:   { icon: '🛣️', label: 'Road Damage' },
  encroachment:  { icon: '⚠️', label: 'Encroachment' },
  other:         { icon: '📍', label: 'Other' },
};

const SEV: Record<string, { color: string; bg: string; border: string; label: string }> = {
  critical: { color: '#ef4444', bg: 'rgba(239,68,68,0.08)',  border: '#ef444440', label: 'CRITICAL' },
  high:     { color: '#f97316', bg: 'rgba(249,115,22,0.06)', border: '#f9731630', label: 'HIGH'     },
  medium:   { color: '#eab308', bg: 'rgba(234,179,8,0.06)',  border: '#eab30830', label: 'MEDIUM'   },
  low:      { color: '#22c55e', bg: 'rgba(34,197,94,0.06)',  border: '#22c55e30', label: 'LOW'      },
};

function ago(iso: string) {
  const d = Date.now() - new Date(iso).getTime();
  const h = Math.floor(d / 3600000);
  if (h >= 24) return `${Math.floor(h / 24)}d`;
  if (h >= 1)  return `${h}h`;
  return `${Math.floor(d / 60000)}m`;
}

function getHealth(issues: Issue[]) {
  const open = issues.filter(i => i.status !== 'resolved');
  const score = Math.max(0,
    100
    - open.filter(i => i.severity === 'critical').length * 25
    - open.filter(i => i.severity === 'high').length * 10
    - open.filter(i => i.severity === 'medium').length * 4
    - open.filter(i => i.severity === 'low').length * 1
  );
  if (score >= 80) return { score, label: 'GOOD',     color: '#22c55e' };
  if (score >= 55) return { score, label: 'FAIR',     color: '#eab308' };
  if (score >= 35) return { score, label: 'MODERATE', color: '#f97316' };
  return               { score, label: 'CRITICAL',  color: '#ef4444' };
}

export default function DashboardPage() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [stats,  setStats]  = useState<IssueStats | null>(null);
  const [time,   setTime]   = useState(new Date());

  const load = () =>
    fetch('/api/get-issues').then(r => r.json()).then(d => {
      setIssues(d.issues); setStats(d.stats);
    });

  useEffect(() => { load(); }, []);
  useEffect(() => { const id = setInterval(() => setTime(new Date()), 30000); return () => clearInterval(id); }, []);

  const catCounts  = issues.reduce((a, i) => ({ ...a, [i.category]: (a[i.category] || 0) + 1 }), {} as Record<string, number>);
  const topCats    = Object.entries(catCounts).sort((a, b) => b[1] - a[1]);
  const maxCat     = topCats[0]?.[1] || 1;
  const health     = getHealth(issues);
  const open       = issues.filter(i => i.status !== 'resolved');
  const critical   = issues.filter(i => i.severity === 'critical');
  const avgEta     = open.length ? (open.reduce((s, i) => s + i.aiAnalysis.estimatedResolutionDays, 0) / open.length).toFixed(1) : null;

  return (
    <div className="min-h-screen" style={{ background: '#07070f' }}>

      {/* Top ops bar */}
      <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }} className="px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-green-400 pulse-dot" />
          <span className="text-xs font-mono text-gray-500 tracking-[0.2em] uppercase">CivicPulse · Ops Center · Hyderabad</span>
        </div>
        <div className="flex items-center gap-5 font-mono text-xs text-gray-600">
          <span>{time.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
          <span className="text-gray-400">{time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
          <button onClick={load} className="flex items-center gap-1.5 hover:text-green-400 transition-colors">
            <RefreshCw size={10} /> SYNC
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6 space-y-5">

        {/* ── Metric row ── */}
        <div className="grid grid-cols-4 gap-4">

          {/* City Health Score */}
          <div className="relative rounded-2xl p-5 overflow-hidden" style={{ border: `1px solid ${health.color}30`, background: `radial-gradient(ellipse at 80% 10%, ${health.color}12 0%, transparent 60%)` }}>
            <p className="text-xs font-mono tracking-widest uppercase mb-4" style={{ color: `${health.color}90` }}>City Health</p>
            <p className="text-6xl font-black leading-none" style={{ color: health.color }}>{health.score}</p>
            <p className="text-xs font-mono text-gray-600 mt-1">/ 100</p>
            <span className="inline-block mt-3 text-xs font-mono font-bold px-2.5 py-1 rounded-lg tracking-widest" style={{ color: health.color, background: `${health.color}18`, border: `1px solid ${health.color}30` }}>
              {health.label}
            </span>
          </div>

          <div className="rounded-2xl p-5" style={{ border: '1px solid rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.02)' }}>
            <p className="text-xs font-mono text-gray-600 tracking-widest uppercase mb-4">Open Issues</p>
            <p className="text-6xl font-black text-white leading-none">{open.length}</p>
            <p className="text-xs text-gray-600 mt-3 font-mono">{stats?.total || 0} total reported</p>
          </div>

          <div className="rounded-2xl p-5 relative overflow-hidden" style={{ border: '1px solid rgba(239,68,68,0.25)', background: 'rgba(239,68,68,0.05)' }}>
            <div className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-10" style={{ background: '#ef4444', filter: 'blur(30px)', transform: 'translate(30%,-30%)' }} />
            <p className="text-xs font-mono tracking-widest uppercase mb-4 text-red-500/60">Critical</p>
            <p className="text-6xl font-black text-red-400 leading-none">{stats?.critical || 0}</p>
            <p className="text-xs text-gray-600 mt-3 font-mono">need urgent action</p>
          </div>

          <div className="rounded-2xl p-5" style={{ border: '1px solid rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.02)' }}>
            <p className="text-xs font-mono text-gray-600 tracking-widest uppercase mb-4">Avg Resolution</p>
            <div className="flex items-end gap-2 leading-none">
              <p className="text-6xl font-black text-white">{avgEta ?? '—'}</p>
              {avgEta && <p className="text-lg text-gray-500 mb-1">days</p>}
            </div>
            <p className="text-xs text-gray-600 mt-3 font-mono">{stats?.resolved || 0} resolved</p>
          </div>
        </div>

        {/* ── Critical alert strip ── */}
        {critical.length > 0 && (
          <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(239,68,68,0.3)', boxShadow: '0 0 40px rgba(239,68,68,0.08)' }}>
            <div className="flex items-center gap-2.5 px-5 py-2.5" style={{ background: 'rgba(239,68,68,0.12)', borderBottom: '1px solid rgba(239,68,68,0.2)' }}>
              <Zap size={12} className="text-red-400" />
              <span className="text-xs font-mono font-bold text-red-400 tracking-[0.15em] uppercase">{critical.length} Critical Alert{critical.length > 1 ? 's' : ''} — Immediate Response Required</span>
            </div>
            <div className="grid gap-0 divide-y divide-white/5" style={{ gridTemplateColumns: `repeat(${Math.min(critical.length, 2)}, 1fr)` }}>
              {critical.map(issue => (
                <div key={issue.id} className="flex items-start gap-3 px-5 py-4" style={{ borderRight: '1px solid rgba(255,255,255,0.05)' }}>
                  <span className="text-2xl mt-0.5">{CAT[issue.category]?.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{issue.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5 truncate flex items-center gap-1"><MapPin size={9} />{issue.location.address}</p>
                    <p className="text-xs text-gray-600 mt-1 flex items-center gap-1"><Phone size={9} />{issue.aiAnalysis.authority} · {issue.aiAnalysis.authorityContact}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-black text-red-400 font-mono">{issue.aiAnalysis.estimatedResolutionDays}d ETA</p>
                    <p className="text-xs text-gray-600 mt-1">{ago(issue.reportedAt)} ago</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Main area: feed + sidebar ── */}
        <div className="grid lg:grid-cols-5 gap-4">

          {/* Activity feed — 3 cols */}
          <div className="lg:col-span-3">
            <p className="text-xs font-mono text-gray-600 tracking-[0.15em] uppercase mb-3">Live Issue Feed</p>
            <div className="space-y-1.5">
              {issues.map(issue => {
                const s = SEV[issue.severity] || SEV.low;
                return (
                  <div key={issue.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
                    style={{ borderLeft: `3px solid ${s.color}`, background: s.bg, border: `1px solid ${s.border}`, borderLeftColor: s.color, borderLeftWidth: 3 }}>
                    <span className="text-lg flex-shrink-0">{CAT[issue.category]?.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white font-medium truncate">{issue.title}</p>
                      <p className="text-xs text-gray-500 truncate">{issue.location.address}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="text-xs font-mono font-bold" style={{ color: s.color }}>{s.label}</span>
                      <span className="text-xs text-gray-600 font-mono w-6 text-right">{ago(issue.reportedAt)}</span>
                    </div>
                  </div>
                );
              })}
              {issues.length === 0 && (
                <div className="text-center py-16 text-gray-700">
                  <p className="text-4xl mb-3">📭</p>
                  <p className="font-mono text-sm">No issues reported yet</p>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar — 2 cols */}
          <div className="lg:col-span-2 space-y-5">

            {/* Category */}
            <div className="rounded-2xl p-5" style={{ border: '1px solid rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.02)' }}>
              <p className="text-xs font-mono text-gray-600 tracking-[0.15em] uppercase mb-4">By Category</p>
              <div className="space-y-3">
                {topCats.map(([cat, count]) => (
                  <div key={cat} className="flex items-center gap-3">
                    <span className="text-base w-5 flex-shrink-0">{CAT[cat]?.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-gray-400">{CAT[cat]?.label}</span>
                        <span className="font-mono font-bold text-white">{count}</span>
                      </div>
                      <div className="h-1 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
                        <div className="h-full rounded-full" style={{ width: `${(count / maxCat) * 100}%`, background: 'linear-gradient(90deg,#22c55e,#3b82f6)' }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Severity */}
            <div className="rounded-2xl p-5" style={{ border: '1px solid rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.02)' }}>
              <p className="text-xs font-mono text-gray-600 tracking-[0.15em] uppercase mb-4">Severity Breakdown</p>
              <div className="space-y-3">
                {(['critical', 'high', 'medium', 'low'] as const).map(sev => {
                  const cnt = issues.filter(i => i.severity === sev).length;
                  const pct = issues.length ? (cnt / issues.length) * 100 : 0;
                  const s = SEV[sev];
                  return (
                    <div key={sev} className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold w-14 flex-shrink-0" style={{ color: s.color }}>{s.label}</span>
                      <div className="flex-1 h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
                        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: s.color }} />
                      </div>
                      <span className="font-mono text-xs text-white font-bold w-4 text-right">{cnt}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Status */}
            <div className="rounded-2xl p-5" style={{ border: '1px solid rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.02)' }}>
              <p className="text-xs font-mono text-gray-600 tracking-[0.15em] uppercase mb-4">Pipeline Status</p>
              <div className="space-y-2">
                {[
                  { k: 'reported',    label: 'Reported',    color: '#6b7280' },
                  { k: 'verified',    label: 'Verified',    color: '#3b82f6' },
                  { k: 'in_progress', label: 'In Progress', color: '#eab308' },
                  { k: 'resolved',    label: 'Resolved',    color: '#22c55e' },
                ].map(({ k, label, color }) => {
                  const cnt = issues.filter(i => i.status === k).length;
                  return (
                    <div key={k} className="flex items-center justify-between py-1">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: color }} />
                        <span className="text-xs text-gray-400">{label}</span>
                      </div>
                      <span className="font-mono text-sm font-bold text-white">{cnt}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
