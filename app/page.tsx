'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Issue, IssueStats } from '@/types';
import { AlertTriangle, CheckCircle, Clock, Zap, Plus, TrendingUp } from 'lucide-react';

const MapComponent = dynamic(() => import('@/components/MapComponent'), { ssr: false });

export default function HomePage() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [stats, setStats] = useState<IssueStats | null>(null);
  const [selected, setSelected] = useState<Issue | null>(null);

  useEffect(() => {
    fetch('/api/get-issues')
      .then(r => r.json())
      .then(data => {
        setIssues(data.issues);
        setStats(data.stats);
      });
  }, []);

  const statCards = stats ? [
    { label: 'Total Issues', value: stats.total, icon: AlertTriangle, color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20' },
    { label: 'Critical', value: stats.critical, icon: Zap, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
    { label: 'In Progress', value: stats.inProgress, icon: Clock, color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' },
    { label: 'Resolved', value: stats.resolved, icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/20' },
  ] : [];

  return (
    <div className="flex flex-col h-[calc(100vh-64px)]">
      {/* Stats Bar */}
      <div className="bg-gray-900/80 border-b border-white/5 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            {statCards.map(({ label, value, icon: Icon, color, bg }) => (
              <div key={label} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border ${bg}`}>
                <Icon size={14} className={color} />
                <span className={`font-bold text-sm ${color}`}>{value}</span>
                <span className="text-xs text-gray-500 hidden sm:block">{label}</span>
              </div>
            ))}
          </div>
          <Link
            href="/report"
            className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-400 text-black font-bold text-sm rounded-lg transition-colors"
          >
            <Plus size={15} />
            Report Issue
          </Link>
        </div>
      </div>

      {/* Map + Sidebar */}
      <div className="flex flex-1 overflow-hidden">
        {/* Map */}
        <div className="flex-1 relative">
          <MapComponent issues={issues} onSelect={setSelected} selected={selected} />
        </div>

        {/* Issue Sidebar */}
        <div className="w-80 bg-gray-900 border-l border-white/5 overflow-y-auto hidden lg:block">
          <div className="p-4 border-b border-white/5">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-green-400" />
              <h2 className="font-semibold text-white">Recent Issues</h2>
            </div>
          </div>
          <div className="divide-y divide-white/5">
            {issues.map(issue => (
              <button
                key={issue.id}
                onClick={() => setSelected(issue)}
                className={`w-full text-left p-4 hover:bg-white/5 transition-colors ${selected?.id === issue.id ? 'bg-green-500/10 border-l-2 border-green-500' : ''}`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <span className="text-sm font-medium text-white line-clamp-1">{issue.title}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded font-medium flex-shrink-0 badge-${issue.severity}`}>
                    {issue.severity}
                  </span>
                </div>
                <p className="text-xs text-gray-500 line-clamp-1 mb-2">{issue.location.address}</p>
                <div className="flex items-center justify-between">
                  <span className={`text-xs px-1.5 py-0.5 rounded status-${issue.status}`}>
                    {issue.status.replace('_', ' ')}
                  </span>
                  <span className="text-xs text-gray-600">▲ {issue.upvotes}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Selected Issue Panel */}
      {selected && (
        <div className="absolute bottom-4 left-4 max-w-sm w-full z-[1000] glass-card rounded-xl p-4 border border-white/10 shadow-2xl">
          <div className="flex items-start justify-between mb-2">
            <h3 className="font-semibold text-white text-sm line-clamp-2 flex-1">{selected.title}</h3>
            <button onClick={() => setSelected(null)} className="text-gray-500 hover:text-white ml-2 flex-shrink-0">✕</button>
          </div>
          <p className="text-xs text-gray-400 mb-3">{selected.location.address}</p>
          <div className="flex gap-2 mb-3">
            <span className={`text-xs px-2 py-1 rounded badge-${selected.severity}`}>{selected.severity}</span>
            <span className={`text-xs px-2 py-1 rounded status-${selected.status}`}>{selected.status.replace('_', ' ')}</span>
          </div>
          <div className="bg-white/5 rounded-lg p-3 mb-3">
            <p className="text-xs text-gray-400 mb-1">🤖 AI Assessment</p>
            <p className="text-xs text-gray-300">{selected.aiAnalysis.description}</p>
          </div>
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>📞 {selected.aiAnalysis.authority}</span>
            <span>▲ {selected.upvotes} upvotes</span>
          </div>
        </div>
      )}
    </div>
  );
}