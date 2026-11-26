import React, { useState } from 'react';
import {
  LayoutDashboard,
  FolderGit2,
  FileCode2,
  Scale,
  GitFork,
  PlaySquare,
  ShieldAlert,
  Settings,
  ChevronLeft,
  ChevronRight,
  Activity,
  Zap,
} from 'lucide-react';

interface AppLayoutProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  selectedProjectId: string | null;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  currentTab,
  onTabChange,
  selectedProjectId,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects', icon: FolderGit2 },
    { id: 'analysis', label: 'Code Analysis', icon: FileCode2 },
    { id: 'rules', label: 'Business Rules', icon: Scale },
    { id: 'scenarios', label: 'Scenario Generator', icon: GitFork },
    { id: 'simulations', label: 'Simulations', icon: PlaySquare },
    { id: 'consistency', label: 'Consistency Reports', icon: ShieldAlert },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="flex h-screen bg-background text-txt-primary overflow-hidden">
      {/* Sidebar */}
      <aside
        className={`bg-sidebar border-r border-[#1B2632] flex flex-col transition-all duration-200 z-20 ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        {/* Brand */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-[#1B2632]">
          {!collapsed && (
            <div className="flex items-center space-x-2">
              <div className="h-8 w-8 rounded-lg bg-accent-primary/20 border border-accent-primary/40 flex items-center justify-center text-accent-primary font-bold">
                <Zap className="h-4 w-4" />
              </div>
              <div>
                <span className="font-bold text-base tracking-wide text-white">SyncSentry</span>
                <span className="ml-1.5 text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-accent-primary/10 text-accent-primary border border-accent-primary/30">
                  V3.1
                </span>
              </div>
            </div>
          )}
          {collapsed && (
            <div className="mx-auto h-8 w-8 rounded-lg bg-accent-primary/20 border border-accent-primary/40 flex items-center justify-center text-accent-primary font-bold">
              <Zap className="h-4 w-4" />
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1 rounded hover:bg-[#1B2632] text-txt-secondary hover:text-white transition-colors"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-accent-primary/10 text-accent-primary border border-accent-primary/30 font-semibold'
                    : 'text-txt-secondary hover:bg-[#151D27] hover:text-txt-primary'
                }`}
                title={collapsed ? item.label : undefined}
              >
                <Icon className={`h-4 w-4 flex-shrink-0 ${isActive ? 'text-accent-primary' : 'text-txt-secondary'}`} />
                {!collapsed && <span className="ml-3 truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* System Status Indicator */}
        <div className="p-3 border-t border-[#1B2632]">
          <div className="flex items-center space-x-2 text-xs text-txt-secondary">
            <span className="h-2 w-2 rounded-full bg-status-success animate-pulse" />
            {!collapsed && (
              <div className="flex flex-col">
                <span className="text-white font-medium">Simulator Engine</span>
                <span className="text-[10px] text-txt-muted">Deterministic Discrete-Event</span>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-sidebar/50 backdrop-blur border-b border-[#1B2632] px-6 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <h1 className="text-lg font-semibold text-white capitalize">
              {navItems.find((n) => n.id === currentTab)?.label || currentTab}
            </h1>
            {selectedProjectId && (
              <span className="text-xs px-2 py-0.5 rounded bg-surface border border-[#2D3D4E] text-txt-secondary">
                Project: {selectedProjectId.slice(0, 8)}...
              </span>
            )}
          </div>

          <div className="flex items-center space-x-4 text-xs text-txt-secondary">
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded bg-card border border-[#1B2632]">
              <Activity className="h-3.5 w-3.5 text-accent-primary" />
              <span>Backend: connected</span>
            </div>
            <div className="px-2.5 py-1 rounded bg-card border border-[#1B2632]">
              Seed: 42 (Reproducible)
            </div>
          </div>
        </header>

        {/* Viewport */}
        <main className="flex-1 overflow-y-auto p-6 bg-background">
          {children}
        </main>
      </div>
    </div>
  );
};
