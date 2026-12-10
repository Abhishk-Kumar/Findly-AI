import React from 'react';
import { cn } from '../../lib/utils';
import { parseReport } from '../../lib/markdown';
import type { Inline } from '../../lib/markdown';
import type { SourceItem } from '../../types';

interface ReportViewProps {
  report: string;
  sources?: SourceItem[];
  onCitationClick?: (citationNumber: number) => void;
  activeCitation?: number | null;
}

/** Map citation number [n] -> stored source (positional, matching [1]=sources[0]). */
function sourceForCitation(citationNumber: number, sources: SourceItem[] | undefined): SourceItem | undefined {
  if (!sources) return undefined;
  const idx = citationNumber - 1;
  return idx >= 0 && idx < sources.length ? sources[idx] : undefined;
}

export const ReportView: React.FC<ReportViewProps> = ({
  report,
  sources,
  onCitationClick,
  activeCitation,
}) => {
  const blocks = React.useMemo(() => parseReport(report), [report]);
  const [hoverCitation, setHoverCitation] = React.useState<number | null>(null);

  const renderInline = (inlines: Inline[], keyPrefix: string) =>
    inlines.map((node, i) => {
      const key = `${keyPrefix}-${i}`;
      switch (node.type) {
        case 'bold':
          return <strong key={key} className="font-semibold text-on-surface">{node.value}</strong>;
        case 'italic':
          return <em key={key} className="font-serif">{node.value}</em>;
        case 'code':
          return (
            <code key={key} className="font-mono text-mono-sm bg-surface-container-low border border-outline-variant rounded px-1 py-0.5">
              {node.value}
            </code>
          );
        case 'link':
          return (
            <a
              key={key}
              href={node.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-teal-accent underline underline-offset-2 hover:text-primary"
            >
              {node.label}
            </a>
          );
        case 'citation': {
          const src = sourceForCitation(node.number, sources);
          const isActive = activeCitation === node.number;
          const isHovered = hoverCitation === node.number;
          return (
            <span
              key={key}
              className="relative inline-block"
              onMouseEnter={() => setHoverCitation(node.number)}
              onMouseLeave={() => setHoverCitation(null)}
            >
              <button
                type="button"
                onClick={() => onCitationClick?.(node.number)}
                aria-label={`Show evidence for citation ${node.number}`}
                className={cn(
                  'inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded font-mono text-mono-sm tabular-nums align-baseline transition-colors duration-state-change border',
                  (isActive || isHovered) && src
                    ? 'bg-teal-accent text-on-primary border-teal-accent'
                    : 'bg-primary-container text-on-primary-container border-transparent hover:border-teal-accent'
                )}
              >
                [{node.number}]
              </button>
              {isHovered && src && (
                <div className={cn(
                  'absolute left-1/2 -translate-x-1/2 bottom-[calc(100%+6px)] z-50',
                  'w-64 rounded border border-outline-variant bg-surface shadow-[0_4px_20px_-2px_rgba(0,0,0,0.08)]',
                  'font-mono text-mono-sm text-on-surface',
                )}>
                  <div className="px-2.5 py-2 border-b border-outline-variant flex items-center justify-between">
                    <span className="font-label text-label-md text-on-surface">{src.domain || 'Source'}</span>
                    <span className="font-data text-data text-teal-accent">[{node.number}]</span>
                  </div>
                  <p className="px-2.5 py-2 text-body-sm text-on-surface-variant leading-relaxed line-clamp-3">
                    {(src.scraped_content || src.snippet || 'No passage stored.')?.slice(0, 300)}
                  </p>
                </div>
              )}
            </span>
          );
        }
        default:
          return <span key={key}>{node.value}</span>;
      }
    });

  return (
    <article className="font-serif text-serif-lg text-on-surface leading-relaxed max-w-document-measure flex flex-col gap-5">
      {blocks.map((block, i) => {
        const key = `b-${i}`;
        switch (block.kind) {
          case 'h1':
            return (
              <h1 key={key} className="font-display text-display-lg text-on-surface tracking-tighter">
                {renderInline(block.inline, key)}
              </h1>
            );
          case 'h2':
            return (
              <h2 key={key} className="font-heading text-heading-lg text-on-surface pt-4 border-t border-outline-variant mt-4">
                {renderInline(block.inline, key)}
              </h2>
            );
          case 'h3':
            return (
              <h3 key={key} className="font-heading text-heading-md text-on-surface pt-2">
                {renderInline(block.inline, key)}
              </h3>
            );
          case 'hr':
            return <hr key={key} className="border-outline-variant my-4" />;
          case 'li':
            return (
              <div key={key} className="flex gap-3 pl-2">
                <span className="text-teal-accent select-none shrink-0">•</span>
                <p className="flex-1">{renderInline(block.inline, key)}</p>
              </div>
            );
          case 'ol':
            return (
              <div key={key} className="flex gap-3 pl-2">
                <span className="text-teal-accent font-data text-data select-none shrink-0">{i + 1}.</span>
                <p className="flex-1">{renderInline(block.inline, key)}</p>
              </div>
            );
          case 'quote':
            return (
              <blockquote key={key} className="border-l-2 border-teal-accent pl-4 text-on-surface-variant italic font-serif text-serif-lg">
                {renderInline(block.inline, key)}
              </blockquote>
            );
          default:
            return <p key={key} className="text-pretty">{renderInline(block.inline, key)}</p>;
        }
      })}
    </article>
  );
};
