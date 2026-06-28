'use client';
import { useEffect, useState } from 'react';
import { AlertTriangle, Zap, MapPin, Clock, TrendingUp, Copy, CheckCircle } from 'lucide-react';

interface Escalation {
  issue: {
    id: string;
    title: string;
    severity: string;
    location: { address: string; ward?: string };
    aiAnalysis: { authority: string; description: string };
    upvotes: number;
  };
  hoursOpen: number;
  daysOpen: number;
  escalationAuthority: string;
  escalationLetter: string;
  urgencyScore: number;
}

interface Hotspot {
  zone: string;
  count: number;
  categories: string[];
  riskLevel: string;
  prediction: string;
}

export default function AgentPage() {
  const [escalations, setEscalations] = useState<Escalation[]>([]);
  const [hotspots, setHotspots] = useState<Hotspot[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/escalate').then(r => r.json()),
      fetch('/api/hotspots').then(r => r.json()),
    ]).then(([escData, hotData]) => {
      setEscalations(escData.escalations || []);
      setHotspots(hotData.hotspots || []);
      setLoading(false);
    });
  }, []);

  const copyLetter = (id: string, letter: string) => {
    navigator.clipboard.writeText(letter);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const RISK_COLORS: Record<string, string> = {
    high: 'text-red-400 bg-red-500/10 border-red-500/30',
    medium: 'text-orange-400 bg-orange-500/10 border-orange-500/30',
    low: 'text-green-400 bg-green-500/10 border-green-500/30',
  };

  const CATEGORY_ICONS: Record<string, string> = {
    pothole: '🕳️', water_leakage: '💧', streetlight: '💡',
    garbage: '🗑️', sewage: '🚰', road_damage: '🛣️',
    encroachment: '⚠️', other: '📍',
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-green-500/30 border-t-green-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400">CivicPulse AI Agent is analyzing...</p>
          <p className="text-xs text-gray-600 mt-1">Scanning all issues for escalations and hotspots</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-purple-500/20 rounded-xl flex items-center justify-center">
            <Zap size={20} className="text-purple-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">CivicPulse AI Agent</h1>
            <p className="text-gray-400 text-sm">Autonomous issue monitoring, escalation & prediction</p>
          </div>
          <div className="ml-auto flex items-center gap-2 px-3 py-1.5 bg-green-500/10 border border-green-500/20 rounded-lg">
            <div className="w-2 h-2 bg-green-500 rounded-full pulse-dot" />
            <span className="text-xs text-green-400 font-medium">Agent Active</span>
          </div>
        </div>
      </div>

      {/* Agent Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="glass-card rounded-xl p-4 text-center">
          <p className="text-3xl font-black text-red-400">{escalations.length}</p>
          <p className="text-xs text-gray-500 mt-1">Issues Needing Escalation</p>
        </div>
        <div className="glass-card rounded-xl p-4 text-center">
          <p className="text-3xl font-black text-orange-400">{hotspots.filter(h => h.riskLevel === 'high').length}</p>
          <p className="text-xs text-gray-500 mt-1">High Risk Zones</p>
        </div>
        <div className="glass-card rounded-xl p-4 text-center">
          <p className="text-3xl font-black text-purple-400">{escalations.length + hotspots.length}</p>
          <p className="text-xs text-gray-500 mt-1">AI Actions Generated</p>
        </div>
      </div>

      {/* Auto Escalations */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle size={18} className="text-red-400" />
          <h2 className="text-lg font-bold text-white">Auto-Escalation Agent</h2>
          <span className="text-xs bg-red-500/20 text-red-400 border border-red-500/30 px-2 py-0.5 rounded-full">
            {escalations.length} escalations
          </span>
        </div>
        <p className="text-xs text-gray-500 mb-4">
          AI automatically detected these high-severity issues unresolved for 48+ hours and generated escalation letters to senior authorities.
        </p>

        {escalations.length === 0 ? (
          <div className="glass-card rounded-xl p-8 text-center">
            <CheckCircle size={32} className="text-green-400 mx-auto mb-3" />
            <p className="text-white font-medium">All issues are being addressed on time!</p>
            <p className="text-gray-500 text-sm">No escalations needed right now.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {escalations.map((esc) => (
              <div key={esc.issue.id} className="glass-card rounded-xl p-5 border border-red-500/20 bg-red-500/5">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs px-2 py-0.5 rounded border badge-${esc.issue.severity}`}>
                        {esc.issue.severity}
                      </span>
                      <span className="text-xs text-red-400 font-medium">
                        🚨 Unresolved {esc.daysOpen} days
                      </span>
                    </div>
                    <h3 className="font-semibold text-white">{esc.issue.title}</h3>
                    <p className="text-xs text-gray-400 flex items-center gap-1 mt-1">
                      <MapPin size={11} /> {esc.issue.location.address}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs text-gray-500">Escalating to</p>
                    <p className="text-sm font-bold text-purple-400">{esc.escalationAuthority}</p>
                    <p className="text-xs text-gray-500">Urgency: {esc.urgencyScore}/100</p>
                  </div>
                </div>

                <div className="bg-black/30 rounded-lg p-4 mb-3">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs text-purple-400 font-medium">🤖 AI-Generated Escalation Letter</p>
                    <button
                      onClick={() => copyLetter(esc.issue.id, esc.escalationLetter)}
                      className="flex items-center gap-1 text-xs text-gray-400 hover:text-white px-2 py-1 rounded bg-white/5 hover:bg-white/10 transition-colors"
                    >
                      <Copy size={11} />
                      {copied === esc.issue.id ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <pre className="text-xs text-gray-300 whitespace-pre-wrap font-mono leading-relaxed max-h-48 overflow-y-auto">
                    {esc.escalationLetter}
                  </pre>
                </div>

                <div className="flex items-center gap-4 text-xs text-gray-500 flex-wrap">
                  <span className="flex items-center gap-1"><Clock size={11} /> Open for {esc.hoursOpen} hours</span>
                  <span className="text-red-400 font-medium">⏱️ Overdue by {esc.daysOpen} day{esc.daysOpen !== 1 ? 's' : ''}</span>
                  <span>Original: {esc.issue.aiAnalysis.authority}</span>
                  <span>▲ {esc.issue.upvotes} upvotes</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Hotspot Predictor */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp size={18} className="text-orange-400" />
          <h2 className="text-lg font-bold text-white">Predictive Hotspot Analysis</h2>
          <span className="text-xs bg-orange-500/20 text-orange-400 border border-orange-500/30 px-2 py-0.5 rounded-full">
            AI Powered
          </span>
        </div>
        <p className="text-xs text-gray-500 mb-4">
          AI analyzes issue patterns across Hyderabad zones to predict where new problems are likely to emerge next.
        </p>

        <div className="space-y-3">
          {hotspots.map((hotspot) => (
            <div key={hotspot.zone} className="glass-card rounded-xl p-5">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <MapPin size={14} className="text-gray-400" />
                    <h3 className="font-semibold text-white">{hotspot.zone}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded border font-medium ${RISK_COLORS[hotspot.riskLevel]}`}>
                      {hotspot.riskLevel} risk
                    </span>
                  </div>
                  <p className="text-sm text-gray-400">{hotspot.prediction}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-2xl font-black text-white">{hotspot.count}</p>
                  <p className="text-xs text-gray-500">active issues</p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-gray-500">Issue types:</span>
                {hotspot.categories.map(cat => (
                  <span key={cat} className="text-xs bg-white/5 text-gray-400 px-2 py-0.5 rounded-full border border-white/10">
                    {CATEGORY_ICONS[cat] || '📍'} {cat.replace('_', ' ')}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}