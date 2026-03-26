import { useState, useCallback, useMemo } from "react";

const SIZES: Record<string, { rows: number; cols: number; mines: number }> = {
  easy: { rows: 8, cols: 8, mines: 10 },
  medium: { rows: 12, cols: 12, mines: 30 },
  hard: { rows: 16, cols: 16, mines: 60 },
};

interface Cell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
}

function createBoard(rows: number, cols: number, mines: number, safeR: number, safeC: number): Cell[][] {
  const board: Cell[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ mine: false, revealed: false, flagged: false, adjacent: 0 }))
  );
  let placed = 0;
  while (placed < mines) {
    const r = Math.floor(Math.random() * rows);
    const c = Math.floor(Math.random() * cols);
    if (!board[r][c].mine && !(Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1)) {
      board[r][c].mine = true;
      placed++;
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c].mine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc].mine) count++;
        }
      }
      board[r][c].adjacent = count;
    }
  }
  return board;
}

function reveal(board: Cell[][], r: number, c: number, rows: number, cols: number) {
  if (r < 0 || r >= rows || c < 0 || c >= cols) return;
  const cell = board[r][c];
  if (cell.revealed || cell.flagged) return;
  cell.revealed = true;
  if (cell.adjacent === 0 && !cell.mine) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr !== 0 || dc !== 0) reveal(board, r + dr, c + dc, rows, cols);
      }
    }
  }
}

const NUM_COLORS: Record<number, string> = {
  1: "text-blue-400",
  2: "text-green-400",
  3: "text-red-400",
  4: "text-purple-400",
  5: "text-amber-400",
  6: "text-cyan-400",
  7: "text-pink-400",
  8: "text-white",
};

export default function Minesweeper({ onBack }: { onBack: () => void }) {
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("easy");
  const { rows, cols, mines } = SIZES[difficulty];
  const [board, setBoard] = useState<Cell[][] | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [gameKey, setGameKey] = useState(0);

  const flagCount = board ? board.flat().filter((c) => c.flagged).length : 0;

  const handleClick = useCallback(
    (r: number, c: number) => {
      if (gameOver) return;
      let currentBoard = board;
      if (!currentBoard) {
        currentBoard = createBoard(rows, cols, mines, r, c);
      }
      const newBoard = currentBoard.map((row) => row.map((cell) => ({ ...cell })));
      const cell = newBoard[r][c];
      if (cell.flagged || cell.revealed) return;

      if (cell.mine) {
        newBoard.forEach((row) => row.forEach((c) => { if (c.mine) c.revealed = true; }));
        setBoard(newBoard);
        setGameOver(true);
        return;
      }

      reveal(newBoard, r, c, rows, cols);
      setBoard(newBoard);

      const unrevealed = newBoard.flat().filter((c) => !c.revealed && !c.mine).length;
      if (unrevealed === 0) {
        setWon(true);
        setGameOver(true);
      }
    },
    [board, gameOver, rows, cols, mines]
  );

  const handleRightClick = useCallback(
    (e: React.MouseEvent, r: number, c: number) => {
      e.preventDefault();
      if (gameOver || !board) return;
      const newBoard = board.map((row) => row.map((cell) => ({ ...cell })));
      const cell = newBoard[r][c];
      if (cell.revealed) return;
      cell.flagged = !cell.flagged;
      setBoard(newBoard);
    },
    [board, gameOver]
  );

  const handleRestart = (diff?: "easy" | "medium" | "hard") => {
    if (diff) setDifficulty(diff);
    setBoard(null);
    setGameOver(false);
    setWon(false);
    setGameKey((k) => k + 1);
  };

  const cellSize = difficulty === "hard" ? "w-7 h-7 text-xs" : difficulty === "medium" ? "w-8 h-8 text-sm" : "w-10 h-10 text-base";

  return (
    <div className="w-full min-h-screen bg-[#0a0520] flex flex-col items-center">
      <div className="w-full px-4 py-4 flex items-center justify-between max-w-4xl mx-auto">
        <div className="flex gap-3">
          <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium">
            Back
          </button>
          <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">
            Mines: {mines - flagCount}
          </div>
        </div>
        <div className="flex gap-2">
          {(["easy", "medium", "hard"] as const).map((d) => (
            <button
              key={d}
              onClick={() => handleRestart(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                difficulty === d ? "bg-purple-600 text-white" : "bg-white/10 text-white/60 hover:bg-white/20"
              }`}
            >
              {d.charAt(0).toUpperCase() + d.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-4">
        <div
          className="inline-grid gap-0.5 p-2 bg-white/5 rounded-xl border border-white/10"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: rows }).map((_, r) =>
            Array.from({ length: cols }).map((_, c) => {
              const cell = board ? board[r][c] : null;
              const revealed = cell?.revealed ?? false;
              const flagged = cell?.flagged ?? false;
              const mine = cell?.mine ?? false;
              const adj = cell?.adjacent ?? 0;

              return (
                <button
                  key={`${r}-${c}`}
                  onClick={() => handleClick(r, c)}
                  onContextMenu={(e) => handleRightClick(e, r, c)}
                  className={`${cellSize} flex items-center justify-center font-bold rounded-sm transition-all ${
                    revealed
                      ? mine
                        ? "bg-red-600/30 text-red-400"
                        : "bg-white/5 text-white"
                      : flagged
                      ? "bg-amber-600/20 text-amber-400 hover:bg-amber-600/30"
                      : "bg-white/10 hover:bg-white/20 cursor-pointer"
                  }`}
                >
                  {revealed
                    ? mine
                      ? "💣"
                      : adj > 0
                      ? <span className={NUM_COLORS[adj]}>{adj}</span>
                      : ""
                    : flagged
                    ? "🚩"
                    : ""}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="pb-4 text-white/40 text-xs">
        Left click to reveal · Right click to flag
      </div>

      {gameOver && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="text-center p-8 bg-[#1a0a3e]/90 backdrop-blur-xl rounded-2xl border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-2">
              {won ? "You Win!" : "Boom!"}
            </h2>
            <p className="text-white/50 mb-6 text-sm">
              {won ? "All safe cells revealed!" : "You hit a mine!"}
            </p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => handleRestart()} className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 rounded-lg text-white font-medium transition-colors">
                Play Again
              </button>
              <button onClick={onBack} className="px-6 py-2.5 bg-white/10 hover:bg-white/20 rounded-lg text-white font-medium transition-colors">
                Back to Lobby
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
