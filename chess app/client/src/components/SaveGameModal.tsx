import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { ApiError, gamesApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { GameResult, GameSource } from '../types/chess';

interface SaveGameModalProps {
  isOpen: boolean;
  pgn: string;
  defaultTitle: string;
  defaultWhite: string;
  defaultBlack: string;
  defaultResult: GameResult;
  source: GameSource;
  onClose: () => void;
  onSaved: () => void;
  onRequireAuth: () => void;
}

export function SaveGameModal({
  isOpen,
  pgn,
  defaultTitle,
  defaultWhite,
  defaultBlack,
  defaultResult,
  source,
  onClose,
  onSaved,
  onRequireAuth,
}: SaveGameModalProps) {
  const { token, isAuthenticated, logout } = useAuth();
  const [title, setTitle] = useState(defaultTitle);
  const [whitePlayer, setWhitePlayer] = useState(defaultWhite);
  const [blackPlayer, setBlackPlayer] = useState(defaultBlack);
  const [result, setResult] = useState<GameResult>(defaultResult);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTitle(defaultTitle);
      setWhitePlayer(defaultWhite);
      setBlackPlayer(defaultBlack);
      setResult(defaultResult);
      setError(null);
    }
  }, [isOpen, defaultTitle, defaultWhite, defaultBlack, defaultResult]);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) {
      onRequireAuth();
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await gamesApi.create(token, {
        title,
        pgn,
        whitePlayer,
        blackPlayer,
        result,
        source,
      });
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        onRequireAuth();
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to save game.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-100">Save Game</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isAuthenticated ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-300">
              Sign in or create an account to save matches to your personal Chess Hub history.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequireAuth();
                }}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500"
              >
                Log In / Register
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Title</label>
              <input
                type="text"
                required
                maxLength={150}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                placeholder="e.g. Evening Match"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">White</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={whitePlayer}
                  onChange={(e) => setWhitePlayer(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Black</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={blackPlayer}
                  onChange={(e) => setBlackPlayer(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Result</label>
                <select
                  value={result}
                  onChange={(e) => setResult(e.target.value as GameResult)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="*">* (In Progress)</option>
                  <option value="1-0">1-0 (White Wins)</option>
                  <option value="0-1">0-1 (Black Wins)</option>
                  <option value="1/2-1/2">1/2-1/2 (Draw)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Source</label>
                <input
                  type="text"
                  disabled
                  value={source}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm capitalize text-slate-400"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
              >
                {submitting ? 'Saving...' : 'Save Match'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
