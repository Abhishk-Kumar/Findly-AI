import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useDebounce } from '../hooks/useDebounce';
import { useRuns, useDeleteRun, useRetryRun } from '../hooks/useQueries';
import { cn } from '../lib/utils';
import type { PipelineStatus } from '../types';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const TERMINAL: PipelineStatus[] = ['completed', 'failed'];

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

type StatusFilter = 'all' | 'running' | 'completed' | 'failed';

const filterOptions: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'running', label: 'Running' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
];

const statusMeta: Record<PipelineStatus, { label: string; className: string; dot: string }> = {
  queued: { label: 'Queued', className: 'bg-surface-container-low border-outline-variant text-on-surface-variant', dot: 'bg-outline' },
  searching: { label: 'Searching', className: 'bg-primary-container border-teal-accent text-on-primary-container', dot: 'bg-teal-accent animate-pulse' },
  selecting_sources: { label: 'Selecting sources', className: 'bg-primary-container border-teal-accent text-on-primary-container', dot: 'bg-teal-accent animate-pulse' },
  scraping: { label: 'Scraping', className: 'bg-primary-container border-teal-accent text-on-primary-container', dot: 'bg-teal-accent animate-pulse' },
  analyzing: { label: 'Analyzing', className: 'bg-primary-container border-teal-accent text-on-primary-container', dot: 'bg-teal-accent animate-pulse' },
  writing: { label: 'Writing', className: 'bg-primary-container border-teal-accent text-on-primary-container', dot: 'bg-teal-accent animate-pulse' },
  critiquing: { label: 'Critiquing', className: 'bg-primary-container border-teal-accent text-on-primary-container', dot: 'bg-teal-accent animate-pulse' },
  revising: { label: 'Revising', className: 'bg-warning-container border-warning text-warning', dot: 'bg-warning animate-pulse' },
  completed: { label: 'Completed', className: 'bg-success-container border-teal-accent text-success', dot: 'bg-success' },
  failed: { label: 'Failed', className: 'bg-error-container border-error text-error', dot: 'bg-error' },
  };

const RunRow: React.FC<{ run: any; onDelete: (id: string) => void; onRetry: (id: string) => void; deleting: boolean; retrying: boolean }> = ({
  run,
  onDelete,
  onRetry,
  deleting,
  retrying,
  }) => {
  const meta = statusMeta[run.status as PipelineStatus];
  const isActive = run.status !== 'completed' && run.status !== 'failed';
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className={cn(
        'group border rounded-md bg-surface-container hover:border-teal-accent transition-colors duration-state-change',
        meta.className
      )}
    >
      <Link to={`/runs/${run.id}`} className="block p-gutter-md">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-label text-label-lg text-on-surface truncate">{run.topic}</span>
              <span className={cn('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border font-mono text-mono-sm', meta.className)}>
                <span className={cn('w-1.5 h-1.5 rounded-full', meta.dot)} />
                {meta.label}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-mono-sm text-on-surface-variant tabular-nums">
              <span>{run.depth} · {run.tone}</span>
              <span>{run.sources_count} sources</span>
              <span>{run.total_words} words</span>
              <span>{formatDate(run.created_at)}</span>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono text-title-lg text-teal-accent tabular-nums">
              {run.final_score != null ? run.final_score.toFixed(1) : run.initial_score != null ? run.initial_score.toFixed(1) : '—'}
            </div>
            <div className="font-mono text-mono-sm text-on-surface-variant">{isActive ? `${run.progress_pct}%` : 'score'}</div>
          </div>
        </div>
        {isActive && (
          <div className="mt-3 h-1 rounded-full bg-surface-container-low overflow-hidden">
            <div
              className="h-full bg-teal-accent transition-all duration-500"
              style={{ width: `${Math.max(run.progress_pct, 4)}%` }}
            />
          </div>
        )}
      </Link>
      <div className="px-gutter-md pb-2 flex justify-end gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        {run.status === 'failed' && (
          <button
            type="button"
            onClick={() => onRetry(run.id)}
            disabled={retrying}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-teal-accent disabled:opacity-50 transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">refresh</span>
            {retrying ? 'Retrying…' : 'Retry'}
          </button>
        )}
        <button
          type="button"
          onClick={() => onDelete(run.id)}
          disabled={deleting}
          className="font-mono text-mono-sm text-on-surface-variant hover:text-error disabled:opacity-50"
        >
          {deleting ? 'deleting…' : 'delete'}
        </button>
      </div>
    </motion.div>
  );
};

export const RunsPage: React.FC = () => {
  useDocumentTitle('Runs');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState<'all' | 'running' | 'completed' | 'failed'>('all');

  const { data: runs = [], isLoading, error, refetch, isFetching } = useRuns({ search: debouncedSearch, limit: 50 });
  const deleteRun = useDeleteRun();
  const retryRun = useRetryRun();

  useEffect(() => {
    const onFocus = () => refetch();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refetch]);

  const errorMsg = (error as any)?.message;

  // Sort: running first (pinned), then by created_at desc
  const sortedRuns = React.useMemo(() => {
    return [...runs].sort((a, b) => {
      const aTerminal = TERMINAL.includes(a.status);
      const bTerminal = TERMINAL.includes(b.status);
      if (!aTerminal && bTerminal) return -1;
      if (aTerminal && !bTerminal) return 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [runs]);

  const filteredRuns = sortedRuns.filter((run) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'running') return !TERMINAL.includes(run.status);
    return run.status === statusFilter;
  });

  return (
    <div className="max-w-3xl mx-auto px-gutter-lg py-10 flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <span className="font-mono text-mono-sm text-on-surface-variant uppercase">RUNS</span>
        <h1 className="font-headline text-headline-xl text-on-surface">Findly.AI</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Every research run you start is kept here with its report and sources.
        </p>
      </header>

      {errorMsg && (
        <div role="alert" className="border border-error bg-error-container text-error rounded-md p-gutter-md font-body text-body-md">
          Could not reach the research API at {import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'}.
          Start the backend with <code className="font-mono text-mono-sm">make run-backend</code> and reload.
        </div>
      )}

      {/* Status filter + Search */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {filterOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatusFilter(opt.value)}
              className={cn(
                'px-3 py-1.5 rounded border font-label text-label-md transition-colors duration-state-change',
                statusFilter === opt.value
                  ? 'bg-primary-container border-teal-accent text-on-primary-container'
                  : 'bg-surface-container-low border-outline-variant text-on-surface-variant hover:border-teal-accent'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 px-4 py-2.5 rounded bg-surface-container-low border border-outline-variant focus-within:border-teal-accent w-full md:w-auto">
          <span className="material-symbols-outlined text-title-lg text-teal-accent" aria-hidden="true">search</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search runs by topic…"
            aria-label="Search runs"
            className="w-full bg-transparent border-0 p-0 font-body text-body-md text-on-surface focus:ring-0 placeholder:text-outline"
          />
          {isFetching && <span className="font-mono text-mono-sm text-on-surface-variant">…</span>}
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="border border-error bg-error-container text-error rounded-md p-gutter-md font-body text-body-md">
          {errorMsg}
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col gap-2.5" aria-busy="true">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 rounded-md bg-surface-container-low border border-outline-variant animate-pulse" />
          ))}
        </div>
      ) : filteredRuns.length === 0 ? (
        <div className="rounded-md border border-dashed border-outline bg-surface-container-low p-10 text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-display-lg text-outline-variant" aria-hidden="true">history</span>
          <p className="font-headline text-headline-md text-on-surface">
            {debouncedSearch ? 'No runs match that search' : 'No runs yet'}
          </p>
          <p className="font-body text-body-md text-on-surface-variant max-w-md">
            {debouncedSearch
              ? 'Try a different keyword, or clear the search.'
              : 'Every research run you start is kept here with its report and sources.'}
          </p>
          <Link to="/new" className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-teal-accent transition-colors duration-state-change">
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">bolt</span>
            Start your first run
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {filteredRuns.map((run) => (
            <RunRow
              key={run.id}
              run={run}
              onDelete={(id) => deleteRun.mutate(id)}
              onRetry={(id) => retryRun.mutate(id)}
              deleting={deleteRun.isPending && deleteRun.variables === run.id}
              retrying={retryRun.isPending && retryRun.variables === run.id}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default RunsPage;