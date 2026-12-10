export type Inline =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; label: string; href: string }
  | { type: 'citation'; number: number };

export interface Block {
  kind: 'h1' | 'h2' | 'h3' | 'p' | 'li' | 'ol' | 'quote' | 'hr';
  inline: Inline[];
  ordered?: boolean;
}


function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /(\*\*[^*]+\*\*)|(\*[^*\n]+\*)|(`[^`]+`)|(\[[^\]]+\]\([^)]+\))|(\[(\d{1,2})\])/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push({ type: 'text', value: text.slice(last, m.index) });
    if (m[1]) out.push({ type: 'bold', value: m[1].slice(2, -2) });
    else if (m[2]) out.push({ type: 'italic', value: m[2].slice(1, -1) });
    else if (m[3]) out.push({ type: 'code', value: m[3].slice(1, -1) });
    else if (m[4]) {
      const linkMatch = m[4].match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) out.push({ type: 'link', label: linkMatch[1], href: linkMatch[2] });
      else out.push({ type: 'text', value: m[4] });
    } else if (m[5]) out.push({ type: 'citation', number: parseInt(m[5], 10) });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ type: 'text', value: text.slice(last) });
  return out;
}

export function parseReport(markdown: string): Block[] {
  const blocks: Block[] = [];
  const lines = markdown.split('\n');
  let listMode: 'ul' | 'ol' | null = null;

  const flushList = () => {
    listMode = null;
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushList();
      continue;
    }
    const h3 = line.match(/^###\s+(.*)$/);
    const h2 = line.match(/^##\s+(.*)$/);
    const h1 = line.match(/^#\s+(.*)$/);
    const ul = line.match(/^\s*[-*]\s+(.*)$/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    const quote = line.match(/^>\s?(.*)$/);

    if (h1) {
      flushList();
      blocks.push({ kind: 'h1', inline: parseInline(h1[1].replace(/[*_`]/g, '')) });
    } else if (h2) {
      flushList();
      blocks.push({ kind: 'h2', inline: parseInline(h2[1].replace(/[*_`]/g, '')) });
    } else if (h3) {
      flushList();
      blocks.push({ kind: 'h3', inline: parseInline(h3[1].replace(/[*_`]/g, '')) });
    } else if (/^\s*(---|\*\*\*)\s*$/.test(line)) {
      flushList();
      blocks.push({ kind: 'hr', inline: [] });
    } else if (ul) {
      if (listMode !== 'ul') {
        listMode = 'ul';
      }
      blocks.push({ kind: 'li', inline: parseInline(ul[1]) });
    } else if (ol) {
      if (listMode !== 'ol') {
        listMode = 'ol';
      }
      blocks.push({ kind: 'ol', inline: parseInline(ol[1]), ordered: true });
    } else if (quote) {
      flushList();
      blocks.push({ kind: 'quote', inline: parseInline(quote[1]) });
    } else {
      flushList();
      blocks.push({ kind: 'p', inline: parseInline(line) });
    }
  }
  return blocks;
}
