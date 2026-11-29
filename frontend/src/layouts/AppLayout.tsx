import React, { useState, useMemo } from 'react';
import {
  LayoutDashboard,
  FolderGit2,
  FileCode2,
  Scale,
  GitFork,
  PlaySquare,
  GitCompare,
  Bug,
  FileText,
  Settings,
  BarChart3,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Activity,
  Search,
  Bell,
  User,
  BookOpen,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { SyncSentryLogo } from '../components/ui/SyncSentryLogo';
import { WorkflowStepper } from '../components/WorkflowStepper';
import { WorkflowStage } from '../utils/workflow';
import { HealthStatus, Project } from '../types';

interface AppLayoutProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  selectedProject?: Project | null;
  projects?: Project[];
  health?: HealthStatus | null;
  defaultSeed: number;
  workflowStages: WorkflowStage[];
  onOpenTutorialCentre: () => void;
  onStartTour: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  // OVERVIEW
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, category: 'OVERVIEW' },
  { id: 'projects', label: 'Projects', icon: FolderGit2, category: 'OVERVIEW' },

  // TESTING
  { id: 'analysis', label: 'Analyze', icon: FileCode2, category: 'TESTING' },
  { id: 'rules', label: 'Business Rules', icon: Scale, category: 'TESTING' },
  { id: 'scenarios', label: 'Scenarios', icon: GitFork, category: 'TESTING' },
  { id: 'simulations', label: 'Simulations', icon: PlaySquare, category: 'TESTING' },

  // RESULTS
  { id: 'accuracy_examples', label: 'Accuracy & Examples', icon: ShieldCheck, category: 'RESULTS' },
  { id: 'investigation', label: 'Findings', icon: Bug, category: 'RESULTS' },
  { id: 'reports', label: 'Replay & Reports', icon: FileText, category: 'RESULTS' },

  // EVALUATION
  { id: 'benchmark', label: 'Benchmark Lab', icon: BarChart3, category: 'EVALUATION' },
  { id: 'consistency', label: 'Strategy Comparison', icon: GitCompare, category: 'EVALUATION' },

  // SETTINGS
  { id: 'settings', label: 'Settings', icon: Settings, category: 'SETTINGS' },
];

export const AppLayout: React.FC<AppLayoutProps> = ({
  currentTab,
  onTabChange,
  selectedProject,
  projects = [],
  health,
  defaultSeed,
  workflowStages,
  onOpenTutorialCentre,
  onStartTour,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Top header state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const handleSelect = (id: string) => {
    onTabChange(id);
    setMobileOpen(false);
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === currentTab);
  const isHealthy = health?.status === 'healthy';

  // Search matches across projects & core pages
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase();
    const matchedPages = NAV_ITEMS.filter(
      (n) => n.label.toLowerCase().includes(query) || n.category.toLowerCase().includes(query)
    ).map((p) => ({
      type: 'Page Navigation',
      id: p.id,
      title: p.label,
      subtitle: `${p.category} Section`,
      action: () => {
        onTabChange(p.id);
        setSearchOpen(false);
      },
    }));

    const matchedProjects = projects
      .filter((pr) => pr.name.toLowerCase().includes(query) || (pr.description || '').toLowerCase().includes(query))
      .map((pr) => ({
        type: 'Project',
        id: pr.id,
        title: pr.name,
        subtitle: `${pr.rule_count} rules · ${pr.scenario_count} scenarios`,
        action: () => {
          onTabChange('projects');
          setSearchOpen(false);
        },
      }));

    return [...matchedPages, ...matchedProjects].slice(0, 8);
  }, [searchQuery, projects]);

  const SidebarContent = (isMobile: boolean) => (
    <>
      <div className="h-16 flex items-center justify-between px-4 border-b border-border bg-sidebar">
        {!collapsed || isMobile ? (
          <div className="flex items-center gap-2.5 min-w-0">
            <SyncSentryLogo size={30} />
            <div className="flex flex-col min-w-0">
              <span className="font-display font-bold tracking-tight text-sm text-txt-primary">
                SYNC<span className="text-accent-lime">SENTRY</span>
              </span>
              <span className="text-[10px] font-mono tracking-wider text-txt-muted uppercase truncate">
                WORKSPACE
              </span>
            </div>
          </div>
        ) : (
          <div className="mx-auto">
            <SyncSentryLogo size={28} />
          </div>
        )}

        {isMobile ? (
          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="p-1.5 rounded text-txt-muted hover:text-txt-primary"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Toggle sidebar"
            className="p-1 rounded text-txt-muted hover:text-txt-primary hover:bg-surface-elevated transition-colors"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item, idx) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          const prev = NAV_ITEMS[idx - 1];
          const showCategory = (!collapsed || isMobile) && (!prev || prev.category !== item.category);

          return (
            <React.Fragment key={item.id}>
              {showCategory && (
                <div className="px-2.5 pt-4 pb-1 text-[10px] font-mono tracking-wider text-txt-muted uppercase font-semibold">
                  {item.category}
                </div>
              )}
              <button
                onClick={() => handleSelect(item.id)}
                title={collapsed && !isMobile ? item.label : undefined}
                className={`w-full flex items-center px-2.5 py-2 rounded text-xs font-medium transition-colors border-l-2 ${
                  isActive
                    ? 'bg-surface-elevated text-txt-primary border-accent-lime shadow-sm'
                    : 'text-txt-secondary hover:text-txt-primary hover:bg-surface border-transparent'
                }`}
              >
                <Icon
                  className={`h-4 w-4 flex-shrink-0 ${
                    isActive ? 'text-accent-lime' : 'text-txt-muted'
                  }`}
                />
                {(!collapsed || isMobile) && (
                  <span className={`ml-3 truncate ${isActive ? 'font-semibold text-txt-primary' : ''}`}>
                    {item.label}
                  </span>
                )}
              </button>
            </React.Fragment>
          );
        })}
      </nav>

      {/* Tutorial & Help Centre Trigger in Sidebar */}
      <div className="p-2 border-t border-border bg-sidebar space-y-1">
        <button
          onClick={onOpenTutorialCentre}
          title="Tutorial Centre (14 Modules)"
          className="w-full flex items-center px-2.5 py-1.5 rounded text-xs font-mono text-txt-secondary hover:text-accent-lime hover:bg-surface transition-colors"
        >
          <BookOpen className="h-4 w-4 text-accent-lime flex-shrink-0" />
          {(!collapsed || isMobile) && (
            <span className="ml-2.5 truncate font-medium">Tutorial Centre</span>
          )}
        </button>

        <button
          onClick={onStartTour}
          title="Interactive Product Tour"
          className="w-full flex items-center px-2.5 py-1.5 rounded text-xs font-mono text-txt-secondary hover:text-accent-cyan hover:bg-surface transition-colors"
        >
          <Sparkles className="h-4 w-4 text-accent-cyan flex-shrink-0" />
          {(!collapsed || isMobile) && (
            <span className="ml-2.5 truncate font-medium">Product Tour</span>
          )}
        </button>
      </div>

      {/* Engine Status / Connectivity */}
      <div className="p-3 border-t border-border bg-sidebar">
        <div className="p-2 rounded border border-border bg-surface flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`h-2 w-2 rounded-full flex-shrink-0 ${
                isHealthy ? 'bg-status-success' : 'bg-status-error'
              }`}
            />
            {(!collapsed || isMobile) && (
              <div className="min-w-0">
                <div className="text-[10px] font-mono font-bold text-txt-primary truncate">
                  {isHealthy ? 'ENGINE ONLINE' : 'ENGINE OFFLINE'}
                </div>
                <div className="text-[9px] font-mono text-txt-muted truncate">
                  SEED {defaultSeed} · V{health?.version || '3.1'}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-background text-txt-primary overflow-hidden font-sans selection:bg-accent-lime selection:text-black">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex bg-sidebar border-r border-border flex-col transition-all duration-200 z-30 select-none ${
          collapsed ? 'w-[64px]' : 'w-56'
        }`}
      >
        {SidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-sidebar border-r border-border flex flex-col z-10">
            {SidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-background bg-sentry-grid">
        {/* Top Header with Working Global Search and Controls */}
        <header className="h-14 bg-surface/90 backdrop-blur-sm border-b border-border px-4 sm:px-6 flex items-center justify-between gap-4 z-20">
          <div className="flex items-center gap-2.5 min-w-0 flex-1 max-w-md">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="md:hidden p-1.5 rounded border border-border bg-surface-elevated text-txt-secondary hover:text-txt-primary"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Global Search Bar */}
            <div className="relative w-full">
              <Search className="h-3.5 w-3.5 text-txt-muted absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search projects, simulations, invariants..."
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                className="w-full pl-9 pr-4 py-1.5 rounded-lg bg-surface-elevated border border-border text-xs text-txt-primary placeholder:text-txt-muted focus:border-accent-lime focus:outline-none transition-colors"
              />

              {/* Working Global Search Dropdown */}
              {searchOpen && searchQuery.trim() && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setSearchOpen(false)} />
                  <div className="absolute left-0 top-10 w-full rounded-lg bg-surface-elevated border border-border shadow-2xl p-2 z-50 space-y-1 animate-fade-in max-h-80 overflow-y-auto">
                    {searchResults.length === 0 ? (
                      <div className="p-3 text-xs text-txt-muted text-center font-mono">
                        No matches found for "{searchQuery}".
                      </div>
                    ) : (
                      searchResults.map((item, idx) => (
                        <button
                          key={idx}
                          onClick={item.action}
                          className="w-full text-left p-2 rounded hover:bg-surface flex items-center justify-between transition-colors"
                        >
                          <div>
                            <div className="text-xs font-semibold text-txt-primary">{item.title}</div>
                            <div className="text-[10px] text-txt-muted font-mono">{item.subtitle}</div>
                          </div>
                          <span className="sentry-tag text-[9px] px-1.5 py-0.5 rounded bg-surface text-txt-muted border border-border">
                            {item.type}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 sm:gap-3 text-xs font-mono flex-shrink-0">
            {/* Active Project Pill */}
            {selectedProject ? (
              <button
                onClick={() => onTabChange('projects')}
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-surface-elevated hover:border-accent-lime/60 transition-colors"
                title="Active project context"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-accent-lime" />
                <span className="text-txt-secondary text-[11px]">PROJECT:</span>
                <span className="text-txt-primary font-semibold max-w-[130px] truncate text-[11px]">
                  {selectedProject.name}
                </span>
              </button>
            ) : null}

            {/* Tutorial Trigger Button in Header */}
            <button
              onClick={onOpenTutorialCentre}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-surface-elevated text-txt-secondary hover:text-accent-lime hover:border-accent-lime/40 transition-colors flex items-center gap-1.5"
              title="Open Interactive Tutorial Centre"
            >
              <BookOpen className="h-3.5 w-3.5 text-accent-lime" />
              <span className="hidden sm:inline text-xs">Learn</span>
            </button>

            {/* Notification Bell Dropdown */}
            <div className="relative">
              <button
                onClick={() => setNotificationsOpen((v) => !v)}
                className="p-1.5 rounded-lg border border-border bg-surface-elevated text-txt-secondary hover:text-txt-primary transition-colors"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
              </button>
              {notificationsOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotificationsOpen(false)} />
                  <div className="absolute right-0 top-9 w-72 p-3 rounded-lg bg-surface-elevated border border-border shadow-2xl z-50 space-y-2 animate-fade-in font-sans">
                    <div className="flex items-center justify-between border-b border-border pb-1.5">
                      <span className="text-xs font-bold text-txt-primary">Notifications</span>
                      <span className="sentry-tag text-[9px] text-accent-lime">LIVE</span>
                    </div>
                    <div className="space-y-1.5 text-xs text-txt-secondary">
                      <div className="p-2 rounded bg-surface border border-border">
                        <span className="text-accent-lime font-semibold block text-[11px]">SyncSentry Engine Active</span>
                        <span className="text-[10px] text-txt-muted font-mono">SQLite backing store · Seed {defaultSeed}</span>
                      </div>
                      {selectedProject && (
                        <div className="p-2 rounded bg-surface border border-border">
                          <span className="text-txt-primary font-semibold block text-[11px]">{selectedProject.name}</span>
                          <span className="text-[10px] text-txt-muted font-mono">{selectedProject.rule_count} invariants active</span>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* User Profile Menu */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-1.5 p-1 sm:px-2.5 sm:py-1.5 rounded-lg border border-border bg-surface-elevated text-txt-secondary hover:text-txt-primary transition-colors"
              >
                <div className="w-5 h-5 rounded-full bg-accent-lime/20 text-accent-lime font-mono text-[10px] font-bold flex items-center justify-center">
                  DEV
                </div>
                <span className="hidden sm:inline text-xs font-mono">Engineer</span>
              </button>
              {userMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                  <div className="absolute right-0 top-9 w-52 p-2 rounded-lg bg-surface-elevated border border-border shadow-2xl z-50 space-y-1 animate-fade-in font-sans">
                    <div className="px-2 py-1.5 border-b border-border text-xs">
                      <div className="font-semibold text-txt-primary">Developer Workspace</div>
                      <div className="text-[10px] font-mono text-txt-muted">Local Session · Seed {defaultSeed}</div>
                    </div>
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        onTabChange('settings');
                      }}
                      className="w-full text-left px-2 py-1.5 rounded hover:bg-surface text-xs text-txt-secondary hover:text-txt-primary"
                    >
                      Settings & PRNG Seed
                    </button>
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenTutorialCentre();
                      }}
                      className="w-full text-left px-2 py-1.5 rounded hover:bg-surface text-xs text-accent-lime"
                    >
                      Tutorial Centre (14 Modules)
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Horizontal 7-Stage Workflow Stepper */}
        <WorkflowStepper
          stages={workflowStages}
          currentTab={currentTab}
          onSelectTab={onTabChange}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto animate-fade-in">{children}</div>
        </main>
      </div>
    </div>
  );
};
