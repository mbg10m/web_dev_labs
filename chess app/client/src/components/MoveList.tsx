interface MoveListProps {
  moves: string[];
  activePly?: number;
  onSelectPly?: (ply: number) => void;
  emptyMessage?: string;
}

export function MoveList({
  moves,
  activePly,
  onSelectPly,
  emptyMessage = 'No moves played yet.',
}: MoveListProps) {
  if (moves.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/60 px-4 text-sm text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  const pairs: { moveNumber: number; white: string; whitePly: number; black?: string; blackPly?: number }[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({
      moveNumber: Math.floor(i / 2) + 1,
      white: moves[i],
      whitePly: i + 1,
      black: moves[i + 1],
      blackPly: moves[i + 1] ? i + 2 : undefined,
    });
  }

  return (
    <div className="max-h-64 overflow-y-auto rounded-lg border border-slate-800 bg-slate-900/70 p-2 text-sm">
      <div className="space-y-0.5">
        {pairs.map((pair) => (
          <div key={pair.moveNumber} className="grid grid-cols-[2.5rem_1fr_1fr] items-center gap-1">
            <span className="px-1.5 py-1 text-right font-mono text-xs text-slate-500">
              {pair.moveNumber}.
            </span>
            <MoveCell
              san={pair.white}
              ply={pair.whitePly}
              active={activePly === pair.whitePly}
              onSelect={onSelectPly}
            />
            {pair.black && pair.blackPly ? (
              <MoveCell
                san={pair.black}
                ply={pair.blackPly}
                active={activePly === pair.blackPly}
                onSelect={onSelectPly}
              />
            ) : (
              <span />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function MoveCell({
  san,
  ply,
  active,
  onSelect,
}: {
  san: string;
  ply: number;
  active: boolean;
  onSelect?: (ply: number) => void;
}) {
  if (!onSelect) {
    return (
      <span
        className={`rounded px-2 py-1 font-mono text-xs ${
          active ? 'bg-emerald-600/30 font-semibold text-emerald-200' : 'text-slate-200'
        }`}
      >
        {san}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(ply)}
      className={`rounded px-2 py-1 text-left font-mono text-xs transition-colors ${
        active
          ? 'bg-emerald-600 font-semibold text-white'
          : 'text-slate-200 hover:bg-slate-800'
      }`}
    >
      {san}
    </button>
  );
}
