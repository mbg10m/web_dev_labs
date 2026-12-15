import { useMemo, useState } from 'react';
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import { ChessPiece } from './ChessPiece';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;
const PROMOTION_PIECES: { type: Exclude<PieceSymbol, 'p' | 'k'>; label: string }[] = [
  { type: 'q', label: 'Queen' },
  { type: 'r', label: 'Rook' },
  { type: 'b', label: 'Bishop' },
  { type: 'n', label: 'Knight' },
];

interface ChessBoardProps {
  fen: string;
  orientation?: Color;
  interactive?: boolean;
  allowedColor?: Color | 'both';
  lastMove?: { from: string; to: string } | null;
  highlightHint?: { from: string; to: string } | null;
  onMove?: (from: string, to: string, promotion?: string) => boolean;
}

export function ChessBoard({
  fen,
  orientation = 'w',
  interactive = true,
  allowedColor = 'both',
  lastMove = null,
  highlightHint = null,
  onMove,
}: ChessBoardProps) {
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [dragOrigin, setDragOrigin] = useState<Square | null>(null);

  const chess = useMemo(() => new Chess(fen), [fen]);
  const board = chess.board();
  const turn = chess.turn();
  const inCheck = chess.inCheck();

  const canMoveSide =
    interactive &&
    !chess.isGameOver() &&
    (allowedColor === 'both' || allowedColor === turn);

  const legalTargets = useMemo(() => {
    if (!selectedSquare || !canMoveSide) return new Map<string, Move[]>();
    const moves = chess.moves({ square: selectedSquare, verbose: true });
    const map = new Map<string, Move[]>();
    for (const move of moves) {
      const existing = map.get(move.to) ?? [];
      existing.push(move);
      map.set(move.to, existing);
    }
    return map;
  }, [chess, selectedSquare, canMoveSide]);

  const displayRanks = orientation === 'w' ? RANKS : [...RANKS].reverse();
  const displayFiles = orientation === 'w' ? FILES : [...FILES].reverse();

  function attemptMove(from: Square, to: Square): boolean {
    if (!onMove) return false;
    const movesFromOrigin = chess.moves({ square: from, verbose: true });
    const matching = movesFromOrigin.filter((m) => m.to === to);
    if (matching.length === 0) return false;

    const isPromotion = matching.some((m) => Boolean(m.promotion));
    if (isPromotion) {
      setPendingPromotion({ from, to });
      return true;
    }

    const moved = onMove(from, to);
    setSelectedSquare(null);
    return moved;
  }

  function handleSquareClick(square: Square) {
    if (!canMoveSide) return;

    if (selectedSquare === square) {
      setSelectedSquare(null);
      return;
    }

    if (selectedSquare && legalTargets.has(square)) {
      attemptMove(selectedSquare, square);
      return;
    }

    const piece = chess.get(square);
    if (piece && piece.color === turn) {
      setSelectedSquare(square);
    } else {
      setSelectedSquare(null);
    }
  }

  function handlePromotionSelect(piece: Exclude<PieceSymbol, 'p' | 'k'>) {
    if (!pendingPromotion || !onMove) return;
    onMove(pendingPromotion.from, pendingPromotion.to, piece);
    setPendingPromotion(null);
    setSelectedSquare(null);
  }

  return (
    <div className="relative w-full max-w-[540px] select-none">
      <div className="grid grid-cols-8 overflow-hidden rounded-lg border border-slate-700 shadow-lg">
        {displayRanks.map((rank, rowVisualIdx) =>
          displayFiles.map((file, colVisualIdx) => {
            const square = `${file}${rank}` as Square;
            const boardRow = 8 - Number(rank);
            const boardCol = FILES.indexOf(file);
            const piece = board[boardRow][boardCol];
            const isLight = (boardRow + boardCol) % 2 === 0;

            const isSelected = selectedSquare === square;
            const isLastMove = lastMove?.from === square || lastMove?.to === square;
            const isHintSquare = highlightHint?.from === square || highlightHint?.to === square;
            const isLegalTarget = legalTargets.has(square);
            const isCheckedKing = inCheck && piece?.type === 'k' && piece.color === turn;

            let bgClass = isLight ? 'bg-[#ecd9b9]' : 'bg-[#ae845b]';
            if (isLastMove) {
              bgClass = isLight ? 'bg-[#f3e49c]' : 'bg-[#c5a74e]';
            }
            if (isHintSquare) {
              bgClass = isLight ? 'bg-sky-200' : 'bg-sky-600';
            }
            if (isSelected) {
              bgClass = 'bg-emerald-400/80';
            }
            if (isCheckedKing) {
              bgClass = 'bg-rose-500/85';
            }

            const coordTextClass = isLight ? 'text-[#8c643c]' : 'text-[#ecd9b9]';
            const showRankLabel = colVisualIdx === 0;
            const showFileLabel = rowVisualIdx === 7;
            const isDraggable = Boolean(canMoveSide && piece && piece.color === turn);

            return (
              <div
                key={square}
                role="button"
                tabIndex={canMoveSide ? 0 : -1}
                aria-label={`Square ${square}${piece ? ` ${piece.color === 'w' ? 'White' : 'Black'} ${piece.type}` : ''}`}
                onClick={() => handleSquareClick(square)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSquareClick(square);
                  }
                }}
                draggable={isDraggable}
                onDragStart={() => {
                  if (!isDraggable) return;
                  setDragOrigin(square);
                  setSelectedSquare(square);
                }}
                onDragOver={(e) => {
                  if (dragOrigin) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragOrigin && dragOrigin !== square && canMoveSide) {
                    attemptMove(dragOrigin, square);
                  }
                  setDragOrigin(null);
                }}
                onDragEnd={() => setDragOrigin(null)}
                className={`relative aspect-square flex items-center justify-center transition-colors duration-100 ${bgClass} ${
                  canMoveSide ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                {showRankLabel && (
                  <span
                    className={`pointer-events-none absolute top-0.5 left-1 text-[10px] font-semibold leading-none ${coordTextClass}`}
                  >
                    {rank}
                  </span>
                )}
                {showFileLabel && (
                  <span
                    className={`pointer-events-none absolute bottom-0.5 right-1 text-[10px] font-semibold leading-none ${coordTextClass}`}
                  >
                    {file}
                  </span>
                )}

                {piece && <ChessPiece type={piece.type} color={piece.color} />}

                {isLegalTarget && !piece && (
                  <span className="pointer-events-none h-3 w-3 rounded-full bg-slate-900/30" />
                )}
                {isLegalTarget && piece && (
                  <span className="pointer-events-none absolute inset-1 rounded-full border-[3px] border-slate-900/35" />
                )}
              </div>
            );
          }),
        )}
      </div>

      {pendingPromotion && (
        <div className="absolute inset-0 z-20 flex items-center justify-center rounded-lg bg-slate-950/75 p-4">
          <div className="rounded-xl border border-slate-700 bg-slate-900 p-4 shadow-xl">
            <p className="mb-3 text-center text-sm font-medium text-slate-200">
              Choose promotion piece
            </p>
            <div className="flex items-center gap-2">
              {PROMOTION_PIECES.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => handlePromotionSelect(item.type)}
                  className="flex h-14 w-14 flex-col items-center justify-center rounded-lg border border-slate-700 bg-slate-800 hover:border-emerald-500 hover:bg-slate-700 transition-colors"
                  title={item.label}
                >
                  <ChessPiece type={item.type} color={turn} className="h-10 w-10" />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setPendingPromotion(null);
                setSelectedSquare(null);
              }}
              className="mt-3 w-full rounded-md py-1.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
