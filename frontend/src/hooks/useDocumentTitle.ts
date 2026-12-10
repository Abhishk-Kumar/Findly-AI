import { useEffect } from 'react';

const SUFFIX = 'Findly.AI';

/** Keeps the browser tab title in sync with the active screen. */
export function useDocumentTitle(title?: string): void {
  useEffect(() => {
    document.title = title ? `${title} · ${SUFFIX}` : SUFFIX;
  }, [title]);
}
