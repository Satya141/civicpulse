'use client';
import { useEffect, useState } from 'react';
import { Issue } from '@/types';
import { MapPin, ThumbsUp, Phone, Calendar, Search } from 'lucide-react';

function getCountdown(reportedAt: string, estimatedDays: number, now: number) {
  const deadline = new Date(reportedAt).getTime() + estimatedDays * 86400000;
  const diff = deadline - now;
  if (diff <= 0) {
    const abs = -diff;
    const d = Math.floor(abs / 86400000);
    const h = Math.floor((abs % 86400000) / 3600000);
    return { overdue: true, text: `${d}d ${h}h` } as const;
  }
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return { overdue: false, near: diff < 86400000, text: `${d}d ${h}h ${m}m` } as const;
}

const CATEGORY_ICONS: Record<string, string> = {
  pothole: '🕳️', water_leakage: '💧', streetlight: '💡',
  garbage: '🗑️', sewage: '🚰', road_damage: '🛣️',
  encroachment: '⚠️', other: '📍',
};

export default function IssuesPage() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [filtered, setFiltered] = useState<Issue[]>([]);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [upvoting, setUpvoting] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    fetch('/api/get-issues').then(r => r.json()).then(d => {
      setIssues(d.issues);
      setFiltered(d.issues);
    });
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let result = issues;
    if (search) result = result.filter(i =>
      i.title.toLowerCase().includes(search.toLowerCase()) ||
      i.location.address.toLowerCase().includes(search.toLowerCase())
    );
    if (severityFilter !== 'all') result = result.filter(i => i.severity === severityFilter);
    if (statusFilter !== 'all') result = result.filter(i => i.status === statusFilter);
    setFiltered(result);
  }, [search, severityFilter, statusFilter, issues]);

  const handleUpvote = async (id: string) => {
    setUpvoting(id);
    const res = await fetch('/api/get-issues', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    const data = await res.json();
    if (data.issue) {
      setIssues(prev => prev.map(i => i.id === id ? data.issue : i));
    }
    setUpvoting(null);
  };

  const timeAgo = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const h = Math.floor(diff / 3600000);
    const d = Math.floor(h / 24);
    if (d > 0) return `${d}d ago`;
    if (h > 0) return `${h}h ago`;
    return 'Just now';
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white mb-1">All Reported Issues</h1>
        <p className="text-gray-400 text-sm">{filtered.length} issues found in Hyderabad</p>
      </div>

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search issues or locations..."
            className="w-full bg-white/5 border border-white/10 rounded-lg pl-9 pr-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-green-500/50"
          />
        </div>
        <select value={severityFilter} onChange={e => setSeverityFilter(e.target.value)}
          className="bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none">
          <option value="all" className="bg-gray-900">All Severity</option>
          <option value="critical" className="bg-gray-900">Critical</option>
          <option value="high" className="bg-gray-900">High</option>
          <option value="medium" className="bg-gray-900">Medium</option>
          <option value="low" className="bg-gray-900">Low</option>
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none">
          <option value="all" className="bg-gray-900">All Status</option>
          <option value="reported" className="bg-gray-900">Reported</option>
          <option value="verified" className="bg-gray-900">Verified</option>
          <option value="in_progress" className="bg-gray-900">In Progress</option>
          <option value="resolved" className="bg-gray-900">Resolved</option>
        </select>
      </div>

      <div className="space-y-4">
        {filtered.map(issue => (
          <div key={issue.id} className="glass-card rounded-xl p-5 hover:border-white/15 transition-all">
            <div className="flex items-start gap-4">
              <button
                onClick={() => handleUpvote(issue.id)}
                disabled={upvoting === issue.id}
                className="flex flex-col items-center gap-1 flex-shrink-0 group"
              >
                <div className="w-10 h-10 rounded-lg bg-white/5 group-hover:bg-green-500/20 flex items-center justify-center transition-colors">
                  <ThumbsUp size={16} className="text-gray-500 group-hover:text-green-400 transition-colors" />
                </div>
                <span className="text-xs font-bold text-gray-400 group-hover:text-green-400 transition-colors">{issue.upvotes}</span>
              </button>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-start gap-2 mb-2">
                  <span className="text-xl">{CATEGORY_ICONS[issue.category]}</span>
                  <h3 className="font-semibold text-white flex-1">{issue.title}</h3>
                  <span className={`text-xs px-2 py-1 rounded border flex-shrink-0 badge-${issue.severity}`}>
                    {issue.severity}
                  </span>
                  <span className={`text-xs px-2 py-1 rounded flex-shrink-0 status-${issue.status}`}>
                    {issue.status.replace('_', ' ')}
                  </span>
                </div>

                <p className="text-sm text-gray-400 mb-3 line-clamp-2">{issue.description}</p>

                <div className="grid sm:grid-cols-2 gap-2 mb-3">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <MapPin size={12} className="text-gray-600 flex-shrink-0" />
                    <span className="line-clamp-1">{issue.location.address}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <Phone size={12} className="text-gray-600 flex-shrink-0" />
                    <span className="line-clamp-1">{issue.aiAnalysis.authority}</span>
                  </div>
                </div>

                <div className="bg-white/3 rounded-lg p-3">
                  <p className="text-xs text-blue-400 mb-1">🤖 AI Recommendation</p>
                  <p className="text-xs text-gray-400">{issue.aiAnalysis.suggestedAction}</p>
                </div>

                {issue.status !== 'resolved' && (() => {
                  const cd = getCountdown(issue.reportedAt, issue.aiAnalysis.estimatedResolutionDays, now);
                  return cd.overdue ? (
                    <p className="text-xs text-red-400 mt-2 font-medium">⚠️ OVERDUE by {cd.text}</p>
                  ) : (
                    <p className={`text-xs mt-2 font-medium ${cd.near ? 'text-orange-400' : 'text-green-400'}`}>
                      ⏱️ {cd.text} remaining
                    </p>
                  );
                })()}

                <div className="flex items-center justify-between mt-3">
                  <div className="flex gap-1 flex-wrap">
                    {issue.aiAnalysis.tags.slice(0, 3).map(tag => (
                      <span key={tag} className="text-xs bg-white/5 text-gray-500 px-2 py-0.5 rounded-full">#{tag}</span>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-gray-600">
                    <Calendar size={11} />
                    {timeAgo(issue.reportedAt)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-16 text-gray-600">
            <p className="text-4xl mb-3">🔍</p>
            <p className="text-lg font-medium text-gray-400">No issues found</p>
            <p className="text-sm">Try adjusting your filters</p>
          </div>
        )}
      </div>
    </div>
  );
}