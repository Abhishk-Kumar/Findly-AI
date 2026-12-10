import type { PipelineStatus, ResearchStatusEvent } from '../types';

export interface PipelineNode {
  key: string;
  label: string;
  detail: string;
  timingKeys: string[];
  status: 'done' | 'active' | 'queued' | 'failed';
  seconds: number | null;
}

interface NodeDef {
  key: string;
  label: string;
  detail: string;
  timingKeys: string[];
  status: PipelineStatus | PipelineStatus[];
}

export const NODE_DEFS: NodeDef[] = [
  { key: 'search', label: 'Search', detail: 'Tavily multi-index query', timingKeys: ['search'], status: 'searching' },
  { key: 'select_sources', label: 'Select Sources', detail: 'Rank results for deep extraction', timingKeys: ['select_sources'], status: 'selecting_sources' },
  { key: 'scrape', label: 'Scrape', detail: 'Full-text passage extraction', timingKeys: ['scrape'], status: 'scraping' },
  { key: 'synthesize', label: 'Synthesize', detail: 'Multi-source research notes', timingKeys: ['synthesize'], status: 'analyzing' },
  { key: 'write', label: 'Write', detail: 'Draft report with citations', timingKeys: ['write'], status: 'writing' },
  { key: 'critique', label: 'Critique', detail: 'Quality gate score N/10', timingKeys: ['critique'], status: 'critiquing' },
  { key: 'revise', label: 'Revise', detail: 'Close flagged gaps', timingKeys: ['revise'], status: 'revising' },
  { key: 'finalize', label: 'Finalize', detail: 'Persist final dossier', timingKeys: ['finalize'], status: 'completed' },
];

const ORDER: PipelineStatus[] = [
  'queued',
  'searching',
  'selecting_sources',
  'scraping',
  'analyzing',
  'writing',
  'critiquing',
  'revising',
  'completed',
];

function statusIndex(status: string): number {
  const idx = ORDER.indexOf(status as PipelineStatus);
  if (idx >= 0) return idx;
  // Map unknown/terminal states
  if (status === 'failed') return -2;
  return 0;
}

function nodeTiming(timings: Record<string, number>, keys: string[]): number | null {
  let total = 0;
  let found = false;
  for (const [key, value] of Object.entries(timings || {})) {
    if (keys.some((k) => key === k || key.startsWith(`${k}_`) || key.startsWith(`${k}pass`))) {
      total += value || 0;
      found = true;
    }
  }
  return found ? Math.round(total * 10) / 10 : null;
}

/**
 * Build the 8-node execution trace from real run status + step_timings.
 * `currentStatus` is the run status; `failedAt` marks which node errored.
 */
export function buildPipeline(
  currentStatus: string,
  timings: Record<string, number>,
  failed: boolean
): PipelineNode[] {
  const currentIndex = statusIndex(currentStatus);
  return NODE_DEFS.map((def, idx) => {
    const isArray = Array.isArray(def.status);
    const matches = isArray
      ? (def.status as PipelineStatus[]).includes(currentStatus as PipelineStatus)
      : def.status === currentStatus;

    let state: PipelineNode['status'];
    if (failed && currentIndex === -2) {
      // Failure: mark every node with real timing as done, the first one
      // without a timing entry as failed, and leave the rest queued.
      const firstPending = NODE_DEFS.findIndex((d) => nodeTiming(timings, d.timingKeys) === null);
      if (firstPending === -1) state = 'done';
      else if (idx === firstPending) state = 'failed';
      else state = idx < firstPending ? 'done' : 'queued';
    } else if (matches) {
      state = 'active';
    } else if (currentIndex > idx || currentStatus === 'completed') {
      state = 'done';
    } else {
      state = 'queued';
    }

    const seconds = nodeTiming(timings, def.timingKeys);
    return {
      key: def.key,
      label: def.label,
      detail: def.detail,
      timingKeys: def.timingKeys,
      status: state,
      seconds,
    };
  });
}

/** Progress percent from the latest SSE event or persisted run. */
export function currentProgress(event: ResearchStatusEvent | null, fallback: number): number {
  if (!event) return fallback;
  return typeof event.progress_pct === 'number' ? event.progress_pct : fallback;
}