'use client';

import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/app-layout';

export default function Dashboard() {
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnect = () => {
    setIsConnecting(true);
    setTimeout(() => {
      setIsConnecting(false);
    }, 3000);
  };

  return (
    <AppLayout title="Nexus Command Center" subtitle="REAL_TIME">
      <div className="p-8 space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="card border-l-4 border-l-[#135bec]">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Active Tasks</p>
            <h4 className="text-3xl font-bold font-mono text-white">12</h4>
            <div className="mt-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#10b981] text-sm">trending_up</span>
              <span className="text-[10px] font-mono text-[#10b981]">+24% vs last week</span>
            </div>
          </div>

          <div className="card border-l-4 border-l-[#00f5ff]">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Today's Events</p>
            <h4 className="text-3xl font-bold font-mono text-[#00f5ff]">5</h4>
            <div className="mt-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-slate-500 text-sm">event_repeat</span>
              <span className="text-[10px] font-mono text-slate-400">3 meetings, 2 reminders</span>
            </div>
          </div>

          <div className="card border-l-4 border-l-[#10b981]">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Total Balance</p>
            <h4 className="text-3xl font-bold font-mono text-[#10b981]">$142,504</h4>
            <div className="mt-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#10b981] text-sm">account_balance</span>
              <span className="text-[10px] font-mono text-[#10b981]">+2.4% this month</span>
            </div>
          </div>

          <div className="card border-l-4 border-l-[#ff00ff]">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Productivity</p>
            <h4 className="text-3xl font-bold font-mono text-[#ff00ff]">85%</h4>
            <div className="mt-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#ff00ff] text-sm">speed</span>
              <span className="text-[10px] font-mono text-[#ff00ff]">+5% from last week</span>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 card">
            <div className="flex items-center gap-2 mb-6">
              <span className="material-symbols-outlined text-[#135bec]">rocket_launch</span>
              <h3 className="font-mono text-sm font-bold uppercase tracking-tight">Quick Actions</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <a href="/tasks" className="flex items-center gap-4 p-4 rounded-lg bg-black/40 border border-white/5 hover:border-[#135bec]/30 hover:bg-[#135bec]/5 transition-all cursor-pointer">
                <div className="size-12 rounded-lg bg-[#135bec]/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[#135bec]">checklist</span>
                </div>
                <div className="flex-1">
                  <h4 className="font-mono text-sm font-bold text-white mb-1">Task Matrix</h4>
                  <p className="text-[10px] font-mono text-slate-500">Manage tasks with AI breakdown</p>
                </div>
                <span className="material-symbols-outlined text-slate-600 hover:text-[#135bec]">arrow_forward</span>
              </a>

              <a href="/calendar" className="flex items-center gap-4 p-4 rounded-lg bg-black/40 border border-white/5 hover:border-[#00f5ff]/30 hover:bg-[#00f5ff]/5 transition-all cursor-pointer">
                <div className="size-12 rounded-lg bg-[#00f5ff]/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[#00f5ff]">calendar_month</span>
                </div>
                <div className="flex-1">
                  <h4 className="font-mono text-sm font-bold text-white mb-1">Time Flow</h4>
                  <p className="text-[10px] font-mono text-slate-500">AI-powered scheduling</p>
                </div>
                <span className="material-symbols-outlined text-slate-600 hover:text-[#00f5ff]">arrow_forward</span>
              </a>

              <a href="/finance" className="flex items-center gap-4 p-4 rounded-lg bg-black/40 border border-white/5 hover:border-[#10b981]/30 hover:bg-[#10b981]/5 transition-all cursor-pointer">
                <div className="size-12 rounded-lg bg-[#10b981]/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[#10b981]">account_balance_wallet</span>
                </div>
                <div className="flex-1">
                  <h4 className="font-mono text-sm font-bold text-white mb-1">Financial Pulse</h4>
                  <p className="text-[10px] font-mono text-slate-500">Track and analyze expenses</p>
                </div>
                <span className="material-symbols-outlined text-slate-600 hover:text-[#10b981]">arrow_forward</span>
              </a>

              <a href="/knowledge" className="flex items-center gap-4 p-4 rounded-lg bg-black/40 border border-white/5 hover:border-[#ff00ff]/30 hover:bg-[#ff00ff]/5 transition-all cursor-pointer">
                <div className="size-12 rounded-lg bg-[#ff00ff]/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[#ff00ff]">mindfulness</span>
                </div>
                <div className="flex-1">
                  <h4 className="font-mono text-sm font-bold text-white mb-1">Knowledge Base</h4>
                  <p className="text-[10px] font-mono text-slate-500">AI-powered search and Q&A</p>
                </div>
                <span className="material-symbols-outlined text-slate-600 hover:text-[#ff00ff]">arrow_forward</span>
              </a>
            </div>
          </div>

          {/* System Status */}
          <div className="lg:col-span-4 card">
            <div className="flex items-center gap-2 mb-6">
              <span className="material-symbols-outlined text-[#00f5ff]">monitoring</span>
              <h3 className="font-mono text-sm font-bold uppercase tracking-tight">System Status</h3>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-400">Server</span>
                <span className="text-[10px] font-mono text-[#10b981]">Online</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-400">Database</span>
                <span className="text-[10px] font-mono text-[#10b981]">Connected</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-400">AI Model</span>
                <span className="text-[10px] font-mono text-[#f59e0b]">Loading...</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-400">API Gateway</span>
                <span className="text-[10px] font-mono text-[#10b981]">Active</span>
              </div>

              {/* Connect Button */}
              <div className="pt-4 border-t border-white/10">
                <button
                  onClick={handleConnect}
                  disabled={isConnecting}
                  className="w-full bg-[#00f5ff] hover:bg-[#00f5ff]/80 text-black font-mono text-xs py-2 rounded-lg font-medium disabled:opacity-50"
                >
                  <span className="material-symbols-outlined inline-block mr-2">
                    {isConnecting ? 'refresh' : 'cloud_sync'}
                  </span>
                  {isConnecting ? 'Connecting...' : 'Connect to Hugging Face Space'}
                </button>
                <p className="text-[10px] font-mono text-slate-600 mt-2 text-center">First connection may take up to 5 minutes</p>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card">
          <div className="flex items-center gap-2 mb-6">
            <span className="material-symbols-outlined text-[#ff00ff]">history</span>
            <h3 className="font-mono text-sm font-bold uppercase tracking-tight">Recent Activity</h3>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-4 p-3 rounded-lg bg-black/40 border border-white/5">
              <div className="size-8 rounded-full bg-[#135bec]/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-[#135bec] text-sm">add_task</span>
              </div>
              <div className="flex-1">
                <p className="text-xs font-mono text-white">New task created</p>
                <p className="text-[10px] font-mono text-slate-500">2 minutes ago</p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-3 rounded-lg bg-black/40 border border-white/5">
              <div className="size-8 rounded-full bg-[#10b981]/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-[#10b981] text-sm">check_circle</span>
              </div>
              <div className="flex-1">
                <p className="text-xs font-mono text-white">Task completed</p>
                <p className="text-[10px] font-mono text-slate-500">15 minutes ago</p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-3 rounded-lg bg-black/40 border border-white/5">
              <div className="size-8 rounded-full bg-[#00f5ff]/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-[#00f5ff] text-sm">event</span>
              </div>
              <div className="flex-1">
                <p className="text-xs font-mono text-white">Calendar event scheduled</p>
                <p className="text-[10px] font-mono text-slate-500">1 hour ago</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
