import { useState, useCallback, useMemo } from "react";

type Piece = string;
type Board = (Piece | null)[][];

const INIT_BOARD: Board = [
  ["bR","bN","bB","bQ","bK","bB","bN","bR"],
  ["bP","bP","bP","bP","bP","bP","bP","bP"],
  [null,null,null,null,null,null,null,null],
  [null,null,null,null,null,null,null,null],
  [null,null,null,null,null,null,null,null],
  [null,null,null,null,null,null,null,null],
  ["wP","wP","wP","wP","wP","wP","wP","wP"],
  ["wR","wN","wB","wQ","wK","wB","wN","wR"],
];

const PIECE_CHARS: Record<string, string> = {
  wK: "\u2654", wQ: "\u2655", wR: "\u2656", wB: "\u2657", wN: "\u2658", wP: "\u2659",
  bK: "\u265A", bQ: "\u265B", bR: "\u265C", bB: "\u265D", bN: "\u265E", bP: "\u265F",
};

function cloneBoard(b: Board): Board { return b.map(r => [...r]); }

function isInBounds(r: number, c: number) { return r >= 0 && r < 8 && c >= 0 && c < 8; }

function getColor(p: Piece | null) { return p ? p[0] as "w" | "b" : null; }

function getRawMoves(board: Board, r: number, c: number): [number, number][] {
  const piece = board[r][c];
  if (!piece) return [];
  const color = piece[0];
  const type = piece[1];
  const moves: [number, number][] = [];
  const opp = color === "w" ? "b" : "w";

  const addIfValid = (nr: number, nc: number) => {
    if (isInBounds(nr, nc) && getColor(board[nr][nc]) !== color) moves.push([nr, nc]);
  };

  const addSlide = (dr: number, dc: number) => {
    let nr = r + dr, nc = c + dc;
    while (isInBounds(nr, nc)) {
      if (board[nr][nc]) { if (getColor(board[nr][nc]) === opp) moves.push([nr, nc]); break; }
      moves.push([nr, nc]); nr += dr; nc += dc;
    }
  };

  if (type === "P") {
    const dir = color === "w" ? -1 : 1;
    const startRow = color === "w" ? 6 : 1;
    if (isInBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push([r + dir, c]);
      if (r === startRow && !board[r + 2 * dir][c]) moves.push([r + 2 * dir, c]);
    }
    for (const dc of [-1, 1]) {
      const nr = r + dir, nc = c + dc;
      if (isInBounds(nr, nc) && getColor(board[nr][nc]) === opp) moves.push([nr, nc]);
    }
  } else if (type === "N") {
    for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) addIfValid(r+dr, c+dc);
  } else if (type === "B") {
    for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) addSlide(dr, dc);
  } else if (type === "R") {
    for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) addSlide(dr, dc);
  } else if (type === "Q") {
    for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) addSlide(dr, dc);
  } else if (type === "K") {
    for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) addIfValid(r+dr, c+dc);
  }
  return moves;
}

function isKingInCheck(board: Board, color: string): boolean {
  let kr = -1, kc = -1;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (board[r][c] === color + "K") { kr = r; kc = c; }
  if (kr < 0) return true;
  const opp = color === "w" ? "b" : "w";
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (getColor(board[r][c]) === opp) {
      for (const [mr, mc] of getRawMoves(board, r, c)) if (mr === kr && mc === kc) return true;
    }
  }
  return false;
}

function getLegalMoves(board: Board, r: number, c: number): [number, number][] {
  const piece = board[r][c];
  if (!piece) return [];
  const color = piece[0];
  return getRawMoves(board, r, c).filter(([mr, mc]) => {
    const nb = cloneBoard(board);
    nb[mr][mc] = nb[r][c]; nb[r][c] = null;
    if (piece[1] === "P" && (mr === 0 || mr === 7)) nb[mr][mc] = color + "Q";
    return !isKingInCheck(nb, color);
  });
}

function hasAnyLegalMove(board: Board, color: string): boolean {
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++)
    if (getColor(board[r][c]) === color && getLegalMoves(board, r, c).length > 0) return true;
  return false;
}

function evaluateBoard(board: Board): number {
  const vals: Record<string, number> = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
  let score = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = board[r][c];
    if (p) score += (p[0] === "w" ? -1 : 1) * vals[p[1]];
  }
  return score;
}

function getAIMove(board: Board): { from: [number, number]; to: [number, number] } | null {
  const moves: { from: [number, number]; to: [number, number]; score: number }[] = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (getColor(board[r][c]) === "b") {
      for (const [mr, mc] of getLegalMoves(board, r, c)) {
        const nb = cloneBoard(board);
        nb[mr][mc] = nb[r][c]; nb[r][c] = null;
        if (nb[mr][mc]?.[1] === "P" && mr === 7) nb[mr][mc] = "bQ";
        let score = evaluateBoard(nb);
        if (board[mr][mc]) score += 2;
        if (isKingInCheck(nb, "w")) score += 3;
        score += (Math.random() - 0.5) * 0.5;
        moves.push({ from: [r, c], to: [mr, mc], score });
      }
    }
  }
  if (moves.length === 0) return null;
  moves.sort((a, b) => b.score - a.score);
  return moves[0];
}

export default function Chess({ onBack }: { onBack: () => void }) {
  const [board, setBoard] = useState<Board>(() => cloneBoard(INIT_BOARD));
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [gameOver, setGameOver] = useState(false);
  const [status, setStatus] = useState("");
  const [captured, setCaptured] = useState<{ w: string[]; b: string[] }>({ w: [], b: [] });
  const [gameKey, setGameKey] = useState(0);

  const legalMoves = useMemo(() => {
    if (!selected) return [];
    return getLegalMoves(board, selected[0], selected[1]);
  }, [board, selected]);
  const legalSet = new Set(legalMoves.map(([r, c]) => `${r}-${c}`));

  const doMove = useCallback((board: Board, fr: number, fc: number, tr: number, tc: number, captured: { w: string[]; b: string[] }) => {
    const nb = cloneBoard(board);
    const nc = { w: [...captured.w], b: [...captured.b] };
    const target = nb[tr][tc];
    if (target) nc[target[0] as "w" | "b"].push(target);
    nb[tr][tc] = nb[fr][fc]; nb[fr][fc] = null;
    const piece = nb[tr][tc]!;
    if (piece[1] === "P" && (tr === 0 || tr === 7)) nb[tr][tc] = piece[0] + "Q";
    return { board: nb, captured: nc };
  }, []);

  const handleCell = useCallback((r: number, c: number) => {
    if (!isPlayerTurn || gameOver) return;
    if (selected) {
      if (legalSet.has(`${r}-${c}`)) {
        const result = doMove(board, selected[0], selected[1], r, c, captured);
        setBoard(result.board);
        setCaptured(result.captured);
        setSelected(null);

        if (!hasAnyLegalMove(result.board, "b")) {
          setGameOver(true);
          setStatus(isKingInCheck(result.board, "b") ? "Checkmate! You win!" : "Stalemate!");
          return;
        }

        setIsPlayerTurn(false);
        setTimeout(() => {
          const ai = getAIMove(result.board);
          if (ai) {
            const aiResult = doMove(result.board, ai.from[0], ai.from[1], ai.to[0], ai.to[1], result.captured);
            setBoard(aiResult.board);
            setCaptured(aiResult.captured);
            if (!hasAnyLegalMove(aiResult.board, "w")) {
              setGameOver(true);
              setStatus(isKingInCheck(aiResult.board, "w") ? "Checkmate! AI wins!" : "Stalemate!");
              return;
            }
            if (isKingInCheck(aiResult.board, "w")) setStatus("Check!");
            else setStatus("");
          }
          setIsPlayerTurn(true);
        }, 400);
      } else if (getColor(board[r][c]) === "w") {
        setSelected([r, c]);
      } else {
        setSelected(null);
      }
    } else if (getColor(board[r][c]) === "w") {
      setSelected([r, c]);
    }
  }, [board, selected, isPlayerTurn, gameOver, legalSet, doMove, captured]);

  const restart = () => { setBoard(cloneBoard(INIT_BOARD)); setSelected(null); setIsPlayerTurn(true); setGameOver(false); setStatus(""); setCaptured({ w: [], b: [] }); setGameKey(k => k + 1); };

  return (
    <div className="w-full min-h-screen bg-[#0a0520] flex flex-col items-center" key={gameKey}>
      <div className="w-full px-3 py-3 flex items-center justify-between max-w-lg mx-auto">
        <button onClick={onBack} className="px-3 py-1.5 bg-white/10 rounded-lg text-white text-xs font-medium">Back</button>
        <span className="text-white/60 text-xs">{status || (isPlayerTurn ? "Your turn (White)" : "AI thinking...")}</span>
      </div>
      <div className="flex gap-2 mb-2 px-3">
        <div className="text-xs text-white/40">Captured: <span className="text-lg">{captured.b.map(p => PIECE_CHARS[p] || "").join("")}</span></div>
      </div>
      <div className="w-full max-w-[min(90vw,400px)] aspect-square mx-auto">
        <div className="grid grid-cols-8 w-full h-full border border-white/20 rounded-lg overflow-hidden">
          {board.map((row, r) => row.map((cell, c) => {
            const isDark = (r + c) % 2 === 1;
            const isSelected = selected && selected[0] === r && selected[1] === c;
            const isTarget = legalSet.has(`${r}-${c}`);
            const hasCapture = isTarget && cell;
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCell(r, c)}
                className={`aspect-square flex items-center justify-center text-[clamp(1.2rem,4.5vw,2.2rem)] leading-none transition-colors ${
                  isSelected ? "bg-cyan-500/40" : isTarget ? (hasCapture ? "bg-red-500/30" : "bg-cyan-500/20") : isDark ? "bg-[#2d1b69]" : "bg-[#ddd6fe]/15"
                }`}
              >
                {cell && <span className={getColor(cell) === "w" ? "text-white drop-shadow-lg" : "text-gray-300 drop-shadow-lg"}>{PIECE_CHARS[cell]}</span>}
                {isTarget && !cell && <div className="w-2 h-2 rounded-full bg-cyan-400/50" />}
              </button>
            );
          }))}
        </div>
      </div>
      <div className="flex gap-2 mt-2 px-3">
        <div className="text-xs text-white/40">Lost: <span className="text-lg">{captured.w.map(p => PIECE_CHARS[p] || "").join("")}</span></div>
      </div>
      {gameOver && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="text-center p-6 bg-[#1a0a3e]/90 backdrop-blur-xl rounded-2xl border border-white/10 mx-4">
            <h2 className="text-2xl font-bold text-white mb-2">{status}</h2>
            <div className="flex gap-3 justify-center mt-4">
              <button onClick={restart} className="px-5 py-2 bg-purple-600 rounded-lg text-white text-sm font-medium">Play Again</button>
              <button onClick={onBack} className="px-5 py-2 bg-white/10 rounded-lg text-white text-sm font-medium">Back</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
