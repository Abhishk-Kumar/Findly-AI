import React from 'react';
import type { SelectedClaim, SourceItem } from '../../types';

interface RightPanelProps {
  selectedClaim?: SelectedClaim | null;
  sources: SourceItem[];
  runId?: string;
  variant?: 'rail' | 'drawer';
  onClose?: () => void;
}

const RAIL_CLASS =
  'w-rail-right shrink-0 border-l border-outline-variant bg-surface-container min-h-full flex-col gap-gutter-md p-gutter-lg';
const DRAWER_CLASS =
  'fixed inset-y-0 right-0 z-50 w-rail-right max-w-[90vw] bg-surface-container border-l border-outline-variant flex-col gap-gutter-md p-gutter-lg overflow-y-auto';

export const RightPanel: React.FC<RightPanelProps> = ({
  selectedClaim,
  sources,
  variant = 'rail',
  onClose,
}) => {
  const rootClass = variant === 'rail' ? `hidden lg:flex ${RAIL_CLASS}` : `flex ${DRAWER_CLASS}`;
  const header = (
    <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
      <span className="font-mono text-mono-sm text-on-surface-variant uppercase">EVIDENCE PANEL</span>
      {variant === 'drawer' && (
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded border border-outline-variant text-on-surface hover:border-teal-accent"
          aria-label="Close evidence panel"
        >
          <span className="material-symbols-outlined text-body-md" aria-hidden="true">close</span>
        </button>
      )}
    </div>
  );
  const primarySource = selectedClaim?.sources[0] || sources[0];
  const credibility = primarySource?.relevance_score
    ? Math.round(primarySource.relevance_score * 100)
    : 0;
  const freshness = primarySource?.created_at
    ? new Date(primarySource.created_at).getFullYear().toString()
    : '—';

  if (!selectedClaim) {
    return (
      <aside className={`${rootClass} min-h-full p-gutter-lg`}>
        {header}
        <div className="flex-1 flex flex-col items-center justify-center text-on-surface-variant text-center p-gutter-lg">
          <span className="material-symbols-outlined text-display-lg text-outline-variant mb-4" aria-hidden="true">fact_check</span>
          <p className="font-body text-body-md">Select a claim in the report to view evidence</p>
          <p className="font-mono text-mono-sm mt-2">Click any cited claim to see supporting sources</p>
        </div>
        <div className="mt-auto pt-gutter-md border-t border-outline-variant font-mono text-mono-sm text-on-surface-variant">
          <span>Stack: React + FastAPI + LangGraph + Tavily + Groq</span>
        </div>
      </aside>
    );
  }

  const statusConfig = {
    verified: { icon: 'check_circle', color: 'text-success', bg: 'bg-success-container', border: 'border-teal-accent' },
    pending: { icon: 'pending', color: 'text-teal-accent', bg: 'bg-primary-container', border: 'border-teal-accent' },
    'needs-review': { icon: 'warning', color: 'text-warning', bg: 'bg-warning-container', border: 'border-warning' },
    failed: { icon: 'cancel', color: 'text-error', bg: 'bg-error-container', border: 'border-error' },
  }[selectedClaim.verificationStatus];

  return (
    <aside className={`${rootClass} min-h-full p-gutter-lg`}>
      {header}
      <div className="flex items-center justify-between">
        <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-mono text-mono-sm">Claim #{selectedClaim.id}</span>
      </div>

      <div className="flex flex-col gap-2">
        {primarySource && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2 py-0.5 rounded bg-primary-container text-on-primary-container font-mono text-mono-sm">{primarySource.domain || 'Source'}</span>
            <span className={`px-2 py-0.5 rounded-full ${statusConfig.bg} ${statusConfig.color} font-mono text-mono-sm`}>
              {selectedClaim.verificationStatus}
            </span>
          </div>
        )}
        {selectedClaim.sectionTitle && (
          <span className="font-mono text-mono-sm text-on-surface-variant uppercase">{selectedClaim.sectionTitle}</span>
        )}
        <p className="font-body text-body-md text-on-surface leading-relaxed">{selectedClaim.text}</p>
      </div>

      {/* Credibility & Freshness */}
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-surface-container-low border border-outline-variant rounded p-2.5 flex flex-col">
          <span className="font-mono text-mono-sm text-on-surface-variant">CREDIBILITY</span>
          <span className="font-mono text-title-lg text-teal-accent tabular-nums">{credibility}/100</span>
        </div>
        <div className="bg-surface-container-low border border-outline-variant rounded p-2.5 flex flex-col">
          <span className="font-mono text-mono-sm text-on-surface-variant">FRESHNESS</span>
          <span className="font-mono text-title-lg text-on-surface tabular-nums">{freshness}</span>
        </div>
      </div>

      {/* Exact Supporting Passage Highlighted in Teal */}
      <div className="flex flex-col gap-2">
        <span className="font-mono text-mono-sm text-on-surface-variant uppercase">SUPPORTING PASSAGE</span>
        <blockquote className="p-3 rounded bg-primary-container border border-teal-accent font-body text-body-sm text-on-surface leading-relaxed">
          {primarySource?.scraped_content || primarySource?.snippet || 'No supporting passage available.'}
        </blockquote>
      </div>

      {/* Additional Sources */}
      {selectedClaim.sources.length > 1 && (
        <div className="flex flex-col gap-2">
          <span className="font-mono text-mono-sm text-on-surface-variant uppercase">ADDITIONAL SOURCES</span>
          <div className="space-y-2">
            {selectedClaim.sources.slice(1).map((source, idx) => (
              <div key={source.id || idx} className="p-2 rounded bg-surface-container-low border border-outline-variant">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-teal-accent">{source.domain}</span>
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    {source.relevance_score ? `${Math.round(source.relevance_score * 100)}/100` : '—'}
                  </span>
                </div>
                <p className="font-body text-body-sm text-on-surface-variant mt-1 line-clamp-2">
                  {source.scraped_content?.slice(0, 200) || source.snippet?.slice(0, 200) || 'No content'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Grounded Metadata */}
      <div className="mt-auto pt-gutter-md border-t border-outline-variant font-mono text-mono-sm text-on-surface-variant">
        <span>Stack: React + FastAPI + LangGraph + Tavily + Groq</span>
      </div>
    </aside>
  );
};