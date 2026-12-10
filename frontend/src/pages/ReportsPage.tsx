import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useRuns, useRun } from '../hooks/useQueries';
import { apiClient, ApiError } from '../services/api';
import { ReportView } from '../components/report/ReportView';
import { extractClaims, summarizeClaims } from '../lib/claims';
import type { SelectedClaim, WorkspaceContext } from '../types';
import { useOutletContext } from 'react-router-dom';
import { cn } from '../lib/utils';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export const ReportsPage: React.FC = () => {
  useDocumentTitle('Reports');
  const { id } = useParams();
  const { onClaimSelect } = useOutletContext<WorkspaceContext>();
  const { data: runs = [], isLoading: runsLoading, error: runsError } = useRuns({ limit: 50 });
  const completedRuns = useMemo(() => runs.filter((r) => r.status === 'completed'), [runs]);

  // Default to the newest completed report when nothing was chosen (derived, no effect)
  const [selectedId, setSelectedId] = useState<string | null>(id ?? null);
  const activeId = selectedId ?? completedRuns[0]?.id ?? null;

  const { data: run, isLoading: runLoading, error: runError } = useRun(activeId ?? '', {
    enabled: !!activeId,
  });

  const report = run?.final_report || run?.draft_report || '';
  const sources = useMemo(() => run?.sources ?? [], [run]);
  const claims = useMemo(() => extractClaims(report, sources), [report, sources]);
  const summary = useMemo(() => summarizeClaims(claims), [claims]);
  const [activeCitation, setActiveCitation] = useState<number | null>(null);

  useEffect(() => {
    return () => {
      onClaimSelect(null);
      setActiveCitation(null);
    };
  }, [onClaimSelect]);

  const handleCitationClick = (citationNumber: number) => {
    const claim = claims.find((c) => c.citationNumbers.includes(citationNumber));
    setActiveCitation(citationNumber);
    if (!claim) return;
    onClaimSelect({
      id: claim.id,
      text: claim.text,
      verificationStatus: claim.status,
      sources: claim.sources,
      sectionTitle: claim.section,
    } satisfies SelectedClaim);
  };

  const error = ((runsError || runError) as ApiError | null)?.message;

  return (
    <div className="max-w-5xl mx-auto px-gutter-lg py-10 flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <span className="font-mono text-mono-sm text-on-surface-variant uppercase">REPORTS</span>
        <h1 className="font-headline text-headline-xl text-on-surface">Finished dossiers</h1>
      </header>

      {error && (
        <div role="alert" className="border border-error bg-error-container text-error rounded-md p-gutter-md font-body text-body-md">
          {error}
        </div>
      )}

      {runsLoading ? (
        <div className="h-24 rounded-md bg-surface-container-low animate-pulse" aria-busy="true" />
      ) : completedRuns.length === 0 ? (
        <div className="rounded-md border border-dashed border-outline bg-surface-container-low p-10 text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-display-lg text-outline-variant" aria-hidden="true">description</span>
          <p className="font-headline text-headline-md text-on-surface">No reports yet</p>
          <p className="font-body text-body-md text-on-surface-variant max-w-md">
            A report lands here once a run passes its quality gate.
          </p>
          <Link to="/new" className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-teal-accent transition-colors duration-state-change">
            Start a run
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Report picker */}
          <aside className="lg:col-span-4 flex flex-col gap-2">
            <span className="font-mono text-mono-sm text-on-surface-variant uppercase">ALL REPORTS · {completedRuns.length}</span>
            {completedRuns.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setSelectedId(r.id);
                  setActiveCitation(null);
                }}
                className={cn(
                  'text-left p-3 rounded border transition-colors duration-state-change',
                  activeId === r.id
                    ? 'bg-surface-container border-teal-accent'
                    : 'bg-surface-container-low border-outline-variant hover:border-teal-accent'
                )}
              >
                <span className="font-label text-label-md text-on-surface block">{r.topic}</span>
                <span className="mt-1 flex items-center justify-between font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  <span>{r.sources_count} sources · {r.total_words} words</span>
                  <span className="text-teal-accent">{r.final_score != null ? `${r.final_score}/10` : '—'}</span>
                </span>
              </button>
            ))}
          </aside>

          {/* Report document */}
          <div className="lg:col-span-8">
            {runLoading && selectedId ? (
              <div className="h-96 rounded-md bg-surface-container-low animate-pulse" aria-busy="true" />
            ) : run && report ? (
              <article className="bg-surface-container border border-outline-variant rounded-md p-gutter-xl">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-gutter-md mb-gutter-lg border-b border-outline-variant">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-mono text-mono-sm tabular-nums">
                      {summary.checked}/{summary.total} claims verified
                    </span>
                    <span className="font-mono text-mono-sm text-teal-accent tabular-nums">
                      Score {run.final_score != null ? run.final_score.toFixed(1) : '—'}/10
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={apiClient.getExportMarkdownUrl(run.id)}
                      className="px-3 py-1.5 rounded bg-surface-container border border-outline text-on-surface font-label text-label-md hover:border-teal-accent transition-colors duration-state-change"
                    >
                      Markdown
                    </a>
                    <a
                      href={apiClient.getExportPdfUrl(run.id)}
                      className="px-3 py-1.5 rounded bg-surface-container border border-outline text-on-surface font-label text-label-md hover:border-teal-accent transition-colors duration-state-change"
                    >
                      PDF
                    </a>
                    <Link
                      to={`/runs/${run.id}`}
                      className="px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-teal-accent transition-colors duration-state-change"
                    >
                      Open run
                    </Link>
                  </div>
                </div>

                <ReportView
                  report={report}
                  onCitationClick={handleCitationClick}
                  activeCitation={activeCitation}
                />
              </article>
            ) : (
              <div className="rounded-md border border-outline-variant bg-surface-container p-8 text-center">
                <p className="font-body text-body-md text-on-surface-variant">Select a report to read it.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};