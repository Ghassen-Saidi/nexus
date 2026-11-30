'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { path: '/', icon: 'dashboard', label: 'Dashboard' },
    { path: '/tasks', icon: 'checklist', label: 'Tasks' },
    { path: '/calendar', icon: 'calendar_month', label: 'Calendar' },
    { path: '/finance', icon: 'account_balance_wallet', label: 'Finance' },
    { path: '/knowledge', icon: 'mindfulness', label: 'Knowledge' },
  ];

  const isActive = (path: string) => pathname === path;

  return (
    <aside className="w-64 glass-panel border-r border-white/10 flex flex-col p-4">
      {/* Logo */}
      <div className="flex items-center gap-3 p-3 mb-6">
        <div className="size-12 rounded-lg bg-gradient-to-br from-slate-900 to-black flex items-center justify-center">
          <span className="material-symbols-outlined text-[#00f5ff] text-2xl">hub</span>
        </div>
        <div>
          <h1 className="font-bold text-lg text-white">NEXUS</h1>
          <p className="text-[10px] font-mono text-[#00f5ff]">COMMAND CENTER</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1">
        {navItems.map((item) => (
          <Link
            key={item.path}
            href={item.path}
            className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
              isActive(item.path)
                ? 'bg-[#135bec]/20 border border-[#135bec]/30 text-white'
                : 'hover:bg-white/5 hover:text-white text-slate-400'
            }`}
          >
            <span className={`material-symbols-outlined ${isActive(item.path) ? 'text-[#135bec]' : ''}`}>
              {item.icon}
            </span>
            <span className="text-sm font-medium">{item.label}</span>
          </Link>
        ))}
      </nav>

      {/* User Profile */}
      <div className="border-t border-white/10 pt-4 mt-4">
        <div className="flex items-center gap-3 p-3 rounded-lg bg-black/40">
          <div className="size-10 rounded-full bg-gradient-to-br from-[#135bec] to-[#ff00ff] flex items-center justify-center">
            <span className="material-symbols-outlined text-white">person</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">Admin User</p>
            <p className="text-[10px] font-mono text-slate-500">admin@nexus.ai</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
