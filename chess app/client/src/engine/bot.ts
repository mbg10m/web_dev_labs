import { Chess, type Move, type PieceSymbol } from 'chess.js';
import type { BotDifficulty } from '../types/chess';

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective (rank 8 at row 0 down to rank 1 at row 7)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 25, 25, 10, 5, 5],
  [0, 0, 0, 20, 20, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 10, 10, 5, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const ROOK_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [5, 10, 10, 10, 10, 10, 10, 5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [0, 0, 0, 5, 5, 0, 0, 0],
];

const QUEEN_PST = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-5, 0, 5, 5, 5, 5, 0, -5],
  [0, 0, 5, 5, 5, 5, 0, -5],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const KING_MID_PST = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 30, 10, 0, 0, 10, 30, 20],
];

const PST_BY_TYPE: Record<PieceSymbol, number[][]> = {
  p: PAWN_PST,
  n: KNIGHT_PST,
  b: BISHOP_PST,
  r: ROOK_PST,
  q: QUEEN_PST,
  k: KING_MID_PST,
};

const MATE_SCORE = 100000;

/**
 * Evaluates the current board from White's perspective in centipawns.
 */
export function evaluatePositionCp(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -MATE_SCORE : MATE_SCORE;
  }
  if (chess.isDraw() || chess.isStalemate()) {
    return 0;
  }

  const board = chess.board();
  let score = 0;

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (!piece) continue;
      const pst = PST_BY_TYPE[piece.type];
      const pstRow = piece.color === 'w' ? row : 7 - row;
      const value = PIECE_VALUES[piece.type] + pst[pstRow][col];
      score += piece.color === 'w' ? value : -value;
    }
  }

  return score;
}

export function formatEval(cp: number): string {
  if (Math.abs(cp) >= MATE_SCORE - 500) {
    return cp > 0 ? '+M' : '-M';
  }
  const pawns = cp / 100;
  if (Math.abs(pawns) < 0.05) return '0.0';
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

function scoreMoveOrder(move: Move): number {
  let score = 0;
  if (move.captured) {
    score += 10 * PIECE_VALUES[move.captured] - PIECE_VALUES[move.piece];
  }
  if (move.promotion) {
    score += PIECE_VALUES[move.promotion];
  }
  if (move.san.includes('+')) {
    score += 50;
  }
  return score;
}

function getOrderedMoves(chess: Chess): Move[] {
  const moves = chess.moves({ verbose: true });
  moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));
  return moves;
}

function negamax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  colorMultiplier: number,
): number {
  if (chess.isCheckmate()) {
    // Prefer faster mates by adding depth
    return -(MATE_SCORE + depth * 10);
  }
  if (chess.isDraw() || chess.isStalemate()) {
    return 0;
  }
  if (depth <= 0) {
    return colorMultiplier * evaluatePositionCp(chess);
  }

  const moves = getOrderedMoves(chess);
  let best = -Infinity;

  for (const move of moves) {
    chess.move(move);
    const val = -negamax(chess, depth - 1, -beta, -alpha, -colorMultiplier);
    chess.undo();
    if (val > best) best = val;
    if (val > alpha) alpha = val;
    if (alpha >= beta) break;
  }

  return best;
}

export interface MoveHint {
  san: string;
  from: string;
  to: string;
  evalCp: number;
}

export function getTopMoves(fen: string, count = 2, depth = 2): MoveHint[] {
  const chess = new Chess(fen);
  const moves = getOrderedMoves(chess);
  if (moves.length === 0) return [];

  const colorMultiplier = chess.turn() === 'w' ? 1 : -1;
  const scored: MoveHint[] = [];

  for (const move of moves) {
    chess.move(move);
    const sideScore = -negamax(chess, depth - 1, -Infinity, Infinity, -colorMultiplier);
    chess.undo();
    scored.push({
      san: move.san,
      from: move.from,
      to: move.to,
      evalCp: sideScore * colorMultiplier,
    });
  }

  scored.sort((a, b) =>
    chess.turn() === 'w' ? b.evalCp - a.evalCp : a.evalCp - b.evalCp,
  );

  return scored.slice(0, count);
}

export function chooseBotMove(fen: string, difficulty: BotDifficulty): Move | null {
  const chess = new Chess(fen);
  const moves = getOrderedMoves(chess);
  if (moves.length === 0) return null;

  if (difficulty === 'casual') {
    // Shallow 1-ply scoring with mild randomness among top candidates
    const colorMultiplier = chess.turn() === 'w' ? 1 : -1;
    const candidates = moves.map((move) => {
      chess.move(move);
      const score = colorMultiplier * evaluatePositionCp(chess) + (Math.random() * 80 - 40);
      chess.undo();
      return { move, score };
    });
    candidates.sort((a, b) => b.score - a.score);
    const poolSize = Math.min(3, candidates.length);
    return candidates[Math.floor(Math.random() * poolSize)].move;
  }

  const depth = difficulty === 'club' ? 2 : 3;
  const colorMultiplier = chess.turn() === 'w' ? 1 : -1;
  let bestScore = -Infinity;
  let bestMoves: Move[] = [];

  for (const move of moves) {
    chess.move(move);
    const score = -negamax(chess, depth - 1, -Infinity, Infinity, -colorMultiplier);
    chess.undo();

    if (score > bestScore) {
      bestScore = score;
      bestMoves = [move];
    } else if (score === bestScore) {
      bestMoves.push(move);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? moves[0];
}
