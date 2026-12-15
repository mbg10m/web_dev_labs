import type { Color } from 'chess.js';
import type { CapturedSummary } from '../utils/chessUtils';
import { ChessPiece } from './ChessPiece';

interface CapturedBarProps {
  captured: CapturedSummary;
  side: Color;
  label: string;
}

export function CapturedBar({ captured, side, label }: CapturedBarProps) {
  const pieces = side === 'w' ? captured.capturedByWhite : captured.capturedByBlack;
  const capturedPieceColor: Color = side === 'w' ? 'b' : 'w';
  const advantage = side === 'w' ? captured.whiteAdvantage : -captured.whiteAdvantage;

  return (
    <div className="flex min-h-8 items-center justify-between rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs">
      <span className="font-medium text-slate-300">{label}</span>
      <div className="flex items-center gap-1.5">
        <div className="flex items-center -space-x-1">
          {pieces.map((type, idx) => (
            <ChessPiece
              key={`${type}-${idx}`}
              type={type}
              color={capturedPieceColor}
              className="h-4 w-4"
            />
          ))}
        </div>
        {advantage > 0 && (
          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-400">
            +{advantage}
          </span>
        )}
      </div>
    </div>
  );
}
