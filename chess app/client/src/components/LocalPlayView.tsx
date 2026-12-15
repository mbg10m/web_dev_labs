import { useEffect, useRef, useState } from 'react';
import { Chess, type Color } from 'chess.js';
import { Check, Copy, FlipVertical2, RotateCcw, Save, Undo2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { GameResult, GameSource } from '../types/chess';
import { getCapturedPieces, getGameStatus } from '../utils/chessUtils';
import { CapturedBar } from './CapturedBar';
import { ChessBoard } from './ChessBoard';
import { MoveList } from './MoveList';
import { SaveGameModal } from './SaveGameModal';

interface LoadedPgnRequest {
  id: number;
  title: string;
  pgn: string;
  whitePlayer: string;
  blackPlayer: string;
}

interface LocalPlayViewProps {
  loadedGame: LoadedPgnRequest | null;
  onGameSaved: () => void;
  onRequireAuth: () => void;
}

export function LocalPlayView({
  loadedGame,
  onGameSaved,
  onRequireAuth,
}: LocalPlayViewProps) {
  const { user } = useAuth();
  const chessRef = useRef(new Chess());
  const [, setTick] = useState(0);
  const [orientation, setOrientation] = useState<Color>('w');
  const [copiedPgn, setCopiedPgn] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [loadTitle, setLoadTitle] = useState<string | null>(null);
  const [players, setPlayers] = useState({ white: 'Player 1', black: 'Player 2' });

  useEffect(() => {
    if (!loadedGame) return;
    const next = new Chess();
    try {
      next.loadPgn(loadedGame.pgn);
      chessRef.current = next;
      setLoadTitle(loadedGame.title);
      setPlayers({
        white: loadedGame.whitePlayer || 'Player 1',
        black: loadedGame.blackPlayer || 'Player 2',
      });
      setTick((t) => t + 1);
    } catch {
      // Ignore invalid PGN payloads
    }
  }, [loadedGame]);

  const chess = chessRef.current;
  const fen = chess.fen();
  const historyVerbose = chess.history({ verbose: true });
  const sanMoves = historyVerbose.map((m) => m.san);
  const lastMove =
    historyVerbose.length > 0
      ? {
          from: historyVerbose[historyVerbose.length - 1].from,
          to: historyVerbose[historyVerbose.length - 1].to,
        }
      : null;

  const status = getGameStatus(chess);
  const captured = getCapturedPieces(chess);

  function handleMove(from: string, to: string, promotion?: string): boolean {
    try {
      const move = chess.move({
        from,
        to,
        promotion: promotion ?? 'q',
      });
      if (!move) return false;
      setSaveSuccess(false);
      setTick((t) => t + 1);
      return true;
    } catch {
      return false;
    }
  }

  function handleUndo() {
    const undone = chess.undo();
    if (undone) {
      setTick((t) => t + 1);
    }
  }

  function handleNewGame() {
    chessRef.current = new Chess();
    setLoadTitle(null);
    setSaveSuccess(false);
    setPlayers({
      white: user?.username ?? 'Player 1',
      black: 'Player 2',
    });
    setTick((t) => t + 1);
  }

  async function handleCopyPgn() {
    const pgnText = chess.pgn() || '*';
    await navigator.clipboard.writeText(pgnText);
    setCopiedPgn(true);
    setTimeout(() => setCopiedPgn(false), 1800);
  }

  const pgnForSave = chess.pgn() || `[Result "${status.result}"]\n\n*`;
  const topSide: Color = orientation === 'w' ? 'b' : 'w';
  const bottomSide: Color = orientation;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,540px)_1fr]">
      <div className="space-y-2.5">
        <CapturedBar
          captured={captured}
          side={topSide}
          label={topSide === 'w' ? `White (${players.white})` : `Black (${players.black})`}
        />
        <ChessBoard
          fen={fen}
          orientation={orientation}
          lastMove={lastMove}
          onMove={handleMove}
        />
        <CapturedBar
          captured={captured}
          side={bottomSide}
          label={bottomSide === 'w' ? `White (${players.white})` : `Black (${players.black})`}
        />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              {loadTitle ?? 'Local Play (Pass & Play)'}
            </h2>
            <p className="text-xs text-slate-400">Two players on the same board</p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              status.isOver
                ? 'bg-amber-500/20 text-amber-300'
                : status.inCheck
                  ? 'bg-rose-500/20 text-rose-300'
                  : 'bg-emerald-500/15 text-emerald-300'
            }`}
          >
            {status.label}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <button
            type="button"
            onClick={handleNewGame}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Game
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={sanMoves.length === 0}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </button>
          <button
            type="button"
            onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <FlipVertical2 className="h-3.5 w-3.5" />
            Flip Board
          </button>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Move List ({sanMoves.length} {sanMoves.length === 1 ? 'ply' : 'plies'})
            </h3>
            <button
              type="button"
              onClick={handleCopyPgn}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200"
            >
              {copiedPgn ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedPgn ? 'Copied PGN' : 'Copy PGN'}
            </button>
          </div>
          <MoveList moves={sanMoves} activePly={sanMoves.length} />
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
          {saveSuccess ? (
            <span className="text-xs font-medium text-emerald-400">
              Game saved to your Match History.
            </span>
          ) : (
            <span className="text-xs text-slate-400">
              Save completed or in-progress games to your account.
            </span>
          )}
          <button
            type="button"
            onClick={() => setSaveOpen(true)}
            disabled={sanMoves.length === 0}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
          >
            <Save className="h-3.5 w-3.5" />
            Save Game
          </button>
        </div>
      </div>

      <SaveGameModal
        isOpen={saveOpen}
        pgn={pgnForSave}
        defaultTitle={loadTitle ?? `Local Match (${new Date().toLocaleDateString()})`}
        defaultWhite={players.white}
        defaultBlack={players.black}
        defaultResult={status.result as GameResult}
        source={'local' as GameSource}
        onClose={() => setSaveOpen(false)}
        onSaved={() => {
          setSaveSuccess(true);
          onGameSaved();
        }}
        onRequireAuth={onRequireAuth}
      />
    </div>
  );
}
