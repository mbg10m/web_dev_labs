import { useEffect, useMemo, useState } from 'react';
import { Chess, type Color } from 'chess.js';
import {
  Check,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  FlipVertical2,
  Lightbulb,
  Save,
} from 'lucide-react';
import { SAMPLE_PGNS } from '../data/samplePgns';
import { evaluatePositionCp, formatEval, getTopMoves, type MoveHint } from '../engine/bot';
import type { GameResult } from '../types/chess';
import { getGameStatus } from '../utils/chessUtils';
import { ChessBoard } from './ChessBoard';
import { MoveList } from './MoveList';
import { SaveGameModal } from './SaveGameModal';

interface TimelineNode {
  fen: string;
  san: string | null;
  lastMove: { from: string; to: string } | null;
}

export interface AnalysisLoadPayload {
  id: number;
  title: string;
  pgn: string;
  whitePlayer: string;
  blackPlayer: string;
  result: string;
}

interface AnalysisViewProps {
  loadedGame: AnalysisLoadPayload | null;
  onGameSaved: () => void;
  onRequireAuth: () => void;
}

function buildTimelineFromPgn(pgnText: string): {
  nodes: TimelineNode[];
  headers: Record<string, string>;
  normalizedPgn: string;
} {
  const parsed = new Chess();
  parsed.loadPgn(pgnText);
  const headers = parsed.getHeaders();
  const verboseMoves = parsed.history({ verbose: true });

  const replay = new Chess();
  const nodes: TimelineNode[] = [
    {
      fen: replay.fen(),
      san: null,
      lastMove: null,
    },
  ];

  for (const move of verboseMoves) {
    replay.move(move);
    nodes.push({
      fen: replay.fen(),
      san: move.san,
      lastMove: { from: move.from, to: move.to },
    });
  }

  return {
    nodes,
    headers,
    normalizedPgn: parsed.pgn() || pgnText.trim(),
  };
}

export function AnalysisView({
  loadedGame,
  onGameSaved,
  onRequireAuth,
}: AnalysisViewProps) {
  const initialSample = SAMPLE_PGNS[0];
  const initialTimeline = useMemo(() => buildTimelineFromPgn(initialSample.pgn), [initialSample.pgn]);

  const [pgnInput, setPgnInput] = useState(initialSample.pgn);
  const [activePgn, setActivePgn] = useState(initialTimeline.normalizedPgn);
  const [nodes, setNodes] = useState<TimelineNode[]>(initialTimeline.nodes);
  const [ply, setPly] = useState<number>(initialTimeline.nodes.length - 1);
  const [orientation, setOrientation] = useState<Color>('w');
  const [meta, setMeta] = useState({
    title: initialSample.title,
    white: initialSample.white,
    black: initialSample.black,
    result: initialSample.result as GameResult,
  });
  const [parseError, setParseError] = useState<string | null>(null);
  const [hints, setHints] = useState<MoveHint[] | null>(null);
  const [copiedFen, setCopiedFen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  function loadPgnIntoAnalysis(
    pgnText: string,
    overrideMeta?: { title?: string; white?: string; black?: string; result?: string },
  ) {
    setParseError(null);
    setHints(null);
    setSaveSuccess(false);
    try {
      const built = buildTimelineFromPgn(pgnText);
      const validResults = new Set(['*', '1-0', '0-1', '1/2-1/2']);
      const headerResult = overrideMeta?.result ?? built.headers.Result ?? '*';
      const resolvedResult: GameResult = validResults.has(headerResult)
        ? (headerResult as GameResult)
        : '*';

      setNodes(built.nodes);
      setActivePgn(built.normalizedPgn);
      setPgnInput(pgnText);
      setPly(built.nodes.length > 1 ? 0 : 0);
      setMeta({
        title: overrideMeta?.title || built.headers.Event || 'Analyzed Game',
        white: overrideMeta?.white || built.headers.White || 'White',
        black: overrideMeta?.black || built.headers.Black || 'Black',
        result: resolvedResult,
      });
    } catch {
      setParseError('Could not parse PGN. Please verify move notation and headers.');
    }
  }

  useEffect(() => {
    if (!loadedGame) return;
    loadPgnIntoAnalysis(loadedGame.pgn, {
      title: loadedGame.title,
      white: loadedGame.whitePlayer,
      black: loadedGame.blackPlayer,
      result: loadedGame.result,
    });
  }, [loadedGame]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setHints(null);
        setPly((p) => Math.max(0, p - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setHints(null);
        setPly((p) => Math.min(nodes.length - 1, p + 1));
      } else if (e.key === 'Home') {
        e.preventDefault();
        setHints(null);
        setPly(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setHints(null);
        setPly(nodes.length - 1);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nodes.length]);

  const currentNode = nodes[ply] ?? nodes[0];
  const currentChess = useMemo(() => new Chess(currentNode.fen), [currentNode.fen]);
  const status = getGameStatus(currentChess);
  const evalCp = useMemo(() => evaluatePositionCp(currentChess), [currentChess]);
  const evalFormatted = formatEval(evalCp);
  const whiteBarPercent = Math.max(5, Math.min(95, 50 + evalCp / 25));

  const sanMoves = useMemo(
    () => nodes.slice(1).map((n) => n.san ?? ''),
    [nodes],
  );

  function goToPly(nextPly: number) {
    const clamped = Math.max(0, Math.min(nodes.length - 1, nextPly));
    setPly(clamped);
    setHints(null);
  }

  function handleComputeHints() {
    if (currentChess.isGameOver()) {
      setHints([]);
      return;
    }
    setHints(getTopMoves(currentNode.fen, 2, 2));
  }

  async function handleCopyFen() {
    await navigator.clipboard.writeText(currentNode.fen);
    setCopiedFen(true);
    setTimeout(() => setCopiedFen(false), 1800);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,540px)_1fr]">
      <div className="space-y-3">
        <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs">
          <div className="truncate font-medium text-slate-200">
            {meta.white} vs {meta.black}
          </div>
          <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-slate-300">
            {meta.result}
          </span>
        </div>

        <ChessBoard
          fen={currentNode.fen}
          orientation={orientation}
          interactive={false}
          lastMove={currentNode.lastMove}
          highlightHint={hints && hints[0] ? { from: hints[0].from, to: hints[0].to } : null}
        />

        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-slate-400">Static Evaluation</span>
            <span className="font-mono font-semibold text-slate-100">{evalFormatted}</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-slate-100 transition-all duration-150"
              style={{ width: `${whiteBarPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">{meta.title}</h2>
            <p className="text-xs text-slate-400">
              Ply {ply} of {nodes.length - 1} · {status.label}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <FlipVertical2 className="h-3.5 w-3.5" />
            Flip
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => goToPly(0)}
            disabled={ply === 0}
            className="flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 py-2 text-slate-200 hover:bg-slate-700 disabled:opacity-40"
            title="Start (Home)"
          >
            <ChevronFirst className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => goToPly(ply - 1)}
            disabled={ply === 0}
            className="flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 py-2 text-slate-200 hover:bg-slate-700 disabled:opacity-40"
            title="Previous move (Left arrow)"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => goToPly(ply + 1)}
            disabled={ply >= nodes.length - 1}
            className="flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 py-2 text-slate-200 hover:bg-slate-700 disabled:opacity-40"
            title="Next move (Right arrow)"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => goToPly(nodes.length - 1)}
            disabled={ply >= nodes.length - 1}
            className="flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 py-2 text-slate-200 hover:bg-slate-700 disabled:opacity-40"
            title="End (End)"
          >
            <ChevronLast className="h-4 w-4" />
          </button>
        </div>

        <MoveList moves={sanMoves} activePly={ply} onSelectPly={goToPly} />

        <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-300">Position Inspector</span>
            <button
              type="button"
              onClick={handleComputeHints}
              disabled={currentChess.isGameOver()}
              className="flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-300 hover:bg-sky-500/20 disabled:opacity-40"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              Suggest Best Move
            </button>
          </div>

          {hints && hints.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {hints.map((hint, idx) => (
                <span
                  key={`${hint.from}-${hint.to}`}
                  className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 font-mono text-xs text-sky-200"
                >
                  #{idx + 1} {hint.san} ({formatEval(hint.evalCp)})
                </span>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              readOnly
              value={currentNode.fen}
              aria-label="Position FEN"
              className="w-full rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-[11px] text-slate-300 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopyFen}
              className="shrink-0 rounded border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
            >
              {copiedFen ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-300">Load PGN or Sample</span>
            <div className="flex flex-wrap gap-1">
              {SAMPLE_PGNS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() =>
                    loadPgnIntoAnalysis(sample.pgn, {
                      title: sample.title,
                      white: sample.white,
                      black: sample.black,
                      result: sample.result,
                    })
                  }
                  className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:border-emerald-500 hover:text-white"
                >
                  {sample.title.split('(')[0].trim()}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={4}
            value={pgnInput}
            onChange={(e) => setPgnInput(e.target.value)}
            placeholder="Paste PGN notation here..."
            className="w-full rounded-lg border border-slate-700 bg-slate-900 p-2.5 font-mono text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          />

          {parseError && (
            <p className="text-xs text-rose-400">{parseError}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => loadPgnIntoAnalysis(pgnInput)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
            >
              Load PGN
            </button>

            <div className="flex items-center gap-2">
              {saveSuccess && (
                <span className="text-xs text-emerald-400">Saved!</span>
              )}
              <button
                type="button"
                onClick={() => setSaveOpen(true)}
                disabled={sanMoves.length === 0}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
              >
                <Save className="h-3.5 w-3.5" />
                Save Analysis
              </button>
            </div>
          </div>
        </div>
      </div>

      <SaveGameModal
        isOpen={saveOpen}
        pgn={activePgn}
        defaultTitle={meta.title}
        defaultWhite={meta.white}
        defaultBlack={meta.black}
        defaultResult={meta.result}
        source="analysis"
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
