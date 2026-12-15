import { useCallback, useEffect, useState } from 'react';
import { BookOpen, History, Play, RefreshCw, Trash2 } from 'lucide-react';
import { ApiError, gamesApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { GameRecord } from '../types/chess';

interface MatchHistoryViewProps {
  refreshTrigger: number;
  onOpenAuth: (tab: 'login' | 'register') => void;
  onLoadInAnalysis: (game: GameRecord) => void;
  onLoadInLocal: (game: GameRecord) => void;
}

export function MatchHistoryView({
  refreshTrigger,
  onOpenAuth,
  onLoadInAnalysis,
  onLoadInLocal,
}: MatchHistoryViewProps) {
  const { isAuthenticated, token, logout } = useAuth();
  const [games, setGames] = useState<GameRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchGames = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const response = await gamesApi.list(token);
      setGames(response.games);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        onOpenAuth('login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load match history.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, onOpenAuth]);

  useEffect(() => {
    if (isAuthenticated) {
      void fetchGames();
    } else {
      setGames([]);
    }
  }, [isAuthenticated, refreshTrigger, fetchGames]);

  async function handleDelete(id: number) {
    if (!token) return;
    setDeletingId(id);
    try {
      await gamesApi.remove(token, id);
      setGames((prev) => prev.filter((g) => g.id !== id));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        onOpenAuth('login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to delete game.');
    } finally {
      setDeletingId(null);
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-slate-800 bg-slate-900/70 p-8 text-center">
        <History className="mx-auto mb-3 h-10 w-10 text-emerald-400" />
        <h2 className="text-xl font-semibold text-slate-100">Your Personal Match History</h2>
        <p className="mt-2 text-sm text-slate-400">
          Log in or create an account to save games from Local Play, Bot Matches, and PGN Analysis
          and revisit them anytime.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-500"
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="rounded-lg border border-slate-700 bg-slate-800 px-5 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
          >
            Register
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-100">Saved Match History</h2>
          <p className="text-xs text-slate-400">
            {games.length} {games.length === 1 ? 'game' : 'games'} stored in your account
          </p>
        </div>
        <button
          type="button"
          onClick={() => void fetchGames()}
          disabled={loading}
          className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading && games.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
          Loading saved matches...
        </div>
      ) : games.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
          No saved games yet. Play a local match, challenge the bot, or analyze a PGN and save it!
        </div>
      ) : (
        <div className="grid gap-3">
          {games.map((game) => (
            <div
              key={game.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-base font-semibold text-slate-100">{game.title}</h3>
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs text-emerald-300">
                    {game.result}
                  </span>
                  <span className="rounded border border-slate-700 px-2 py-0.5 text-[11px] capitalize text-slate-300">
                    {game.source}
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  White: <span className="font-medium text-slate-100">{game.whitePlayer}</span> ·
                  Black: <span className="font-medium text-slate-100">{game.blackPlayer}</span>
                </p>
                <p className="text-[11px] text-slate-500">
                  Saved {new Date(game.createdAt).toLocaleString()}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onLoadInAnalysis(game)}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Analyze
                </button>
                <button
                  type="button"
                  onClick={() => onLoadInLocal(game)}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                >
                  <Play className="h-3.5 w-3.5" />
                  Board
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(game.id)}
                  disabled={deletingId === game.id}
                  className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {deletingId === game.id ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
