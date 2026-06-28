'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MapPin, Plus, LayoutDashboard, AlertTriangle, Zap } from 'lucide-react';

export default function Nav() {
  const path = usePathname();

  const links = [
    { href: '/', label: 'Live Map', icon: MapPin },
    { href: '/report', label: 'Report Issue', icon: Plus },
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/issues', label: 'All Issues', icon: AlertTriangle },
    { href: '/agent', label: 'AI Agent', icon: Zap },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-gray-950/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-green-500 flex items-center justify-center">
            <MapPin size={16} className="text-black font-bold" />
          </div>
          <span className="font-bold text-lg text-white">
            Civic<span className="text-green-400">Pulse</span>
          </span>
          <span className="text-xs text-gray-500 hidden sm:block ml-1">Hyderabad</span>
        </Link>

        <div className="flex items-center gap-1">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                path === href
                  ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon size={15} />
              <span className="hidden sm:block">{label}</span>
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500 pulse-dot" />
          <span className="text-xs text-gray-500 hidden sm:block">Live</span>
        </div>
      </div>
    </nav>
  );
}