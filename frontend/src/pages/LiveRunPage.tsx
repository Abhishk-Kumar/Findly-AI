import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useOutletContext } from 'react-router-dom';
import { useRun, useQAHistory, useAskQuestion, useRetryRun } from '../hooks/useQueries';
import { apiClient } from '../services/api';
import type { ResearchStatusEvent, WorkspaceContext } from '../types';
import { buildPipeline } from '../lib/pipeline';
import { extractClaims, summarizeClaims } from '../lib/claims';
import { ReportView } from '../components/report/ReportView';
import { cn } from '../lib/utils';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useRunLayout } from '../components/layout/LayoutShell';

const TERMINAL = ['completed', 'failed'];

export const LiveRunPage: React.FC = () => {
  useDocumentTitle('Live run');
  const { id = '' } = useParams();
  const { onClaimSelect } = useOutletContext<WorkspaceContext>();
  const { data: run, isLoading, error, refetch } = useRun(id);
  const [event, setEvent] = useState<ResearchStatusEvent | null>(null);
  const [activeCitation, setActiveCitation] = useState<number | null>(null);
  const [question, setQuestion] = useState('');
  const [pipelineExpanded, setPipelineExpanded] = useState(true);
  const { data: qaHistory = [] } = useQAHistory(id, { enabled: !!id });
  const askQuestion = useAskQuestion(id);
  const retryRun = useRetryRun();

  const status = event?.status ?? run?.status ?? 'queued';
  const progress = event?.progress_pct ?? run?.progress_pct ?? 0;
  const timings = event?.step_timings ?? run?.step_timings ?? {};
  const isFailed = status === 'failed';
  const isCompleted = status === 'completed';
  const isRunning = !TERMINAL.includes(status);

  // Live SSE while the run is in flight
  useEffect(() => {
    if (!id || !isRunning) return;
    const unsubscribe = apiClient.subscribeToEvents(
      id,
      (next) => {
        setEvent(next);
        if (TERMINAL.includes(next.status)) {
          refetch();
        }
      },
      () => refetch()
    );
    return unsubscribe;
  }, [id, isRunning, refetch]);

  const report = run?.final_report || run?.draft_report || '';
  const sources = useMemo(() => run?.sources ?? [], [run]);
  const claims = useMemo(() => extractClaims(report, sources), [report, sources]);
  const summary = useMemo(() => summarizeClaims(claims), [claims]);

  // Reset the evidence panel when leaving this run
  useEffect(() => {
    return () => {
      onClaimSelect(null);
      setActiveCitation(null);
    };
  }, [onClaimSelect]);

  const { setRailCompact, setHideRightPanel } = useRunLayout();

  // Collapse the nav rail to icons and hide the right panel once the report is done,
  // so the report gets the full width.
  useEffect(() => {
    setRailCompact(isCompleted);
    setHideRightPanel(isCompleted);
  }, [isCompleted, setRailCompact, setHideRightPanel]);

  const nodes = buildPipeline(status, timings, isFailed);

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
    });
  };

  const handleRetry = () => {
    retryRun.mutate(id);
  };

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;
    setQuestion('');
    await askQuestion.mutateAsync(q);
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-gutter-lg py-10 flex flex-col gap-3" aria-busy="true">
        <div className="h-10 w-2/3 rounded bg-surface-container-low animate-pulse" />
        <div className="h-40 rounded bg-surface-container-low animate-pulse" />
        <div className="h-64 rounded bg-surface-container-low animate-pulse" />
      </div>
    );
  }

  if (error || !run) {
    return (
      <div className="max-w-3xl mx-auto px-gutter-lg py-10">
        <div role="alert" className="border border-error bg-error-container text-error rounded-md p-gutter-md">
          Could not load this research run. It may have been deleted, or the API is unreachable.
        </div>
        <Link to="/runs" className="inline-block mt-4 text-teal-accent underline">Back to runs</Link>
      </div>
    );
  }

  // Pipeline timeline — the signature moment. Hero while running; compact strip after completion.
  const pipelineHero = (
    <section
      className={cn(
        'bg-surface-container border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-3',
        isCompleted && 'border-teal-accent'
      )}
    >
      <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
        <span className="font-mono text-mono-sm text-teal-accent uppercase">PIPELINE · 8 NODES</span>
        <button
          type="button"
          onClick={() => setPipelineExpanded(!pipelineExpanded)}
          className="font-mono text-mono-sm text-on-surface-variant hover:text-on-surface"
        >
          {isCompleted ? (pipelineExpanded ? 'Collapse' : 'Expand') : 'Live'}
        </button>
      </div>
      <AnimatePresence mode="wait">
        {pipelineExpanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative flex flex-col gap-3 pt-2"
          >
            {nodes.map((node, idx) => (
              <motion.div
                key={node.key}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.04, duration: 0.25 }}
                className={cn(
                  'flex items-center justify-between p-3 rounded border',
                  node.status === 'done' && 'bg-surface-container-low border-outline-variant',
                  node.status === 'active' && 'bg-primary-container border-teal-accent',
                  node.status === 'queued' && 'bg-surface border-outline-variant',
                  node.status === 'failed' && 'bg-error-container border-error'
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={cn(
                    'w-6 h-6 rounded-full flex items-center justify-center font-mono text-mono-sm shrink-0',
                    node.status === 'done' && 'bg-success-container text-on-success-container',
                    node.status === 'active' && 'bg-primary text-on-primary animate-pulse',
                    node.status === 'queued' && 'bg-surface-container-low text-on-surface-variant',
                    node.status === 'failed' && 'bg-error text-on-primary'
                  )}>
                    {node.status === 'done' ? '✓' : idx + 1}
                  </span>
                  <span className="font-title text-title-md text-on-surface">{node.label}</span>
                  <span className={cn(
                    'font-body text-body-sm truncate',
                    node.status === 'active' ? 'text-on-primary-container' : 'text-on-surface-variant'
                  )}>
                    {node.status === 'active' ? (event?.current_step || run.current_step) : node.detail}
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono text-mono-sm tabular-nums shrink-0">
                  <span className={cn(
                    'px-2 py-0.5 rounded-full',
                    node.status === 'done' && 'bg-success-container text-on-success-container',
                    node.status === 'active' && 'bg-surface border border-teal-accent text-teal-accent',
                    node.status === 'queued' && 'bg-surface-container-low text-on-surface-variant',
                    node.status === 'failed' && 'bg-error-container text-error'
                  )}>
                    {node.status === 'done' ? 'Done' : node.status === 'active' ? 'Running' : node.status === 'failed' ? 'Failed' : 'Queued'}
                  </span>
                  <span className={cn('w-24 text-right', node.status === 'active' ? 'text-teal-accent' : 'text-on-surface-variant')}>
                    {node.seconds != null ? `${node.seconds}s` : node.status === 'active' ? '…' : '—'}
                  </span>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
        {!pipelineExpanded && isCompleted && (
          <div className="flex items-center gap-3 py-3 border-t border-outline-variant font-mono text-mono-sm text-on-surface">
            <span>Pipeline complete — {nodes.filter(n => n.status === 'done').length}/8 nodes</span>
            <span className="text-teal-accent">Score {run.final_score}/10</span>
          </div>
        )}
      </AnimatePresence>
    </section>
  );

  // Failure notice
  const failureNotice = isFailed && run.error_message && (
    <div role="alert" className="border border-error bg-error-container rounded-md p-gutter-md flex flex-col gap-2">
      <span className="font-mono text-mono-sm text-error uppercase">RUN FAILED</span>
      <p className="font-body text-body-md text-on-surface">{run.error_message}</p>
      <div className="flex items-center gap-2 pt-2">
        <button
          type="button"
          onClick={handleRetry}
          disabled={retryRun.isPending}
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-error text-error font-label text-label-md hover:bg-error/90 disabled:opacity-50 transition-colors"
        >
          {retryRun.isPending ? 'Retrying…' : 'Retry run'}
        </button>
        <Link to="/runs" className="text-teal-accent underline text-mono text-mono-sm">Back to runs</Link>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1400px] mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
      {/* Run header */}
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 font-mono text-mono-sm text-on-surface-variant">
          <span className={cn(
            'px-2 py-0.5 rounded-full border',
            isFailed ? 'bg-error-container border-error text-error' :
            status === 'completed' ? 'bg-success-container border-teal-accent text-success' :
            'bg-primary-container border-teal-accent text-on-primary-container'
          )}>
            {status}
          </span>
          <span>{run.depth} · {run.tone}</span>
          <span>quality gate ≥ {run.quality_bar}/10</span>
          <span>max {run.max_revisions} revisions</span>
          <span>{run.sources.length} sources</span>
          <span>{run.total_words} words</span>
        </div>
        <h1 className="font-display text-display-lg text-on-surface text-balance">{run.topic}</h1>
        <div className="flex items-center gap-3">
          <span className={cn(
            'font-mono text-title-lg tabular-nums',
            isFailed ? 'text-error' : 'text-on-surface'
          )}>
            {isFailed ? 'failed' : `${progress}%`}
          </span>
          {run.final_score != null && (
            <span className="font-mono text-mono-sm text-on-surface-variant">
              Final {run.final_score}/10 · initial {run.initial_score ?? '—'}/10 · {run.revision_count} revision pass(es)
            </span>
          )}
        </div>
      </header>

      {/* Three-column layout (max): pipeline | report | sources/Q&A */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* Col 1: pipeline timeline (hero while running) */}
        <div className="lg:col-span-4">
          {pipelineHero}
          {failureNotice}
        </div>

        {/* Col 2-3: report (hero after completion) */}
        <div className={cn('lg:col-span-8 min-w-0', isCompleted && 'lg:col-span-12')}>
          {report && (
            <section className="bg-surface-container border border-outline-variant rounded-md p-gutter-xl">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-gutter-md mb-gutter-lg border-b border-outline-variant">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-mono-sm text-on-surface-variant uppercase">REPORT</span>
                  {run.final_score != null && (
                    <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-mono text-mono-sm tabular-nums">
                      Score {run.final_score}/10
                    </span>
                  )}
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
                </div>
              </div>

              <ReportView
                report={report}
                sources={sources}
                onCitationClick={handleCitationClick}
                activeCitation={activeCitation}
              />

              <p className="mt-gutter-lg pt-gutter-md border-t border-outline-variant font-mono text-mono-sm text-on-surface-variant">
                {summary.total > 0
                  ? `${summary.checked}/${summary.total} cited claims resolve to stored sources — click a citation to inspect evidence`
                  : 'No citation markers found in this report'}
              </p>
            </section>
          )}

          {/* Sources panel */}
          {sources.length > 0 && (
            <section className="mt-gutter-lg bg-surface-container border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-3">
              <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
                <span className="font-mono text-mono-sm text-on-surface-variant uppercase">SOURCES · {sources.length}</span>
                <Link to="/sources" className="font-mono text-mono-sm text-teal-accent">Explore all</Link>
              </div>
              <div className="flex flex-col gap-2">
                {sources.map((s, i) => (
                  <div key={s.id || i} className="flex items-start justify-between gap-3 p-3 rounded bg-surface-container-low border border-outline-variant">
                    <div className="min-w-0">
                      <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-label text-label-md text-teal-accent hover:underline truncate block">
                        [{i + 1}] {s.title}
                      </a>
                      <p className="font-body text-body-sm text-on-surface-variant truncate">{s.domain}</p>
                    </div>
                    <span className={cn(
                      'px-2 py-0.5 rounded-full font-mono text-mono-sm shrink-0',
                      s.status === 'scraped' ? 'bg-success-container text-on-success-container' :
                      s.status === 'failed' ? 'bg-error-container text-error' : 'bg-surface-container-low text-on-surface-variant'
                    )}>
                      {s.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </section>

      {/* Grounded Q&A (full width) */}
      <section className="bg-surface-container border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-3">
        <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
          <span className="font-mono text-mono-sm text-on-surface-variant uppercase">GROUNDED Q&A</span>
          <span className="font-mono text-mono-sm text-on-surface-variant">{qaHistory.length} asked</span>
        </div>

        {qaHistory.length > 0 && (
          <div className="flex flex-col gap-3">
            {qaHistory.map((qa) => (
              <div key={qa.id} className="flex flex-col gap-1.5">
                <p className="font-label text-label-md text-on-surface">{qa.question}</p>
                <div className="flex items-start gap-2">
                  <p className="font-body text-body-md text-on-surface-variant flex-1">{qa.answer}</p>
                  <span className={cn(
                    'px-2 py-0.5 rounded-full font-mono text-mono-sm shrink-0',
                    qa.is_grounded ? 'bg-success-container text-on-success-container' : 'bg-warning-container text-warning'
                  )}>
                    {qa.is_grounded ? 'grounded' : 'not grounded'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {report ? (
          <form onSubmit={handleAsk} className="flex gap-2 pt-2 border-t border-outline-variant">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Type a question about this report…"
              aria-label="Ask a follow-up question"
              className="flex-1 px-3 py-2 rounded bg-surface-container-low border border-outline-variant focus:border-teal-accent focus:ring-1 focus:ring-teal-accent font-body text-body-md text-on-surface"
            />
            <button
              type="submit"
              disabled={!question.trim() || askQuestion.isPending}
              className={cn(
                'px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md disabled:opacity-50 transition-colors duration-state-change',
                question.trim() ? 'hover:bg-teal-accent' : ''
              )}
            >
              {askQuestion.isPending ? 'Thinking…' : question.trim() ? 'Ask' : 'Ask'}
            </button>
            <p className="font-mono text-mono-sm text-on-surface-variant mt-1">
              Ask is enabled once you type a question about this report.
            </p>
          </form>
        ) : (
          <p className="pt-2 border-t border-outline-variant font-body text-body-sm text-on-surface-variant">
            Grounded Q&A unlocks once this run produces a cited report.
          </p>
        )}
        {askQuestion.isError && (
          <p role="alert" className="font-body text-body-sm text-error">{askQuestion.error.message}</p>
        )}
      </section>
    </div>
  );
};
