import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDebounce } from '../hooks/useDebounce';
import { useRuns, useDeleteRun } from '../hooks/useQueries';
import { ApiError } from '../services/api';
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

export const HistoryPage: React.FC = () => {
  useDocumentTitle('History');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const { data: runs = [], isLoading, error, refetch, isFetching } = useRuns({ search: debouncedSearch, limit: 50 });
  const deleteRun = useDeleteRun();

  useEffect(() => {
    // Revalidate when the tab regains focus so finished runs show their final state
    const onFocus = () => refetch();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refetch]);

  const errorMsg = (error as ApiError | null)?.message;

  return (
    <div className="max-w-3xl mx-auto px-gutter-lg py-10 flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <span className="font-mono text-mono-sm text-on-surface-variant uppercase">HISTORY</span>
        <h1 className="font-headline text-headline-xl text-on-surface">All research runs</h1>
      </header>

      <div className="flex items-center gap-3 px-4 py-2.5 rounded bg-surface-container-low border border-outline-variant focus-within:border-teal-accent">
        <span className="material-symbols-outlined text-title-lg text-teal-accent" aria-hidden="true">search</span>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search past runs by topic…"
          aria-label="Search past runs"
          className="w-full bg-transparent border-0 p-0 font-body text-body-md text-on-surface focus:ring-0 placeholder:text-outline"
        />
        {isFetching && <span className="font-mono text-mono-sm text-on-surface-variant">…</span>}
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
      ) : runs.length === 0 ? (
        <div className="rounded-md border border-dashed border-outline bg-surface-container-low p-10 text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-display-lg text-outline-variant" aria-hidden="true">history</span>
          <p className="font-headline text-headline-md text-on-surface">
            {debouncedSearch ? 'No runs match that search' : 'No runs yet'}
          </p>
          <p className="font-body text-body-md text-on-surface-variant">
            {debouncedSearch
              ? 'Try a different keyword, or clear the search.'
              : 'Every research run you start is kept here with its report and sources.'}
          </p>
          <Link to="/new" className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-teal-accent transition-colors duration-state-change">
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">bolt</span>
            Start a run
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {runs.map((run) => (
            <article
              key={run.id}
              className="group border rounded-md bg-surface-container border-outline-variant hover:border-teal-accent transition-colors duration-state-change"
            >
              <Link to={`/runs/${run.id}`} className="block p-gutter-md">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-label text-label-lg text-on-surface">{run.topic}</h2>
                      <span className={cn(
                        'px-2 py-0.5 rounded-full border font-mono text-mono-sm',
                        run.status === 'completed' ? 'bg-success-container border-teal-accent text-success' :
                        run.status === 'failed' ? 'bg-error-container border-error text-error' :
                        'bg-primary-container border-teal-accent text-on-primary-container'
                      )}>
                        {run.status}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 font-mono text-mono-sm text-on-surface-variant tabular-nums">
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
                    <div className="font-mono text-mono-sm text-on-surface-variant">
                      {TERMINAL.includes(run.status) ? 'score' : `${run.progress_pct}%`}
                    </div>
                  </div>
                </div>
              </Link>
              <div className="px-gutter-md pb-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => deleteRun.mutate(run.id)}
                  disabled={deleteRun.isPending && deleteRun.variables === run.id}
                  className="font-mono text-mono-sm text-on-surface-variant hover:text-error disabled:opacity-50 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                >
                  {deleteRun.isPending && deleteRun.variables === run.id ? 'deleting…' : 'delete'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};