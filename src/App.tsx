import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AppShell, type WorkspaceView } from './components/AppShell.tsx';
import { api, ApiError } from './lib/api.ts';
import { AuthPage } from './pages/AuthPage.tsx';
import { CheckerPage } from './pages/CheckerPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { HistoryPage } from './pages/HistoryPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { ResultsPage } from './pages/ResultsPage.tsx';
import type {
  CorrectionMode,
  CorrectionRecord,
  PublicUser,
  WritingTone,
} from './types.ts';

type TopRoute = 'landing' | 'auth' | 'workspace';

export default function App() {
  const [route, setRoute] = useState<TopRoute>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [workspaceView, setWorkspaceView] = useState<WorkspaceView>('dashboard');

  const [bootstrapping, setBootstrapping] = useState(true);
  const [user, setUser] = useState<PublicUser | null>(null);

  const [history, setHistory] = useState<CorrectionRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [activeRecord, setActiveRecord] = useState<CorrectionRecord | null>(null);
  const [checkerText, setCheckerText] = useState('');
  const [checkerTone, setCheckerTone] = useState<WritingTone>('Professional');

  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await api.listCorrections();
      setHistory(res.records);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUser(null);
        setRoute('auth');
      }
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      try {
        const res = await api.me();
        if (!cancelled) {
          setUser(res.user);
        }
      } catch {
        if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setBootstrapping(false);
        }
      }
    }
    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (user && route === 'workspace') {
      loadHistory();
    }
  }, [user, route, loadHistory]);

  function handleNavigateAuth(mode: 'login' | 'signup') {
    setAuthMode(mode);
    setRoute('auth');
    window.scrollTo({ top: 0 });
  }

  function handleAuthSuccess(signedInUser: PublicUser) {
    setUser(signedInUser);
    setWorkspaceView('dashboard');
    setRoute('workspace');
    window.scrollTo({ top: 0 });
  }

  function handleEnterApp(section: 'dashboard' | 'checker' = 'dashboard') {
    if (!user) {
      handleNavigateAuth('login');
      return;
    }
    setWorkspaceView(section);
    setRoute('workspace');
    window.scrollTo({ top: 0 });
  }

  async function handleLogout() {
    try {
      await api.logout();
    } finally {
      setUser(null);
      setHistory([]);
      setActiveRecord(null);
      setCheckerText('');
      setAnalyzeError(null);
      setRoute('landing');
      window.scrollTo({ top: 0 });
    }
  }

  function handleAccountDeleted() {
    setUser(null);
    setHistory([]);
    setActiveRecord(null);
    setCheckerText('');
    setAnalyzeError(null);
    setRoute('landing');
    window.scrollTo({ top: 0 });
  }

  async function handleAnalyze(
    text: string,
    mode: CorrectionMode,
    tone: WritingTone
  ) {
    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const res = await api.analyze({ text, mode, tone });
      setActiveRecord(res.record);
      setHistory((prev) => [res.record, ...prev]);
      setWorkspaceView('results');
      window.scrollTo({ top: 0 });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUser(null);
        setAuthMode('login');
        setRoute('auth');
        return;
      }
      setAnalyzeError(
        err instanceof Error
          ? err.message
          : 'Unable to analyze your text right now. Please try again.'
      );
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleDeleteRecord(id: string) {
    await api.deleteCorrection(id);
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (activeRecord?.id === id) {
      setActiveRecord(null);
    }
  }

  async function handleClearAllHistory() {
    await api.clearCorrections();
    setHistory([]);
    setActiveRecord(null);
  }

  function handleOpenChecker(prefill?: string, tone?: WritingTone) {
    if (typeof prefill === 'string') setCheckerText(prefill);
    if (tone) setCheckerTone(tone);
    setAnalyzeError(null);
    setWorkspaceView('checker');
    window.scrollTo({ top: 0 });
  }

  function handleViewRecord(record: CorrectionRecord) {
    setActiveRecord(record);
    setWorkspaceView('results');
    window.scrollTo({ top: 0 });
  }

  if (bootstrapping) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FBFF]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#475D78]">
          <Loader2 className="h-4 w-4 animate-spin text-[#1D63DC]" />
          <span>Loading workspace...</span>
        </div>
      </div>
    );
  }

  if (route === 'auth') {
    return (
      <AuthPage
        initialMode={authMode}
        onBackHome={() => {
          setRoute('landing');
          window.scrollTo({ top: 0 });
        }}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  if (route === 'workspace' && user) {
    return (
      <AppShell
        user={user}
        activeView={workspaceView}
        onNavigate={(view) => {
          setAnalyzeError(null);
          if (view === 'results' && !activeRecord) {
            setWorkspaceView('history');
            return;
          }
          setWorkspaceView(view);
          window.scrollTo({ top: 0 });
        }}
        onLogout={handleLogout}
        onGoHome={() => {
          setRoute('landing');
          window.scrollTo({ top: 0 });
        }}
      >
        {workspaceView === 'dashboard' && (
          <DashboardPage
            user={user}
            history={history}
            loadingHistory={loadingHistory}
            onAnalyze={handleAnalyze}
            analyzing={analyzing}
            analyzeError={analyzeError}
            onOpenChecker={handleOpenChecker}
            onViewRecord={handleViewRecord}
            onOpenHistory={() => setWorkspaceView('history')}
            onOpenProfile={() => setWorkspaceView('profile')}
          />
        )}

        {workspaceView === 'checker' && (
          <CheckerPage
            initialText={checkerText}
            initialTone={checkerTone}
            analyzing={analyzing}
            analyzeError={analyzeError}
            onAnalyze={handleAnalyze}
            onClearError={() => setAnalyzeError(null)}
          />
        )}

        {workspaceView === 'results' && activeRecord && (
          <ResultsPage
            record={activeRecord}
            onTryAgain={(text, tone) => handleOpenChecker(text, tone)}
            onBackToHistory={() => setWorkspaceView('history')}
          />
        )}

        {workspaceView === 'history' && (
          <HistoryPage
            records={history}
            loading={loadingHistory}
            onViewRecord={handleViewRecord}
            onDeleteRecord={handleDeleteRecord}
            onClearAll={handleClearAllHistory}
            onOpenChecker={() => handleOpenChecker()}
          />
        )}

        {workspaceView === 'profile' && (
          <ProfilePage
            user={user}
            totalCorrections={history.length}
            onUserUpdated={(updated) => setUser(updated)}
            onLogout={handleLogout}
            onAccountDeleted={handleAccountDeleted}
          />
        )}
      </AppShell>
    );
  }

  return (
    <LandingPage
      isAuthenticated={Boolean(user)}
      onNavigateAuth={handleNavigateAuth}
      onEnterApp={handleEnterApp}
    />
  );
}
