import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { LeftSidebar } from './LeftSidebar';
import { RightPanel } from './RightPanel';
import { cn } from '../../lib/utils';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { SelectedClaim, WorkspaceContext } from '../../types';

interface RunLayoutState {
  railCompact: boolean;
  hideRightPanel: boolean;
  setRailCompact: (v: boolean) => void;
  setHideRightPanel: (v: boolean) => void;
}

const RunLayoutContext = createContext<RunLayoutState>({
  railCompact: false,
  hideRightPanel: false,
  setRailCompact: () => {},
  setHideRightPanel: () => {},
});

export const useRunLayout = (): RunLayoutState => useContext(RunLayoutContext);

interface LayoutShellProps {
  headerVariant?: 'workspace' | 'live-run' | 'new-research';
  headerTitle?: string;
  showBackLink?: boolean;
  backHref?: string;
  railCompact?: boolean;
  hideRightPanel?: boolean;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({
  headerVariant = 'workspace',
  headerTitle,
  showBackLink = true,
  backHref = '/',
  railCompact: propRailCompact = false,
  hideRightPanel: propHideRightPanel = false,
}) => {
  const [railCompact, setRailCompact] = useState(propRailCompact);
  const [hideRightPanel, setHideRightPanel] = useState(propHideRightPanel);
  const navigate = useNavigate();
  const location = useLocation();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const [selectedClaim, setSelectedClaim] = useState<SelectedClaim | null>(null);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  // Path the mobile evidence drawer was opened on — navigating away closes it,
  // derived at render time so no state-sync effect is needed.
  const [drawerPath, setDrawerPath] = useState<string | null>(null);

  const handleNewResearch = useCallback(() => {
    setMenuOpen(false);
    navigate('/new');
  }, [navigate]);

  const handleClaimSelect = useCallback(
    (claim: SelectedClaim | null) => {
      setSelectedClaim(claim);
      if (claim) {
        setRightPanelOpen(true);
        setDrawerPath(location.pathname);
      } else {
        setDrawerPath(null);
      }
    },
    [location.pathname]
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        handleNewResearch();
      }
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    },
    [handleNewResearch]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const mobileDrawerOpen = !isDesktop && rightPanelOpen && drawerPath === location.pathname;
  const isLiveRun = location.pathname.startsWith('/runs/');
  const isNewResearch = location.pathname === '/new';

  return (
    <RunLayoutContext.Provider value={{ railCompact, setRailCompact, hideRightPanel, setHideRightPanel }}>
      <div className="bg-surface text-on-surface font-body min-h-screen flex flex-col">
      <Header
        variant={isNewResearch ? 'new-research' : isLiveRun ? 'live-run' : headerVariant}
        title={headerTitle}
        showBackLink={showBackLink && !isNewResearch}
        backHref={backHref}
        onMenu={() => setMenuOpen(true)}
      />

      <div className="flex-1 flex relative">
        {/* Left rail (desktop) / drawer (mobile) */}
        <LeftSidebar onNewResearch={handleNewResearch} compact={railCompact} />
        {menuOpen && !isDesktop && (
          <>
            <div
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />
            <LeftSidebar
              variant="drawer"
              onNewResearch={handleNewResearch}
              onNavigate={() => setMenuOpen(false)}
            />
          </>
        )}

        {/* Main content — flex layout places it between the rails */}
        <main className={cn('flex-1 min-w-0', !isDesktop && 'pb-20')}>
          <Outlet context={{ onClaimSelect: handleClaimSelect } satisfies WorkspaceContext} />
        </main>

        {/* Right rail (desktop) */}
        {!hideRightPanel && isDesktop && rightPanelOpen && (
          <RightPanel selectedClaim={selectedClaim} sources={selectedClaim?.sources ?? []} />
        )}
      </div>

      {/* Mobile evidence drawer */}
      {!isDesktop && mobileDrawerOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/50 z-40"
            onClick={() => setRightPanelOpen(false)}
            aria-hidden="true"
          />
          <RightPanel
            variant="drawer"
            selectedClaim={selectedClaim}
            sources={selectedClaim?.sources ?? []}
            onClose={() => setRightPanelOpen(false)}
          />
        </>
      )}
    </div>
    {!isDesktop && (
      <div className="lg:hidden fixed bottom-0 left-0 right-0 border-t border-outline-variant bg-surface-container-low p-gutter-sm z-30 flex gap-2">
        <button
          type="button"
          onClick={() => {
            setRightPanelOpen(!rightPanelOpen);
            if (!rightPanelOpen) setDrawerPath(location.pathname);
          }}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary font-label text-label-md"
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            {rightPanelOpen ? 'chevron_left' : 'chevron_right'}
          </span>
          <span>Evidence Panel</span>
        </button>
        <button
          type="button"
          onClick={handleNewResearch}
          className="flex items-center justify-center px-4 py-2.5 rounded border border-outline text-on-surface font-label text-label-md"
          aria-label="New research thread"
        >
          <span className="material-symbols-outlined" aria-hidden="true">add</span>
        </button>
      </div>
    )}
    </RunLayoutContext.Provider>
    );
  };
