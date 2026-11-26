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
  Terminal,
  Cpu,
  Layers,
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
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, category: 'OVERVIEW' },
    { id: 'projects', label: 'Projects', icon: FolderGit2, category: 'WORKSPACE' },
    { id: 'analysis', label: 'Code Analysis', icon: FileCode2, category: 'WORKSPACE' },
    { id: 'rules', label: 'Business Invariants', icon: Scale, category: 'SPECIFICATION' },
    { id: 'scenarios', label: 'Scenario Generator', icon: GitFork, category: 'SIMULATION' },
    { id: 'simulations', label: 'Simulation Workspace', icon: PlaySquare, category: 'SIMULATION' },
    { id: 'consistency', label: 'Consistency & Replay', icon: ShieldAlert, category: 'VERIFICATION' },
    { id: 'settings', label: 'Engine Settings', icon: Settings, category: 'SYSTEM' },
  ];

  return (
    <div className="flex h-screen bg-background text-txt-primary overflow-hidden font-sans selection:bg-accent-lime selection:text-black">
      {/* Sidebar Navigation */}
      <aside
        className={`bg-surface border-r border-border flex flex-col transition-all duration-300 z-30 relative select-none ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {/* Top Brand Identity */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-border/80 bg-surface/50">
          {!collapsed ? (
            <div className="flex items-center space-x-2.5">
              <div className="relative flex items-center justify-center w-8 h-8 rounded-md bg-surface-elevated border border-accent-lime/40 text-accent-lime shadow-glow-lime">
                <span className="font-mono font-bold text-sm tracking-tighter">S∷S</span>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center space-x-1.5">
                  <span className="font-display font-extrabold tracking-tight text-base text-white">SYNC<span className="text-accent-lime">SENTRY</span></span>
                </div>
                <span className="text-[9px] font-mono tracking-widest text-txt-muted uppercase">SYS.V3.1 · 2026</span>
              </div>
            </div>
          ) : (
            <div className="mx-auto relative flex items-center justify-center w-8 h-8 rounded-md bg-surface-elevated border border-accent-lime/40 text-accent-lime shadow-glow-lime">
              <span className="font-mono font-bold text-sm">S</span>
            </div>
          )}

          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Toggle navigation"
            className="p-1 rounded text-txt-muted hover:text-white hover:bg-surface-elevated transition-colors"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation Categories and Items */}
        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {navItems.map((item, index) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            const prevItem = navItems[index - 1];
            const showCategory = !collapsed && (!prevItem || prevItem.category !== item.category);

            return (
              <React.Fragment key={item.id}>
                {showCategory && (
                  <div className="px-3 pt-3 pb-1 text-[9px] font-mono tracking-widest text-txt-muted uppercase">
                    {item.category}
                  </div>
                )}
                <button
                  onClick={() => onTabChange(item.id)}
                  className={`w-full flex items-center px-3 py-2 rounded-md text-xs font-medium transition-all group relative ${
                    isActive
                      ? 'bg-surface-elevated text-white border-l-2 border-accent-lime shadow-sm'
                      : 'text-txt-secondary hover:text-txt-primary hover:bg-surface-subtle border-l-2 border-transparent'
                  }`}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon
                    className={`h-4 w-4 flex-shrink-0 transition-colors ${
                      isActive ? 'text-accent-lime' : 'text-txt-muted group-hover:text-txt-secondary'
                    }`}
                  />
                  {!collapsed && (
                    <span className={`ml-3 truncate tracking-wide ${isActive ? 'font-semibold text-white' : ''}`}>
                      {item.label}
                    </span>
                  )}
                  {isActive && !collapsed && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-accent-lime shadow-glow-lime animate-pulse" />
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        {/* Bottom Engine Telemetry Pill */}
        <div className="p-3 border-t border-border/80 bg-surface/40">
          <div className="p-2.5 rounded-lg bg-surface-subtle border border-border/80 flex items-center justify-between">
            <div className="flex items-center space-x-2 min-w-0">
              <span className="relative flex h-2 w-2 flex-shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-lime opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-lime"></span>
              </span>
              {!collapsed && (
                <div className="flex flex-col min-w-0">
                  <span className="text-[11px] font-tech font-bold text-white tracking-wide truncate">ENGINE ACTIVE</span>
                  <span className="text-[9px] font-mono text-txt-muted truncate">DETERMINISTIC · SEED 42</span>
                </div>
              )}
            </div>
            {!collapsed && (
              <span className="cyber-tag text-[9px] px-1.5 py-0.5 rounded bg-accent-lime/10 text-accent-lime border border-accent-lime/30">
                READY
              </span>
            )}
          </div>
        </div>
      </aside>

      {/* Main Viewport Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-background bg-cyber-grid">
        {/* Top Header Navigation Bar */}
        <header className="h-16 bg-surface/70 backdrop-blur-md border-b border-border px-6 flex items-center justify-between z-20">
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 text-xs font-mono text-txt-muted">
              <span>PLATFORM</span>
              <span>/</span>
              <span className="text-white font-semibold capitalize font-tech tracking-wider text-sm">
                {navItems.find((n) => n.id === currentTab)?.label || currentTab}
              </span>
            </div>

            {selectedProjectId && (
              <div className="hidden sm:flex items-center space-x-1.5 px-2.5 py-0.5 rounded bg-surface-elevated border border-border text-[11px] font-mono text-txt-secondary">
                <span className="text-txt-muted">CTX:</span>
                <span className="text-accent-cyan font-bold">{selectedProjectId.slice(0, 8)}</span>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-3 text-xs font-mono">
            <div className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-md bg-surface-elevated border border-border">
              <Cpu className="h-3.5 w-3.5 text-accent-violet" />
              <span className="text-txt-secondary text-[11px]">DISCRETE-EVENT ENGINE</span>
            </div>

            <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-surface-elevated border border-border">
              <Activity className="h-3.5 w-3.5 text-accent-lime" />
              <span className="text-white text-[11px] font-semibold">127.0.0.1:8000</span>
            </div>
          </div>
        </header>

        {/* Scrollable Workspace Body */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
