import { Chess, type Color, type PieceSymbol } from 'chess.js';
import type { GameResult } from '../types/chess';

export interface GameStatusInfo {
  isOver: boolean;
  label: string;
  result: GameResult;
  inCheck: boolean;
}

export function getGameStatus(chess: Chess): GameStatusInfo {
  const turnName = chess.turn() === 'w' ? 'White' : 'Black';

  if (chess.isCheckmate()) {
    const winner = chess.turn() === 'w' ? 'Black' : 'White';
    const result: GameResult = chess.turn() === 'w' ? '0-1' : '1-0';
    return {
      isOver: true,
      label: `Checkmate — ${winner} wins`,
      result,
      inCheck: true,
    };
  }

  if (chess.isStalemate()) {
    return {
      isOver: true,
      label: 'Draw by stalemate',
      result: '1/2-1/2',
      inCheck: false,
    };
  }

  if (chess.isThreefoldRepetition()) {
    return {
      isOver: true,
      label: 'Draw by threefold repetition',
      result: '1/2-1/2',
      inCheck: false,
    };
  }

  if (chess.isInsufficientMaterial()) {
    return {
      isOver: true,
      label: 'Draw by insufficient material',
      result: '1/2-1/2',
      inCheck: false,
    };
  }

  if (chess.isDraw()) {
    return {
      isOver: true,
      label: 'Draw (50-move rule)',
      result: '1/2-1/2',
      inCheck: false,
    };
  }

  const inCheck = chess.inCheck();
  return {
    isOver: false,
    label: inCheck ? `${turnName} to move (Check)` : `${turnName} to move`,
    result: '*',
    inCheck,
  };
}

const PIECE_MAT_VALUE: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const STARTING_COUNTS: Record<PieceSymbol, number> = {
  p: 8,
  n: 2,
  b: 2,
  r: 2,
  q: 1,
  k: 1,
};

export interface CapturedSummary {
  capturedByWhite: PieceSymbol[];
  capturedByBlack: PieceSymbol[];
  whiteAdvantage: number;
}

export function getCapturedPieces(chess: Chess): CapturedSummary {
  const counts: Record<Color, Record<PieceSymbol, number>> = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
  };

  let whiteMaterial = 0;
  let blackMaterial = 0;

  for (const row of chess.board()) {
    for (const piece of row) {
      if (!piece) continue;
      counts[piece.color][piece.type] += 1;
      if (piece.color === 'w') {
        whiteMaterial += PIECE_MAT_VALUE[piece.type];
      } else {
        blackMaterial += PIECE_MAT_VALUE[piece.type];
      }
    }
  }

  const order: PieceSymbol[] = ['q', 'r', 'b', 'n', 'p'];
  const capturedByWhite: PieceSymbol[] = [];
  const capturedByBlack: PieceSymbol[] = [];

  for (const type of order) {
    const missingBlack = Math.max(0, STARTING_COUNTS[type] - counts.b[type]);
    for (let i = 0; i < missingBlack; i += 1) {
      capturedByWhite.push(type);
    }
    const missingWhite = Math.max(0, STARTING_COUNTS[type] - counts.w[type]);
    for (let i = 0; i < missingWhite; i += 1) {
      capturedByBlack.push(type);
    }
  }

  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdvantage: whiteMaterial - blackMaterial,
  };
}
