import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { LayoutShell } from './components/layout/LayoutShell';
import { LandingPage } from './pages/LandingPage';
import { NewResearchPage } from './pages/NewResearchPage';
import { ExploreSourcesPage } from './pages/ExploreSourcesPage';
import { BookmarksPage } from './pages/BookmarksPage';
import { LiveRunPage } from './pages/LiveRunPage';
import { ReportsPage } from './pages/ReportsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { RunsPage } from './pages/RunsPage';
import './index.css';

const App: React.FC = () => {
  return (
    <Router>
      <div className="min-h-screen bg-surface text-on-surface">
        <Routes>
          {/* Landing page - no layout shell */}
          <Route path="/" element={<LandingPage />} />

          {/* Workspace pages with layout shell */}
          <Route element={<LayoutShell headerTitle="Runs" />}>
            <Route path="/runs" element={<RunsPage />} />
            <Route path="/threads" element={<RunsPage />} />
          </Route>

          <Route element={<LayoutShell headerTitle="New Research" headerVariant="new-research" />}>
            <Route path="/new" element={<NewResearchPage />} />
          </Route>

          <Route element={<LayoutShell headerTitle="Live Run" headerVariant="live-run" />}>
            <Route path="/runs/:id" element={<LiveRunPage />} />
          </Route>

          <Route element={<LayoutShell headerTitle="Sources" />}>
            <Route path="/sources" element={<ExploreSourcesPage />} />
          </Route>

          <Route element={<LayoutShell headerTitle="Bookmarks" />}>
            <Route path="/bookmarks" element={<BookmarksPage />} />
          </Route>

          <Route element={<LayoutShell headerTitle="Reports" />}>
            <Route path="/reports" element={<ReportsPage />} />
          </Route>

          <Route element={<LayoutShell headerTitle="Notifications" />}>
            <Route path="/notifications" element={<NotificationsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
};

export default App;