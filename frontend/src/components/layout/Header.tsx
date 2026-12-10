import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

interface HeaderProps {
  variant?: 'landing' | 'workspace' | 'live-run' | 'new-research';
  title?: string;
  showBackLink?: boolean;
  backHref?: string;
  onMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  variant = 'workspace',
  title,
  showBackLink = true,
  backHref = '/',
  onMenu,
}) => {
  const location = useLocation();
  const isLanding = variant === 'landing' || location.pathname === '/';

  if (isLanding) {
    return (
      <header className="border-b border-outline-variant bg-surface">
        <div className="max-w-5xl mx-auto px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-7 h-7 rounded bg-surface-container border border-outline-variant flex items-center justify-center text-teal-accent">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">fact_check</span>
            </span>
            <span className="font-headline text-title-lg text-on-surface">Findly.AI</span>
            <span className="font-mono text-mono-sm text-on-surface-variant ml-2 hidden sm:inline">The Evidence Desk</span>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <NavLink
              to="/new"
              className="px-gutter-md py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-teal-accent transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">bolt</span>
              <span>Start Research</span>
            </NavLink>
            <span className="hidden md:inline-block px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface-variant">⌘K to ask</span>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="border-b border-outline-variant bg-surface">
      <div className="max-w-5xl mx-auto px-gutter-lg h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onMenu && (
            <button
              type="button"
              onClick={onMenu}
              className="lg:hidden -ml-1 p-1.5 rounded border border-outline-variant text-on-surface hover:border-teal-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent"
              aria-label="Open navigation"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">menu</span>
            </button>
          )}
          {showBackLink && (
            <NavLink
              to={backHref}
              className="inline-flex items-center gap-1.5 text-on-surface-variant hover:text-on-surface font-label text-label-md"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
              <span>Evidence Desk</span>
            </NavLink>
          )}
          {showBackLink && <span className="text-outline">/</span>}
          <span className="font-headline text-title-md text-on-surface">{title || 'Workspace'}</span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-full bg-surface-container border border-outline-variant flex items-center justify-center font-mono text-mono-sm text-on-surface">AK</span>
        </div>
      </div>
    </header>
  );
};