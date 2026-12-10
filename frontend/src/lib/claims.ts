import type { SourceItem } from '../types';

export interface ReportClaim {
  id: string;
  section: string;
  text: string;
  citationNumbers: number[];
  sources: SourceItem[];
  status: 'verified' | 'needs-review';
}

const CITATION_RE = /\[(\d{1,2})\]/g;

function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

/** Parse the report's References section into a {refNumber -> url} map. */
function parseReferenceUrls(report: string): Map<number, string> {
  const map = new Map<number, string>();
  const refHeader = report.search(/^##\s+References/m);
  if (refHeader === -1) return map;
  const refSection = report.slice(refHeader);
  const lineRe = /^\s*(?:[-*]|\d+[.)])?\s*\[?(\d{1,2})\]?[.)]?\s*[:-]?\s*(https?:\/\/\S+|\S+\.\S{2,})/gim;
  let m: RegExpExecArray | null;
  while ((m = lineRe.exec(refSection)) !== null) {
    const num = parseInt(m[1], 10);
    if (!map.has(num)) map.set(num, m[2].replace(/[.,;)]+$/, ''));
  }
  return map;
}

function resolveSourceIndex(
  citationNumber: number,
  refUrls: Map<number, string>,
  sources: SourceItem[]
): number {
  const refUrl = refUrls.get(citationNumber);
  if (refUrl) {
    const clean = refUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    const byUrl = sources.findIndex((s) => s.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').startsWith(clean));
    if (byUrl >= 0) return byUrl;
    const refDomain = domainOf(refUrl);
    const byDomain = sources.findIndex((s) => domainOf(s.url) === refDomain || s.domain === refDomain);
    if (byDomain >= 0) return byDomain;
  }
  const positional = citationNumber - 1;
  return positional >= 0 && positional < sources.length ? positional : -1;
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'“(])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * Derive claims from the real generated report + the run's stored sources.
 * A claim is 'verified' only when at least one citation resolves to a stored source.
 */
export function extractClaims(report: string, sources: SourceItem[]): ReportClaim[] {
  if (!report?.trim() || sources.length === 0) return [];

  const refUrls = parseReferenceUrls(report);
  const claims: ReportClaim[] = [];
  let section = 'Report';
  let claimIndex = 0;

  const lines = report.split('\n');
  for (const rawLine of lines) {
    const heading = rawLine.match(/^#{1,4}\s+(.*)$/);
    if (heading) {
      section = heading[1].replace(/[*_`]/g, '').trim();
      continue;
    }
    if (/^\s*([-*]|\d+[.)])\s+/.test(rawLine) && !CITATION_RE.test(rawLine)) {
      CITATION_RE.lastIndex = 0;
      continue;
    }
    CITATION_RE.lastIndex = 0;
    if (!CITATION_RE.test(rawLine)) continue;
    CITATION_RE.lastIndex = 0;
    if (/^https?:\/\//i.test(rawLine)) continue;

    for (const sentence of splitSentences(rawLine.replace(/\n+/g, ' '))) {
      const numbers = Array.from(sentence.matchAll(CITATION_RE), (m) => parseInt(m[1], 10));
      if (numbers.length === 0) continue;

      const resolvedIndexes = Array.from(
        new Set(numbers.map((n) => resolveSourceIndex(n, refUrls, sources)).filter((i) => i >= 0))
      );
      const matched = resolvedIndexes.map((i) => sources[i]);
      claimIndex += 1;
      claims.push({
        id: String(claimIndex),
        section,
        text: sentence.replace(CITATION_RE, '').replace(/\s{2,}/g, ' ').trim(),
        citationNumbers: numbers,
        sources: matched,
        status: matched.length > 0 ? 'verified' : 'needs-review',
      });
    }
  }
  return claims;
}

export interface VerificationSummary {
  checked: number;
  total: number;
  percent: number;
}

export function summarizeClaims(claims: ReportClaim[]): VerificationSummary {
  const checked = claims.filter((c) => c.status === 'verified').length;
  const total = claims.length;
  return {
    checked,
    total,
    percent: total === 0 ? 0 : Math.round((checked / total) * 100),
  };
}