import { useEffect, useRef, useState } from 'react';
import { Chess, type Color } from 'chess.js';
import { Check, Copy, Cpu, Flag, FlipVertical2, RotateCcw, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { chooseBotMove } from '../engine/bot';
import type { BotDifficulty, GameResult } from '../types/chess';
import { getCapturedPieces, getGameStatus } from '../utils/chessUtils';
import { CapturedBar } from './CapturedBar';
import { ChessBoard } from './ChessBoard';
import { MoveList } from './MoveList';
import { SaveGameModal } from './SaveGameModal';

interface BotMatchViewProps {
  onGameSaved: () => void;
  onRequireAuth: () => void;
}

const DIFFICULTY_LABELS: Record<BotDifficulty, string> = {
  casual: 'Casual (Depth 1)',
  club: 'Club (Depth 2)',
  master: 'Master (Depth 3)',
};

export function BotMatchView({ onGameSaved, onRequireAuth }: BotMatchViewProps) {
  const { user } = useAuth();
  const chessRef = useRef(new Chess());
  const [tick, setTick] = useState(0);
  const [playerColor, setPlayerColor] = useState<Color>('w');
  const [orientation, setOrientation] = useState<Color>('w');
  const [difficulty, setDifficulty] = useState<BotDifficulty>('club');
  const [botThinking, setBotThinking] = useState(false);
  const [resignedBy, setResignedBy] = useState<Color | null>(null);
  const [copiedPgn, setCopiedPgn] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const chess = chessRef.current;
  const fen = chess.fen();
  const botColor: Color = playerColor === 'w' ? 'b' : 'w';
  const boardStatus = getGameStatus(chess);
  const isMatchOver = boardStatus.isOver || resignedBy !== null;

  useEffect(() => {
    if (isMatchOver) {
      setBotThinking(false);
      return;
    }
    if (chess.turn() !== botColor) {
      return;
    }

    setBotThinking(true);
    const timer = window.setTimeout(() => {
      const move = chooseBotMove(chess.fen(), difficulty);
      if (move) {
        chess.move(move);
        setTick((t) => t + 1);
      }
      setBotThinking(false);
    }, 180);

    return () => {
      window.clearTimeout(timer);
    };
  }, [tick, botColor, difficulty, isMatchOver, chess]);

  const historyVerbose = chess.history({ verbose: true });
  const sanMoves = historyVerbose.map((m) => m.san);
  const lastMove =
    historyVerbose.length > 0
      ? {
          from: historyVerbose[historyVerbose.length - 1].from,
          to: historyVerbose[historyVerbose.length - 1].to,
        }
      : null;

  const captured = getCapturedPieces(chess);

  function startNewMatch(nextSide: 'w' | 'b' | 'random', nextDifficulty: BotDifficulty = difficulty) {
    const resolvedSide: Color =
      nextSide === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : nextSide;
    chessRef.current = new Chess();
    setPlayerColor(resolvedSide);
    setOrientation(resolvedSide);
    setDifficulty(nextDifficulty);
    setResignedBy(null);
    setSaveSuccess(false);
    setBotThinking(false);
    setTick((t) => t + 1);
  }

  function handlePlayerMove(from: string, to: string, promotion?: string): boolean {
    if (isMatchOver || chess.turn() !== playerColor || botThinking) return false;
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

  async function handleCopyPgn() {
    await navigator.clipboard.writeText(chess.pgn() || '*');
    setCopiedPgn(true);
    setTimeout(() => setCopiedPgn(false), 1800);
  }

  const effectiveResult: GameResult =
    resignedBy !== null ? (resignedBy === 'w' ? '0-1' : '1-0') : boardStatus.result;

  const statusLabel =
    resignedBy !== null
      ? `You resigned — ${resignedBy === 'w' ? 'Black' : 'White'} wins`
      : botThinking
        ? 'Bot is thinking...'
        : boardStatus.label;

  const playerName = user?.username ?? 'You';
  const botName = `Chess Hub Bot (${difficulty})`;
  const whiteName = playerColor === 'w' ? playerName : botName;
  const blackName = playerColor === 'b' ? playerName : botName;

  const topSide: Color = orientation === 'w' ? 'b' : 'w';
  const bottomSide: Color = orientation;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,540px)_1fr]">
      <div className="space-y-2.5">
        <CapturedBar
          captured={captured}
          side={topSide}
          label={topSide === 'w' ? `White: ${whiteName}` : `Black: ${blackName}`}
        />
        <ChessBoard
          fen={fen}
          orientation={orientation}
          interactive={!isMatchOver && !botThinking}
          allowedColor={playerColor}
          lastMove={lastMove}
          onMove={handlePlayerMove}
        />
        <CapturedBar
          captured={captured}
          side={bottomSide}
          label={bottomSide === 'w' ? `White: ${whiteName}` : `Black: ${blackName}`}
        />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="text-lg font-semibold text-slate-100">Bot Match</h2>
              <p className="text-xs text-slate-400">
                Playing as {playerColor === 'w' ? 'White' : 'Black'} vs {DIFFICULTY_LABELS[difficulty]}
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              isMatchOver
                ? 'bg-amber-500/20 text-amber-300'
                : botThinking
                  ? 'bg-sky-500/20 text-sky-300'
                  : boardStatus.inCheck
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'bg-emerald-500/15 text-emerald-300'
            }`}
          >
            {statusLabel}
          </span>
        </div>

        <div className="grid gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => startNewMatch(playerColor, e.target.value as BotDifficulty)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
            >
              <option value="casual">Casual (Depth 1)</option>
              <option value="club">Club (Depth 2)</option>
              <option value="master">Master (Depth 3)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">Play As</label>
            <div className="grid grid-cols-3 gap-1">
              {(['w', 'b', 'random'] as const).map((sideOption) => (
                <button
                  key={sideOption}
                  type="button"
                  onClick={() => startNewMatch(sideOption)}
                  className={`rounded-md border px-2 py-1.5 text-xs font-medium transition-colors ${
                    sideOption === playerColor
                      ? 'border-emerald-500 bg-emerald-600/20 text-emerald-300'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {sideOption === 'w' ? 'White' : sideOption === 'b' ? 'Black' : 'Random'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => startNewMatch(playerColor)}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Match
          </button>
          <button
            type="button"
            onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <FlipVertical2 className="h-3.5 w-3.5" />
            Flip
          </button>
          <button
            type="button"
            onClick={() => setResignedBy(playerColor)}
            disabled={isMatchOver || sanMoves.length === 0}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-40"
          >
            <Flag className="h-3.5 w-3.5" />
            Resign
          </button>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Move List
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
              Bot match saved to Match History.
            </span>
          ) : (
            <span className="text-xs text-slate-400">
              Save this bot match to revisit in Analysis later.
            </span>
          )}
          <button
            type="button"
            onClick={() => setSaveOpen(true)}
            disabled={sanMoves.length === 0}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
          >
            <Save className="h-3.5 w-3.5" />
            Save Match
          </button>
        </div>
      </div>

      <SaveGameModal
        isOpen={saveOpen}
        pgn={chess.pgn() || `[Result "${effectiveResult}"]\n\n*`}
        defaultTitle={`vs Bot (${difficulty})`}
        defaultWhite={whiteName}
        defaultBlack={blackName}
        defaultResult={effectiveResult}
        source="bot"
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
