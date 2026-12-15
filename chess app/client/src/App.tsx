import { useCallback, useState } from 'react';
import { BookOpen, Cpu, History, LogIn, LogOut, Swords, UserPlus } from 'lucide-react';
import { AnalysisView, type AnalysisLoadPayload } from './components/AnalysisView';
import { AuthModal } from './components/AuthModal';
import { BotMatchView } from './components/BotMatchView';
import { LocalPlayView } from './components/LocalPlayView';
import { MatchHistoryView } from './components/MatchHistoryView';
import { useAuth } from './context/AuthContext';
import type { AppMode, GameRecord } from './types/chess';

const NAV_ITEMS: { id: AppMode; label: string; icon: typeof Swords }[] = [
  { id: 'local', label: 'Local Play', icon: Swords },
  { id: 'bot', label: 'Bot Match', icon: Cpu },
  { id: 'analysis', label: 'Chess Analysis', icon: BookOpen },
  { id: 'history', label: 'Match History', icon: History },
];

export function App() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mode, setMode] = useState<AppMode>('local');
  const [authModal, setAuthModal] = useState<{ open: boolean; tab: 'login' | 'register' }>({
    open: false,
    tab: 'login',
  });
  const [historyRefresh, setHistoryRefresh] = useState(0);
  const [analysisPayload, setAnalysisPayload] = useState<AnalysisLoadPayload | null>(null);
  const [localPayload, setLocalPayload] = useState<{
    id: number;
    title: string;
    pgn: string;
    whitePlayer: string;
    blackPlayer: string;
  } | null>(null);

  const openAuth = useCallback((tab: 'login' | 'register' = 'login') => {
    setAuthModal({ open: true, tab });
  }, []);

  function handleGameSaved() {
    setHistoryRefresh((n) => n + 1);
  }

  function handleLoadInAnalysis(game: GameRecord) {
    setAnalysisPayload({
      id: game.id,
      title: game.title,
      pgn: game.pgn,
      whitePlayer: game.whitePlayer,
      blackPlayer: game.blackPlayer,
      result: game.result,
    });
    setMode('analysis');
  }

  function handleLoadInLocal(game: GameRecord) {
    setLocalPayload({
      id: game.id,
      title: game.title,
      pgn: game.pgn,
      whitePlayer: game.whitePlayer,
      blackPlayer: game.blackPlayer,
    });
    setMode('local');
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/90">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-600/20 text-lg font-bold text-emerald-300">
              ♔
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-100">Chess Hub</h1>
              <p className="text-[11px] text-slate-400">Play, challenge bots, and analyze PGNs</p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-1" aria-label="Primary modes">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {isAuthenticated && user ? (
              <>
                <span className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200">
                  {user.username}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Log Out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuth('login')}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => openAuth('register')}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Register
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {!isAuthenticated && mode !== 'history' && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-4 py-2.5 text-xs text-slate-300">
            <span>
              Playing as guest — you can play locally, challenge the bot, and analyze PGNs. Log in to
              save games and access Match History.
            </span>
            <button
              type="button"
              onClick={() => openAuth('login')}
              className="font-medium text-emerald-400 hover:text-emerald-300"
            >
              Sign in to save →
            </button>
          </div>
        )}

        <div className={mode === 'local' ? 'block' : 'hidden'}>
          <LocalPlayView
            loadedGame={localPayload}
            onGameSaved={handleGameSaved}
            onRequireAuth={() => openAuth('login')}
          />
        </div>

        <div className={mode === 'bot' ? 'block' : 'hidden'}>
          <BotMatchView
            onGameSaved={handleGameSaved}
            onRequireAuth={() => openAuth('login')}
          />
        </div>

        <div className={mode === 'analysis' ? 'block' : 'hidden'}>
          <AnalysisView
            loadedGame={analysisPayload}
            onGameSaved={handleGameSaved}
            onRequireAuth={() => openAuth('login')}
          />
        </div>

        {mode === 'history' && (
          <MatchHistoryView
            refreshTrigger={historyRefresh}
            onOpenAuth={openAuth}
            onLoadInAnalysis={handleLoadInAnalysis}
            onLoadInLocal={handleLoadInLocal}
          />
        )}
      </main>

      <AuthModal
        isOpen={authModal.open}
        initialTab={authModal.tab}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}

export default App;
