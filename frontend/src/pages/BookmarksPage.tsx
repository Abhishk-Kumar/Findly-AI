import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDebounce } from '../hooks/useDebounce';
import { useBookmarks, useDeleteBookmark } from '../hooks/useQueries';
import { ApiError } from '../services/api';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export const BookmarksPage: React.FC = () => {
  useDocumentTitle('Bookmarks');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const { data: bookmarks = [], isLoading, error } = useBookmarks(debouncedSearch || undefined);
  const deleteBookmark = useDeleteBookmark();

  const errorMsg = (error as ApiError | null)?.message;

  return (
    <div className="max-w-3xl mx-auto px-gutter-lg py-10 flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <span className="font-mono text-mono-sm text-on-surface-variant uppercase">BOOKMARKS</span>
        <h1 className="font-headline text-headline-xl text-on-surface">Saved findings</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Quotes you saved from a report, with the run they came from.
        </p>
      </header>

      <div className="flex items-center gap-3 px-4 py-2.5 rounded bg-surface-container-low border border-outline-variant focus-within:border-teal-accent">
        <span className="material-symbols-outlined text-title-lg text-teal-accent" aria-hidden="true">search</span>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search saved findings…"
          aria-label="Search bookmarks"
          className="w-full bg-transparent border-0 p-0 font-body text-body-md text-on-surface focus:ring-0 placeholder:text-outline"
        />
      </div>

      {errorMsg && (
        <div role="alert" className="border border-error bg-error-container text-error rounded-md p-gutter-md font-body text-body-md">
          {errorMsg}
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col gap-2.5" aria-busy="true">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 rounded-md bg-surface-container-low border border-outline-variant animate-pulse" />
          ))}
        </div>
      ) : bookmarks.length === 0 ? (
        <div className="rounded-md border border-dashed border-outline bg-surface-container-low p-10 text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-display-lg text-outline-variant" aria-hidden="true">bookmark</span>
          <p className="font-headline text-headline-md text-on-surface">
            {debouncedSearch ? 'No bookmarks match that search' : 'No bookmarks yet'}
          </p>
          <p className="font-body text-body-md text-on-surface-variant max-w-md">
            Open a finished report and save a quote from it — it will show up here with a link back to the run.
          </p>
          <Link to="/history" className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-teal-accent transition-colors duration-state-change">
            Browse your runs
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {bookmarks.map((b) => (
            <article
              key={b.id}
              className="group border rounded-md bg-surface-container border-outline-variant p-gutter-md flex flex-col gap-2"
            >
              {b.section_title && (
                <span className="font-mono text-mono-sm text-teal-accent uppercase">{b.section_title}</span>
              )}
              <p className="font-body text-body-lg text-on-surface leading-relaxed">“{b.quote_text}”</p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-mono-sm text-on-surface-variant">
                  <Link to={`/runs/${b.run_id}`} className="text-teal-accent hover:underline truncate max-w-xs">
                    {b.topic}
                  </Link>
                  <span>{formatDate(b.created_at)}</span>
                  {b.source_url && (
                    <a href={b.source_url} target="_blank" rel="noopener noreferrer" className="text-teal-accent hover:underline truncate max-w-xs">
                      source ↗
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => deleteBookmark.mutate(b.id)}
                  disabled={deleteBookmark.isPending && deleteBookmark.variables === b.id}
                  className="font-mono text-mono-sm text-on-surface-variant hover:text-error disabled:opacity-50"
                >
                  {deleteBookmark.isPending && deleteBookmark.variables === b.id ? 'removing…' : 'remove'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};