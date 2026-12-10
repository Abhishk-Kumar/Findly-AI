import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useRuns } from '../hooks/useQueries';
import { apiClient, ApiError } from '../services/api';
import type { ResearchRunSummary, SourceItem } from '../types';
import { cn } from '../lib/utils';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

interface AggregatedSource extends SourceItem {
  run_topic: string;
  run_id: string;
}

const MAX_RUNS = 12;

export const ExploreSourcesPage: React.FC = () => {
  useDocumentTitle('Sources');
  const { data: runs = [], isLoading: runsLoading, error: runsError } = useRuns({ limit: MAX_RUNS });
  const [runDetails, setRunDetails] = useState<Record<string, SourceItem[]>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [domainFilter, setDomainFilter] = useState('');

  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadAll = async (list: ResearchRunSummary[]) => {
    setLoading(true);
    setLoadError(null);
    try {
      const ids = list.map((r) => r.id);
      const settled = await Promise.allSettled(ids.map((id) => apiClient.getResearch(id)));
      const map: Record<string, SourceItem[]> = {};
      const errs: Record<string, string> = {};
      settled.forEach((res, i) => {
        if (res.status === 'fulfilled') map[ids[i]] = res.value.sources || [];
        else errs[ids[i]] = (res.reason as ApiError).message || 'failed';
      });
      setRunDetails(map);
      setErrors(errs);
      setLoaded(true);
    } catch (e) {
      setLoadError((e as ApiError).message || 'Failed to load sources');
    } finally {
      setLoading(false);
    }
  };

  const sources: AggregatedSource[] = useMemo(() => {
    const out: AggregatedSource[] = [];
    for (const run of runs) {
      const list = runDetails[run.id];
      if (!list) continue;
      for (const s of list) out.push({ ...s, run_topic: run.topic, run_id: run.id });
    }
    if (domainFilter.trim()) {
      const needle = domainFilter.trim().toLowerCase();
      return out.filter((s) => s.domain.toLowerCase().includes(needle) || s.title.toLowerCase().includes(needle));
    }
    return out;
  }, [runDetails, runs, domainFilter]);

  const error = (runsError as ApiError | null)?.message;

  return (
    <div className="max-w-4xl mx-auto px-gutter-lg py-10 flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <span className="font-mono text-mono-sm text-on-surface-variant uppercase">EVIDENCE · SOURCES</span>
        <h1 className="font-headline text-headline-xl text-on-surface">Explore sources</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Every URL your recent runs discovered, with scrape status and relevance.
        </p>
      </header>

      {error && (
        <div role="alert" className="border border-error bg-error-container text-error rounded-md p-gutter-md font-body text-body-md">
          {error}
        </div>
      )}

      {runsLoading ? (
        <div className="h-32 rounded-md bg-surface-container-low animate-pulse" aria-busy="true" />
      ) : runs.length === 0 ? (
        <div className="rounded-md border border-dashed border-outline bg-surface-container-low p-10 text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-display-lg text-outline-variant" aria-hidden="true">travel_explore</span>
          <p className="font-headline text-headline-md text-on-surface">No sources yet</p>
          <p className="font-body text-body-md text-on-surface-variant">
            Sources appear here after your first research run searches the web.
          </p>
          <Link to="/new" className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-teal-accent transition-colors duration-state-change">
            Start a run
          </Link>
        </div>
      ) : !loaded ? (
        <div className="border border-outline-variant bg-surface-container rounded-md p-gutter-lg flex flex-col gap-3">
          <p className="font-body text-body-md text-on-surface-variant">
            Load the sources from your latest {runs.length} run{runs.length === 1 ? '' : 's'} (up to {MAX_RUNS}).
          </p>
          <button
            type="button"
            onClick={() => void loadAll(runs)}
            disabled={loading}
            className="self-start inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-teal-accent disabled:opacity-50 transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">download</span>
            {loading ? 'Loading sources…' : 'Load sources'}
          </button>
          {loadError && <p role="alert" className="font-body text-body-sm text-error">{loadError}</p>}
          {Object.entries(errors).map(([id, msg]) => (
            <p key={id} className="font-mono text-mono-sm text-error">run {id.slice(0, 8)}: {msg}</p>
          ))}
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3 px-4 py-2.5 rounded bg-surface-container-low border border-outline-variant focus-within:border-teal-accent">
            <span className="material-symbols-outlined text-title-lg text-teal-accent" aria-hidden="true">filter_alt</span>
            <input
              type="search"
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value)}
              placeholder="Filter by domain or title…"
              aria-label="Filter sources"
              className="w-full bg-transparent border-0 p-0 font-body text-body-md text-on-surface focus:ring-0 placeholder:text-outline"
            />
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums shrink-0">{sources.length}</span>
          </div>

          {sources.length === 0 ? (
            <div className="rounded-md border border-dashed border-outline bg-surface-container-low p-8 text-center">
              <p className="font-body text-body-md text-on-surface-variant">
                {domainFilter ? 'No sources match that filter.' : 'The loaded runs had no stored sources.'}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {sources.map((s, i) => (
                <article
                  key={`${s.run_id}-${s.id || s.url}-${i}`}
                  className="border rounded-md bg-surface-container border-outline-variant p-gutter-md flex items-start justify-between gap-4 hover:border-teal-accent transition-colors duration-state-change"
                >
                  <div className="min-w-0 flex-1">
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-label text-label-lg text-on-surface hover:text-teal-accent block truncate">
                      {s.title}
                    </a>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-mono text-mono-sm text-on-surface-variant">
                      <span className="text-teal-accent">{s.domain}</span>
                      <Link to={`/runs/${s.run_id}`} className="hover:underline truncate max-w-xs">
                        from: {s.run_topic}
                      </Link>
                      {s.relevance_score != null && <span className="tabular-nums">{Math.round(s.relevance_score * 100)}/100 relevance</span>}
                      {s.char_count > 0 && <span className="tabular-nums">{s.char_count.toLocaleString()} chars</span>}
                    </div>
                    {s.snippet && (
                      <p className="mt-2 font-body text-body-sm text-on-surface-variant line-clamp-2">{s.snippet}</p>
                    )}
                  </div>
                  <span className={cn(
                    'px-2 py-0.5 rounded-full font-mono text-mono-sm shrink-0',
                    s.status === 'scraped' ? 'bg-success-container text-on-success-container' :
                    s.status === 'failed' ? 'bg-error-container text-error' :
                    s.status === 'skipped' ? 'bg-warning-container text-warning' :
                    'bg-surface-container-low text-on-surface-variant'
                  )}>
                    {s.status}
                  </span>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};