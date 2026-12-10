import React from 'react';
import { Link } from 'react-router-dom';
import { useNotifications } from '../hooks/useQueries';
import { ApiError } from '../services/api';
import { cn } from '../lib/utils';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const NotificationsPage: React.FC = () => {
  useDocumentTitle('Notifications');
  const { data: notifications = [], isLoading, error } = useNotifications();
  const errorMsg = (error as ApiError | null)?.message;

  return (
    <div className="max-w-3xl mx-auto px-gutter-lg py-10 flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <span className="font-mono text-mono-sm text-on-surface-variant uppercase">SYSTEM · NOTIFICATIONS</span>
        <h1 className="font-headline text-headline-xl text-on-surface">Run activity</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Derived from your stored runs — completions and failures, newest first.
        </p>
      </header>

      {errorMsg && (
        <div role="alert" className="border border-error bg-error-container text-error rounded-md p-gutter-md font-body text-body-md">
          {errorMsg}
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col gap-2.5" aria-busy="true">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-16 rounded-md bg-surface-container-low border border-outline-variant animate-pulse" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="rounded-md border border-dashed border-outline bg-surface-container-low p-10 text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-display-lg text-outline-variant" aria-hidden="true">notifications</span>
          <p className="font-headline text-headline-md text-on-surface">No activity yet</p>
          <p className="font-body text-body-md text-on-surface-variant max-w-md">
            Notifications appear when a run finishes or fails.
          </p>
          <Link to="/new" className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-teal-accent transition-colors duration-state-change">
            Start a run
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {notifications.map((n) => (
            <Link
              key={n.id}
              to={`/runs/${n.run_id}`}
              className={cn(
                'border rounded-md p-gutter-md flex items-start gap-3 hover:border-teal-accent transition-colors duration-state-change',
                n.kind === 'failed'
                  ? 'bg-error-container border-error'
                  : 'bg-surface-container border-outline-variant'
              )}
            >
              <span className={cn(
                'material-symbols-outlined text-title-lg mt-0.5',
                n.kind === 'failed' ? 'text-error' : 'text-success'
              )} aria-hidden="true">
                {n.kind === 'failed' ? 'error' : 'check_circle'}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-3">
                  <span className="font-label text-label-md text-on-surface">{n.title}</span>
                  <span className="font-mono text-mono-sm text-on-surface-variant shrink-0">{formatTime(n.created_at)}</span>
                </span>
                <span className="block font-body text-body-sm text-on-surface-variant mt-0.5">{n.body}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};