import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useRuns } from '../../hooks/useQueries';
import { useBookmarks } from '../../hooks/useQueries';
import { useStats } from '../../hooks/useQueries';
import { useNotifications } from '../../hooks/useQueries';
import { cn } from '../../lib/utils';

interface LeftSidebarProps {
  onNewResearch: () => void;
  onNavigate?: () => void;
  variant?: 'rail' | 'drawer';
  compact?: boolean;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({ onNewResearch, onNavigate, variant = 'rail', compact = false }) => {
  const location = useLocation();
  const { data: runs = [], isLoading: runsLoading } = useRuns({ limit: 10 });
  const { data: bookmarks = [], isLoading: bookmarksLoading } = useBookmarks();
  const { data: stats, isLoading: statsLoading } = useStats();
  const { data: notifications = [] } = useNotifications();

  const completedRuns = runs.filter(r => r.status === 'completed');
  const runningRuns = runs.filter(r => r.status !== 'completed' && r.status !== 'failed');
  const allThreads = [...runningRuns, ...completedRuns];

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'completed':
        return { verification: '100%', label: 'Complete', color: 'text-teal-accent', borderColor: 'border-teal-accent', bgColor: 'bg-surface-container' };
      case 'failed':
        return { verification: '0%', label: 'Failed', color: 'text-error', borderColor: 'border-error', bgColor: 'bg-error-container' };
      case 'queued':
      case 'searching':
      case 'selecting_sources':
      case 'scraping':
      case 'analyzing':
      case 'writing':
      case 'critiquing':
      case 'revising':
        return { verification: '—', label: 'Running', color: 'text-teal-accent', borderColor: 'border-teal-accent', bgColor: 'bg-primary-container' };
      default:
        return { verification: '—', label: status, color: 'text-on-surface-variant', borderColor: 'border-transparent', bgColor: 'bg-surface-container-low' };
    }
  };

  const railClass = variant === 'rail'
    ? 'hidden lg:flex w-rail-left shrink-0 border-r border-outline-variant bg-surface-container-low min-h-full flex-col justify-between p-gutter-md'
    : 'fixed inset-y-0 left-0 z-50 w-rail-left max-w-[85vw] bg-surface-container-low border-r border-outline-variant flex flex-col justify-between p-gutter-md overflow-y-auto';

  const brand = (
    <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
      <div className="flex items-center gap-2">
        <span className="w-6 h-6 rounded bg-surface-container border border-outline-variant flex items-center justify-center text-teal-accent">
          <span className="material-symbols-outlined text-body-md" aria-hidden="true">fact_check</span>
        </span>
        {!compact && <span className="font-headline text-title-md text-on-surface">Findly.AI</span>}
      </div>
    </div>
  );

  const newThread = (
    <button
      type="button"
      onClick={onNewResearch}
      className={cn(
        compact ? 'w-10 h-10 rounded bg-primary text-on-primary flex items-center justify-center hover:bg-teal-accent transition-colors' :
        'w-full flex items-center justify-between px-3 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-teal-accent transition-colors duration-state-change'
      )}
      aria-label="New thread"
    >
      <span className="material-symbols-outlined text-body-md" aria-hidden="true">add</span>
      {!compact && <span className="font-mono text-mono-sm opacity-90">⌘K</span>}
    </button>
  );

  const threadsSection = (
    <div className={cn('flex flex-col gap-1.5', compact ? 'gap-1' : 'gap-1.5')}>
      {!compact && (
        <span className="font-mono text-mono-sm text-on-surface-variant uppercase px-1">RESEARCH THREADS</span>
      )}
      {(runsLoading || statsLoading) && !compact ? (
        <div className="space-y-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="p-2.5 rounded bg-surface-container-low border border-outline-variant animate-pulse">
              <div className="h-4 w-3/4 bg-outline-variant rounded"></div>
              <div className="h-3 w-1/2 bg-outline-variant rounded mt-1"></div>
            </div>
          ))}
        </div>
      ) : allThreads.length === 0 ? (
        !compact ? (
          <div className="p-2.5 text-center text-on-surface-variant font-body text-body-sm">
            No research threads yet
          </div>
        ) : null
      ) : (
        allThreads.map((run) => {
          const statusConfig = getStatusConfig(run.status);
          const isActive = location.pathname === `/runs/${run.id}` || location.hash === `#${run.id}`;
          return (
            <NavLink
              key={run.id}
              to={`/runs/${run.id}`}
              onClick={onNavigate}
              className={cn(
                compact
                  ? 'w-8 h-8 rounded flex items-center justify-center border border-transparent hover:border-teal-accent transition-colors duration-state-change'
                  : 'p-2.5 rounded flex flex-col gap-1 whitespace-nowrap min-w-0 transition-colors duration-state-change',
                isActive
                  ? compact ? 'bg-surface-container border-teal-accent' : `bg-surface-container border ${statusConfig.borderColor}`
                  : 'hover:bg-surface-container border border-transparent hover:border-outline-variant'
              )}
            >
              <span className="material-symbols-outlined text-body-md text-on-surface-variant" aria-hidden="true">description</span>
              {!compact && (
                <>
                  <span className="font-label text-label-md text-on-surface truncate">{run.topic}</span>
                  <div className="flex items-center justify-between font-mono text-mono-sm tabular-nums">
                    <span className={statusConfig.color}>{statusConfig.verification} Verified</span>
                    <span className="text-on-surface-variant">{statusConfig.label}</span>
                  </div>
                </>
              )}
            </NavLink>
          );
        })
      )}
    </div>
  );

  const evidenceSection = compact ? null : (
    <div className="mt-4 border-t border-outline-variant pt-4 flex flex-col gap-1.5">
      <span className="font-mono text-mono-sm text-on-surface-variant uppercase px-1">EVIDENCE</span>
      <NavLink
        to="/sources"
        onClick={onNavigate}
        className={cn(
          'p-2.5 rounded hover:bg-surface-container border border-transparent hover:border-outline-variant flex flex-col gap-1 transition-colors duration-state-change',
          location.pathname === '/sources' && 'bg-surface-container border-teal-accent'
        )}
      >
        <span className="font-label text-label-md text-on-surface">Sources</span>
        <span className="text-mono text-mono-sm text-on-surface-variant">
          {stats?.total_sources ?? (statsLoading ? '—' : '0')}
        </span>
      </NavLink>
      <NavLink
        to="/bookmarks"
        onClick={onNavigate}
        className={cn(
          'p-2.5 rounded hover:bg-surface-container border border-transparent hover:border-outline-variant flex flex-col gap-1 transition-colors duration-state-change',
          location.pathname === '/bookmarks' && 'bg-surface-container border-teal-accent'
        )}
      >
        <span className="font-label text-label-md text-on-surface">Bookmarks</span>
        <span className="text-mono text-mono-sm text-on-surface-variant">
          {stats?.total_bookmarks ?? (bookmarks.length > 0 ? bookmarks.length : (bookmarksLoading ? '—' : '0'))}
        </span>
      </NavLink>
    </div>
  );

  const systemSection = compact ? null : (
    <div className="mt-4 border-t border-outline-variant pt-4 flex flex-col gap-1.5">
      <span className="font-mono text-mono-sm text-on-surface-variant uppercase px-1">SYSTEM</span>
      <NavLink
        to="/history"
        onClick={onNavigate}
        className={cn(
          'p-2.5 rounded hover:bg-surface-container border border-transparent hover:border-outline-variant flex flex-col gap-1 transition-colors duration-state-change',
          location.pathname === '/history' && 'bg-surface-container border-teal-accent'
        )}
      >
        <span className="font-label text-label-md text-on-surface">History</span>
        <span className="text-mono text-mono-sm text-on-surface-variant">
          {stats?.total_runs ?? (runs.length > 0 ? runs.length : (runsLoading ? '—' : '0'))} runs
        </span>
      </NavLink>
      <NavLink
        to="/notifications"
        onClick={onNavigate}
        className={cn(
          'p-2.5 rounded hover:bg-surface-container border border-transparent hover:border-outline-variant flex flex-col gap-1 transition-colors duration-state-change',
          location.pathname === '/notifications' && 'bg-surface-container border-teal-accent'
        )}
      >
        <span className="font-label text-label-md text-on-surface">Notifications</span>
        <span className="text-mono text-mono-sm text-on-surface-variant">{notifications.length}</span>
      </NavLink>
    </div>
  );

  const userSection = compact ? null : (
    <div className="pt-3 border-t border-outline-variant flex flex-col gap-2">
      <div className="flex items-center gap-2.5">
        <span className="w-7 h-7 rounded-full bg-surface-container border border-outline-variant flex items-center justify-center font-mono text-mono-sm text-on-surface">AK</span>
        <div className="flex flex-col">
          <span className="font-label text-label-md text-on-surface">Researcher AK</span>
          <span className="font-mono text-mono-sm text-on-surface-variant">Gate ≥ 7/10 · 3 rev</span>
        </div>
      </div>
    </div>
  );

  return (
    <aside className={railClass} aria-label="Navigation">
      <div className="flex flex-col gap-gutter-md">
        {brand}
        {newThread}
        {threadsSection}
        {evidenceSection}
        {systemSection}
      </div>
      {userSection}
    </aside>
  );
};
