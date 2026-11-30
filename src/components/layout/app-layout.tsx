'use client';

import { ReactNode } from 'react';
import Sidebar from './sidebar';
import Header from './header';

interface AppLayoutProps {
  children: ReactNode;
  title: string;
  subtitle: string;
}

export default function AppLayout({ children, title, subtitle }: AppLayoutProps) {
  return (
    <div className="flex h-screen overflow-hidden tech-grid">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-hidden relative hud-scanline">
        <Header title={title} subtitle={subtitle} />
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
