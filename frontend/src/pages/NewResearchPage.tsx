import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreateRun } from '../hooks/useQueries';
import type { ResearchDepth, ResearchTone } from '../types';
import { cn } from '../lib/utils';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const DEPTHS: { value: ResearchDepth; label: string; desc: string }[] = [
  { value: 'Quick', label: 'Quick Scan', desc: 'Short report, fewer sources' },
  { value: 'Standard', label: 'Standard', desc: 'Balanced depth and source count' },
  { value: 'Deep', label: 'Deep Dive', desc: 'Long-form, strict quality gate' },
];

const TONES: ResearchTone[] = ['Formal', 'Conversational', 'Technical', 'Executive'];

// Must match backend SOURCE_TYPE_DOMAINS keys exactly
const SOURCE_TYPES: { value: string; label: string; domains: string }[] = [
  { value: 'peer-reviewed', label: 'Peer-reviewed journals', domains: 'PubMed, Nature, ScienceDirect...' },
  { value: 'preprints', label: 'Preprints', domains: 'arXiv, bioRxiv, medRxiv...' },
  { value: 'guidance', label: 'WHO/FDA guidance', domains: 'WHO, FDA, EMA, gov.uk...' },
  { value: 'news', label: 'News wire', domains: 'Reuters, AP, BBC...' },
  { value: 'academic', label: 'Academic & university sites', domains: '.edu, .ac.uk, scholar.google.com' },
];

export const NewResearchPage: React.FC = () => {
  useDocumentTitle('New research');
  const navigate = useNavigate();
  const createRun = useCreateRun();

  const [topic, setTopic] = useState('');
  const [depth, setDepth] = useState<ResearchDepth>('Standard');
  const [tone, setTone] = useState<ResearchTone>('Formal');
  const [qualityBar, setQualityBar] = useState(7);
  const [maxRevisions, setMaxRevisions] = useState(3);
  const [subQuestions, setSubQuestions] = useState<string[]>(['']);
  const [sourceTypes, setSourceTypes] = useState<string[]>(['peer-reviewed', 'guidance']);
  const [touched, setTouched] = useState(false);

  const topicError =
    touched && topic.trim().length < 3
      ? topic.trim().length === 0
        ? 'Enter a research question to continue.'
        : 'Use at least 3 characters.'
      : null;

  const toggleSourceType = (value: string) => {
    setSourceTypes((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  };

  const addSubQuestion = () => {
    setSubQuestions((prev) => [...prev, '']);
  };

  const removeSubQuestion = (index: number) => {
    setSubQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const setSubQuestion = (index: number, value: string) => {
    setSubQuestions((prev) => prev.map((q, i) => (i === index ? value : q)));
  };

  const startResearch = async () => {
    setTouched(true);
    if (topic.trim().length < 3) return;

    try {
      const run = await createRun.mutateAsync({
        topic: topic.trim(),
        depth,
        tone,
        quality_bar: qualityBar,
        max_revisions: maxRevisions,
        sub_questions: subQuestions.map((q) => q.trim()).filter((q) => q.length > 0),
        source_types: sourceTypes,
      });
      navigate(`/runs/${run.id}`);
    } catch {
      // Error rendered below from mutation state
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void startResearch();
  };

  return (
    <main className="max-w-4xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
      {/* Header with brand */}
      <header className="flex items-center justify-between">
        <span className="font-headline text-headline-lg text-on-surface">Findly.AI</span>
        <span className="px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface-variant">⌘K</span>
      </header>

      {/* Command bar form */}
      <form
        onSubmit={handleSubmit}
        className="bg-surface-container border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
        noValidate
      >
        <div className="flex items-center justify-between">
          <span className="font-mono text-mono-sm text-on-surface-variant uppercase">COMMAND BAR · NEW THREAD</span>
          <span className="px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface-variant">⌘K</span>
        </div>

        <label className={cn(
          'flex items-center gap-3 px-gutter-md py-3 rounded bg-surface-container-low border',
          topicError ? 'border-error' : 'border-teal-accent'
        )}>
          <span className="material-symbols-outlined text-title-lg text-teal-accent" aria-hidden="true">search</span>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder="What should Findly research?"
            aria-label="Research question"
            aria-invalid={!!topicError}
            className="w-full bg-transparent border-0 p-0 font-headline text-headline-md text-on-surface focus:ring-0 placeholder:text-outline"
          />
        </label>
        {topicError && (
          <p role="alert" className="font-body text-body-sm text-error -mt-2">{topicError}</p>
        )}

        {/* Pickers & quality gate */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg pt-2">
          <div className="flex flex-col gap-2">
            <span className="font-mono text-mono-sm text-on-surface-variant uppercase">DEPTH</span>
            <div className="flex flex-wrap gap-2">
              {DEPTHS.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  aria-pressed={depth === d.value}
                  onClick={() => setDepth(d.value)}
                  title={d.desc}
                  className={cn(
                    'px-3 py-1.5 rounded border font-label text-label-md transition-colors duration-state-change',
                    depth === d.value
                      ? 'bg-primary-container border-teal-accent text-on-primary-container'
                      : 'bg-surface-container-low border-outline-variant text-on-surface-variant hover:border-teal-accent'
                  )}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-mono text-mono-sm text-on-surface-variant uppercase">TONE</span>
            <div className="flex flex-wrap gap-2">
              {TONES.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={tone === t}
                  onClick={() => setTone(t)}
                  className={cn(
                    'px-3 py-1.5 rounded border font-label text-label-md transition-colors duration-state-change',
                    tone === t
                      ? 'bg-primary-container border-teal-accent text-on-primary-container'
                      : 'bg-surface-container-low border-outline-variant text-on-surface-variant hover:border-teal-accent'
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-mono-sm text-on-surface-variant uppercase">QUALITY THRESHOLD</span>
              <span className="font-mono text-mono-sm text-teal-accent tabular-nums">{qualityBar}/10</span>
            </div>
            <input
              type="range"
              min={5}
              max={10}
              value={qualityBar}
              onChange={(e) => setQualityBar(parseInt(e.target.value, 10))}
              aria-label="Quality threshold"
              className="w-full accent-teal-accent"
            />
            <div className="flex justify-between font-mono text-mono-sm text-on-surface-variant">
              <span>Lenient (5)</span>
              <span>Strict (10)</span>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              Higher = stricter gate, more revision passes if score is below the bar.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-mono text-mono-sm text-on-surface-variant uppercase">MAX REVISIONS</span>
            <div className="inline-flex w-fit items-center border border-outline-variant rounded bg-surface-container-low">
              <button
                type="button"
                aria-label="Decrease revisions"
                onClick={() => setMaxRevisions((v) => Math.max(1, v - 1))}
                className="px-3 py-1.5 font-mono text-mono-sm text-on-surface-variant border-r border-outline-variant"
              >
                -
              </button>
              <span className="px-4 py-1.5 font-mono text-mono-sm text-on-surface tabular-nums">{maxRevisions}</span>
              <button
                type="button"
                aria-label="Increase revisions"
                onClick={() => setMaxRevisions((v) => Math.min(5, v + 1))}
                className="px-3 py-1.5 font-mono text-mono-sm text-on-surface-variant border-l border-outline-variant"
              >
                +
              </button>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              Each revision pass re-writes the report after critique. Higher = more thorough, slower.
            </p>
          </div>
        </div>

        {createRun.isError && (
          <p role="alert" className="font-body text-body-md text-error border border-error bg-error-container rounded p-3">
            Could not start the run: {createRun.error.message}
          </p>
        )}
      </form>

      {/* Editable research plan */}
      <section className="bg-surface-container border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
          <div>
            <span className="font-mono text-mono-sm text-teal-accent uppercase block">CLARIFY BEFORE RESEARCH</span>
            <h2 className="font-headline text-headline-md text-on-surface">Editable research plan</h2>
          </div>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            {subQuestions.filter(q => q.trim()).length} sub-questions · {sourceTypes.length} source types
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <span className="font-mono text-mono-sm text-on-surface-variant uppercase">SUB-QUESTIONS</span>
          {subQuestions.map((q, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="text"
                value={q}
                onChange={(e) => setSubQuestion(i, e.target.value)}
                aria-label={`Sub-question ${i + 1}`}
                placeholder={`Sub-question ${i + 1} (optional)`}
                className="flex-1 px-3 py-2 rounded bg-surface-container-low border border-outline-variant focus:border-teal-accent focus:ring-1 focus:ring-teal-accent font-body text-body-md text-on-surface placeholder:text-outline"
              />
              {subQuestions.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeSubQuestion(i)}
                  className="p-1.5 rounded text-on-surface-variant hover:text-error"
                  aria-label={`Remove sub-question ${i + 1}`}
                >
                  <span className="material-symbols-outlined text-title-sm">close</span>
                </button>
              )}
            </div>
          ))}
          {subQuestions.length < 6 && (
            <button
              type="button"
              onClick={addSubQuestion}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border bg-surface-container-low border-outline-variant text-on-surface-variant hover:border-teal-accent font-label text-label-sm"
            >
              <span className="material-symbols-outlined text-body-sm" aria-hidden="true">add</span>
              Add sub-question
            </button>
          )}
          <p className="font-body text-body-sm text-on-surface-variant">
            Sub-questions are folded into the search query so the pipeline covers each angle.
          </p>
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <span className="font-mono text-mono-sm text-on-surface-variant uppercase">SOURCE TYPES</span>
          <div className="flex flex-wrap gap-2">
            {SOURCE_TYPES.map((s) => (
              <button
                key={s.value}
                type="button"
                aria-pressed={sourceTypes.includes(s.value)}
                onClick={() => toggleSourceType(s.value)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded border font-label text-label-md transition-colors duration-state-change',
                  sourceTypes.includes(s.value)
                    ? 'bg-primary-container border-teal-accent text-on-primary-container'
                    : 'bg-surface-container-low border-outline-variant text-on-surface-variant hover:border-teal-accent'
                )}
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  {sourceTypes.includes(s.value) ? 'check' : 'add'}
                </span>
                {s.label}
              </button>
            ))}
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            Selected types narrow the search to trusted domains ({SOURCE_TYPES.filter(s => sourceTypes.includes(s.value)).map(s => s.domains).join(', ')}).
          </p>
        </div>

        <div className="pt-gutter-md border-t border-outline-variant flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/runs')}
            className="px-gutter-md py-2.5 rounded bg-surface-container border border-outline text-on-surface font-label text-label-lg hover:border-teal-accent transition-colors duration-state-change"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void startResearch()}
            disabled={createRun.isPending}
            className="inline-flex items-center gap-2 px-gutter-lg py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-teal-accent disabled:opacity-50 transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">play_arrow</span>
            {createRun.isPending ? 'Starting…' : 'Start research'}
          </button>
        </div>
      </section>
    </main>
  );
};
