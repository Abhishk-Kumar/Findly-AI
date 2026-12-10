import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useRun } from '../hooks/useQueries';
import { extractClaims, summarizeClaims } from '../lib/claims';
import { ReportView } from '../components/report/ReportView';
import { cn } from '../lib/utils';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

// Use a known completed run ID for the example
const EXAMPLE_RUN_ID = '0a609c75-99d9-449f-a6c8-fa121c8947c6';

export const LandingPage: React.FC = () => {
  useDocumentTitle('AI research you can check');
  const { data: run, isLoading, error } = useRun(EXAMPLE_RUN_ID);
  const [showExample, setShowExample] = useState(false);

  const report = run?.final_report || run?.draft_report || '';
  const sources = run?.sources ?? [];
  const claims = report ? extractClaims(report, run?.sources ?? []) : [];
  const summary = summarizeClaims(claims);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface text-on-surface font-body flex flex-col">
        <header className="border-b border-outline-variant bg-surface">
          <div className="max-w-5xl mx-auto px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-7 h-7 rounded bg-surface-container border border-outline-variant flex items-center justify-center text-teal-accent">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">fact_check</span>
              </span>
              <span className="font-headline text-title-lg text-on-surface">Findly.AI</span>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <NavLink
                to="/new"
                className="px-gutter-md py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-teal-accent transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">bolt</span>
                <span>Start Research</span>
              </NavLink>
              <span className="px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface-variant">⌘K to ask</span>
            </div>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center">
          <div className="max-w-3xl mx-auto px-gutter-lg py-10 flex flex-col gap-3" aria-busy="true">
            <div className="h-10 w-2/3 rounded bg-surface-container-low animate-pulse" />
            <div className="h-40 rounded bg-surface-container-low animate-pulse" />
            <div className="h-64 rounded bg-surface-container-low animate-pulse" />
          </div>
        </main>
        <footer className="border-t border-outline-variant bg-surface-container-low">
          <div className="max-w-5xl mx-auto px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm font-mono text-mono-sm text-on-surface-variant">
            <span>Stack: React + FastAPI + LangGraph + Tavily + Groq</span>
            <span className="text-teal-accent">Evidence over opinions.</span>
          </div>
        </footer>
      </div>
    );
  }

  if (error || !run) {
    return (
      <div className="min-h-screen bg-surface text-on-surface font-body flex flex-col">
        <header className="border-b border-outline-variant bg-surface">
          <div className="max-w-5xl mx-auto px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-7 h-7 rounded bg-surface-container border border-outline-variant flex items-center justify-center text-teal-accent">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">fact_check</span>
              </span>
              <span className="font-headline text-title-lg text-on-surface">Findly.AI</span>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <NavLink
                to="/new"
                className="px-gutter-md py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-teal-accent transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">bolt</span>
                <span>Start Research</span>
              </NavLink>
              <span className="px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface-variant">⌘K to ask</span>
            </div>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center px-gutter-lg">
          <div className="max-w-xl text-center">
            <p className="font-body text-body-lg text-on-surface-variant mb-6">
              Could not load the example report. Start a run to see one.
            </p>
            <NavLink
              to="/new"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-teal-accent transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">bolt</span>
              <span>Start Research</span>
            </NavLink>
          </div>
        </main>
        <footer className="border-t border-outline-variant bg-surface-container-low">
          <div className="max-w-5xl mx-auto px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm font-mono text-mono-sm text-on-surface-variant">
            <span>Stack: React + FastAPI + LangGraph + Tavily + Groq</span>
            <span className="text-teal-accent">Evidence over opinions.</span>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface font-body flex flex-col">
      {/* Minimal Brand Header */}
      <header className="border-b border-outline-variant bg-surface">
        <div className="max-w-5xl mx-auto px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-7 h-7 rounded bg-surface-container border border-outline-variant flex items-center justify-center text-teal-accent">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">fact_check</span>
            </span>
            <span className="font-headline text-title-lg text-on-surface">Findly.AI</span>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <NavLink
              to="/new"
              className="px-gutter-md py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-teal-accent transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">bolt</span>
              <span>Start Research</span>
            </NavLink>
            <span className="px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface-variant">⌘K to ask</span>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-5xl mx-auto px-gutter-lg py-section border-b border-outline-variant">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            <div className="lg:col-span-5 flex flex-col gap-gutter-md">
              <h1 className="font-display text-display-lg text-on-surface text-balance">AI research you can check.</h1>
              <p className="font-body text-body-lg text-on-surface-variant text-pretty">
                Every claim sits beside the exact source passage that backs it. No unverified summaries, no hidden citations.
              </p>
              <div className="flex flex-wrap items-center gap-gutter-sm pt-2">
                <NavLink
                  to="/new"
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-teal-accent transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">bolt</span>
                  <span>Start Research</span>
                </NavLink>
                <span className="px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface-variant">⌘K to ask</span>
              </div>
            </div>

            {/* Real Example Report Card */}
            <div className="lg:col-span-7 bg-surface-container border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm pb-3 border-b border-outline-variant">
                <div className="flex items-center gap-gutter-sm">
                  <span className="font-mono text-mono-sm text-on-surface-variant uppercase">EXAMPLE REPORT</span>
                </div>
                {run?.final_score != null && (
                  <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-mono text-mono-sm tabular-nums">
                    Score {run.final_score}/10
                  </span>
                )}
              </div>

              <h2 className="font-headline text-headline-md text-on-surface">{run?.topic || 'Example research topic'}</h2>

              <div className="flex flex-col gap-3 font-body text-body-md text-on-surface leading-relaxed">
                {report ? (
                  <ReportView
                    report={report}
                    sources={sources}
                    onCitationClick={() => {}}
                    activeCitation={null}
                  />
                ) : (
                  <p className="text-on-surface-variant">Report not available.</p>
                )}
              </div>

              <div className="pt-3 border-t border-outline-variant flex items-center justify-between font-mono text-mono-sm text-on-surface-variant">
                <span>{summary.total > 0 ? `${summary.checked}/${summary.total} cited claims resolve to sources` : 'No citations in this report'}</span>
                <span className="text-teal-accent">Quality gate ≥ 7/10</span>
              </div>
            </div>
          </div>
        </section>

        {/* How it works - simple 4-step list, no cards, no numbers */}
        <section className="max-w-5xl mx-auto px-gutter-lg py-section border-b border-outline-variant">
          <div className="flex items-baseline justify-between gap-gutter-md mb-gutter-lg">
            <div>
              <h2 className="font-headline text-headline-lg text-on-surface">How it works</h2>
            </div>
            <span className="font-mono text-mono-sm text-on-surface-variant">LangGraph · 8-node core</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-gutter-md">
            <div className="bg-surface-container border border-outline-variant rounded-md p-gutter-md flex flex-col gap-1.5">
              <h3 className="font-title text-title-md text-on-surface">Search</h3>
              <p className="font-body text-body-sm text-on-surface-variant">Tavily queries peer-reviewed, preprint, and WHO/FDA indexes.</p>
            </div>
            <div className="bg-surface-container border border-outline-variant rounded-md p-gutter-md flex flex-col gap-1.5">
              <h3 className="font-title text-title-md text-on-surface">Verify</h3>
              <p className="font-body text-body-sm text-on-surface-variant">Scrapes full text and scores source authority (0–100) per passage.</p>
            </div>
            <div className="bg-surface-container border border-outline-variant rounded-md p-gutter-md flex flex-col gap-1.5">
              <h3 className="font-title text-title-md text-on-surface">Write</h3>
              <p className="font-body text-body-sm text-on-surface-variant">Drafts structured prose with inline [1], [2] links to scraped evidence.</p>
            </div>
            <div className="bg-surface-container border border-teal-accent rounded-md p-gutter-md flex flex-col gap-1.5">
              <h3 className="font-title text-title-md text-on-surface">Check</h3>
              <p className="font-body text-body-sm text-on-surface-variant">Critique node enforces score ≥ 7/10 and flags unsupported statements.</p>
            </div>
          </div>
        </section>

        {/* Compare - simplified, no fake stats */}
        <section className="max-w-5xl mx-auto px-gutter-lg py-section">
          <div className="mb-gutter-lg">
            <h2 className="font-headline text-headline-lg text-on-surface">Standard AI vs. Findly</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
            <article className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-on-surface-variant uppercase">STANDARD AI</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container border border-outline-variant font-mono text-mono-sm text-on-surface">Trust me</span>
                </div>
                <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
                  "AI is transforming healthcare by improving diagnostic accuracy in radiology and dermatology while reducing hospital costs across the board."
                </p>
              </div>
              <div className="pt-3 border-t border-outline-variant flex items-center justify-between font-mono text-mono-sm text-on-surface-variant">
                <span>0 primary sources linked</span>
                <span>No verification gate</span>
              </div>
            </article>

            <article className="bg-surface-container border border-teal-accent rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-teal-accent uppercase">FINDLY.AI</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-mono text-mono-sm">Check me</span>
                </div>
                <p className="font-body text-body-md text-on-surface leading-relaxed">
                  Deep learning matches dermatologist sensitivity in skin cancer classification
                  <span className="px-1.5 py-0.5 rounded bg-primary-container text-on-primary-container font-mono text-mono-sm">[3]</span>,
                  though prospective clinical cost-reduction evidence remains uneven
                  <span className="px-1.5 py-0.5 rounded bg-primary-container text-on-primary-container font-mono text-mono-sm">[1]</span>.
                </p>
              </div>
              <div className="pt-3 border-t border-outline-variant flex items-center justify-between font-mono text-mono-sm text-success">
                <span>{summary.total > 0 ? `${summary.checked}/${summary.total} verified sources` : 'Verified sources from real run'}</span>
                <span>Score {run?.final_score ?? '—'}/10 · Passed gate</span>
              </div>
            </article>
          </div>
        </section>
      </main>

      <footer className="border-t border-outline-variant bg-surface-container-low">
        <div className="max-w-5xl mx-auto px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm font-mono text-mono-sm text-on-surface-variant">
          <span>Stack: React + FastAPI + LangGraph + Tavily + Groq</span>
          <span className="text-teal-accent">Evidence over opinions.</span>
        </div>
      </footer>
    </div>
  );
};
