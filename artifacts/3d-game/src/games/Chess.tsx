import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { SFX } from "@/lib/sounds";
import GameOverModal from "@/components/GameOverModal";
import GameSettings, { useGameSettings } from "@/components/GameSettings";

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

const PIECE_VALUES: Record<string, number> = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };

const PAWN_TABLE = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5,  5, 10, 25, 25, 10,  5,  5],
  [0,  0,  0, 20, 20,  0,  0,  0],
  [5, -5,-10,  0,  0,-10, -5,  5],
  [5, 10, 10,-20,-20, 10, 10,  5],
  [0,  0,  0,  0,  0,  0,  0,  0]
];

const KNIGHT_TABLE = [
  [-50,-40,-30,-30,-30,-30,-40,-50],
  [-40,-20,  0,  0,  0,  0,-20,-40],
  [-30,  0, 10, 15, 15, 10,  0,-30],
  [-30,  5, 15, 20, 20, 15,  5,-30],
  [-30,  0, 15, 20, 20, 15,  0,-30],
  [-30,  5, 10, 15, 15, 10,  5,-30],
  [-40,-20,  0,  5,  5,  0,-20,-40],
  [-50,-40,-30,-30,-30,-30,-40,-50]
];

const BISHOP_TABLE = [
  [-20,-10,-10,-10,-10,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0, 10, 10, 10, 10,  0,-10],
  [-10,  5,  5, 10, 10,  5,  5,-10],
  [-10,  0, 10, 10, 10, 10,  0,-10],
  [-10, 10, 10, 10, 10, 10, 10,-10],
  [-10,  5,  0,  0,  0,  0,  5,-10],
  [-20,-10,-10,-10,-10,-10,-10,-20]
];

const ROOK_TABLE = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [5, 10, 10, 10, 10, 10, 10,  5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [0,  0,  0,  5,  5,  0,  0,  0]
];

const QUEEN_TABLE = [
  [-20,-10,-10, -5, -5,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5,  5,  5,  5,  0,-10],
  [-5,  0,  5,  5,  5,  5,  0, -5],
  [0,  0,  5,  5,  5,  5,  0, -5],
  [-10,  5,  5,  5,  5,  5,  0,-10],
  [-10,  0,  5,  0,  0,  0,  0,-10],
  [-20,-10,-10, -5, -5,-10,-10,-20]
];

const KING_TABLE = [
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-20,-30,-30,-40,-40,-30,-30,-20],
  [-10,-20,-20,-20,-20,-20,-20,-10],
  [20, 20,  0,  0,  0,  0, 20, 20],
  [20, 30, 10,  0,  0, 10, 30, 20]
];

const PST: Record<string, number[][]> = {
  P: PAWN_TABLE, N: KNIGHT_TABLE, B: BISHOP_TABLE,
  R: ROOK_TABLE, Q: QUEEN_TABLE, K: KING_TABLE,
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
  const addIfValid = (nr: number, nc: number) => { if (isInBounds(nr, nc) && getColor(board[nr][nc]) !== color) moves.push([nr, nc]); };
  const addSlide = (dr: number, dc: number) => { let nr = r + dr, nc = c + dc; while (isInBounds(nr, nc)) { if (board[nr][nc]) { if (getColor(board[nr][nc]) === opp) moves.push([nr, nc]); break; } moves.push([nr, nc]); nr += dr; nc += dc; } };
  if (type === "P") {
    const dir = color === "w" ? -1 : 1;
    const startRow = color === "w" ? 6 : 1;
    if (isInBounds(r + dir, c) && !board[r + dir][c]) { moves.push([r + dir, c]); if (r === startRow && !board[r + 2 * dir][c]) moves.push([r + 2 * dir, c]); }
    for (const dc of [-1, 1]) { const nr = r + dir, nc = c + dc; if (isInBounds(nr, nc) && getColor(board[nr][nc]) === opp) moves.push([nr, nc]); }
  } else if (type === "N") { for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) addIfValid(r+dr, c+dc); }
  else if (type === "B") { for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) addSlide(dr, dc); }
  else if (type === "R") { for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) addSlide(dr, dc); }
  else if (type === "Q") { for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) addSlide(dr, dc); }
  else if (type === "K") { for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) addIfValid(r+dr, c+dc); }
  return moves;
}

function isKingInCheck(board: Board, color: string): boolean {
  let kr = -1, kc = -1;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (board[r][c] === color + "K") { kr = r; kc = c; }
  if (kr < 0) return true;
  const opp = color === "w" ? "b" : "w";
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (getColor(board[r][c]) === opp) { for (const [mr, mc] of getRawMoves(board, r, c)) if (mr === kr && mc === kc) return true; }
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
  let score = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = board[r][c];
    if (p) {
      const type = p[1];
      const val = PIECE_VALUES[type] || 0;
      const pst = PST[type];
      const posVal = pst ? (p[0] === "b" ? pst[r][c] : pst[7 - r][c]) : 0;
      if (p[0] === "b") {
        score += val + posVal;
      } else {
        score -= val + posVal;
      }
    }
  }
  return score;
}

function getAllMoves(board: Board, color: string): { from: [number, number]; to: [number, number] }[] {
  const moves: { from: [number, number]; to: [number, number] }[] = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (getColor(board[r][c]) === color) {
      for (const [mr, mc] of getLegalMoves(board, r, c)) {
        moves.push({ from: [r, c], to: [mr, mc] });
      }
    }
  }
  return moves;
}

function minimax(board: Board, depth: number, alpha: number, beta: number, isMaximizing: boolean): number {
  if (depth === 0) return evaluateBoard(board);

  const color = isMaximizing ? "b" : "w";
  const moves = getAllMoves(board, color);

  if (moves.length === 0) {
    if (isKingInCheck(board, color)) return isMaximizing ? -99999 + depth : 99999 - depth;
    return 0;
  }

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      const nb = cloneBoard(board);
      nb[move.to[0]][move.to[1]] = nb[move.from[0]][move.from[1]];
      nb[move.from[0]][move.from[1]] = null;
      const piece = nb[move.to[0]][move.to[1]]!;
      if (piece[1] === "P" && move.to[0] === 7) nb[move.to[0]][move.to[1]] = "bQ";
      const ev = minimax(nb, depth - 1, alpha, beta, false);
      maxEval = Math.max(maxEval, ev);
      alpha = Math.max(alpha, ev);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      const nb = cloneBoard(board);
      nb[move.to[0]][move.to[1]] = nb[move.from[0]][move.from[1]];
      nb[move.from[0]][move.from[1]] = null;
      const piece = nb[move.to[0]][move.to[1]]!;
      if (piece[1] === "P" && move.to[0] === 0) nb[move.to[0]][move.to[1]] = "wQ";
      const ev = minimax(nb, depth - 1, alpha, beta, true);
      minEval = Math.min(minEval, ev);
      beta = Math.min(beta, ev);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

const DIFFICULTY_DEPTH: Record<string, number> = { easy: 2, medium: 3, hard: 4 };

function getAIMove(board: Board, difficulty: string): { from: [number, number]; to: [number, number] } | null {
  const moves = getAllMoves(board, "b");
  if (moves.length === 0) return null;

  const depth = DIFFICULTY_DEPTH[difficulty] || 3;

  if (difficulty === "easy" && Math.random() < 0.3) {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  let bestScore = -Infinity;
  let bestMove = moves[0];

  for (const move of moves) {
    const nb = cloneBoard(board);
    nb[move.to[0]][move.to[1]] = nb[move.from[0]][move.from[1]];
    nb[move.from[0]][move.from[1]] = null;
    const piece = nb[move.to[0]][move.to[1]]!;
    if (piece[1] === "P" && move.to[0] === 7) nb[move.to[0]][move.to[1]] = "bQ";
    const score = minimax(nb, depth - 1, -Infinity, Infinity, false);
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }
  return bestMove;
}

function ThinkingIndicator() {
  const [dots, setDots] = useState("");
  useEffect(() => {
    const interval = setInterval(() => setDots(d => d.length >= 3 ? "" : d + "."), 400);
    return () => clearInterval(interval);
  }, []);
  return (
    <div className="flex items-center gap-2">
      <div className="w-4 h-4 border-2 border-[#00D9FF] border-t-transparent rounded-full animate-spin" />
      <span className="text-[#00D9FF] text-xs font-medium">AI thinking{dots}</span>
    </div>
  );
}

export default function Chess({ onBack }: { onBack: () => void }) {
  const [board, setBoard] = useState<Board>(() => cloneBoard(INIT_BOARD));
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [gameOver, setGameOver] = useState(false);
  const [status, setStatus] = useState("");
  const [captured, setCaptured] = useState<{ w: string[]; b: string[] }>({ w: [], b: [] });
  const [gameKey, setGameKey] = useState(0);
  const [isWin, setIsWin] = useState(false);
  const [aiThinking, setAiThinking] = useState(false);
  const [lastMove, setLastMove] = useState<{ from: [number, number]; to: [number, number] } | null>(null);
  const aiTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  useEffect(() => { mountedRef.current = true; return () => { mountedRef.current = false; if (aiTimeout.current) clearTimeout(aiTimeout.current); }; }, []);

  const settings = useGameSettings([
    { key: "difficulty", label: "AI Difficulty", type: "select", options: [
      { value: "easy", label: "Easy" }, { value: "medium", label: "Medium" }, { value: "hard", label: "Hard" },
    ], defaultValue: "medium" },
  ]);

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
        const hasCapture = !!board[r][c];
        const result = doMove(board, selected[0], selected[1], r, c, captured);
        setBoard(result.board);
        setCaptured(result.captured);
        setSelected(null);
        if (hasCapture) SFX.capture();
        else SFX.move();
        setLastMove({ from: [selected[0], selected[1]], to: [r, c] });

        if (!hasAnyLegalMove(result.board, "b")) {
          setGameOver(true);
          const win = isKingInCheck(result.board, "b");
          setIsWin(win);
          setStatus(win ? "Checkmate! You win!" : "Stalemate!");
          return;
        }

        setIsPlayerTurn(false);
        setAiThinking(true);
        aiTimeout.current = setTimeout(() => {
          if (!mountedRef.current) return;
          const ai = getAIMove(result.board, settings.values.difficulty as string);
          if (!mountedRef.current) return;
          setAiThinking(false);
          if (ai) {
            const aiCapture = !!result.board[ai.to[0]][ai.to[1]];
            const aiResult = doMove(result.board, ai.from[0], ai.from[1], ai.to[0], ai.to[1], result.captured);
            setBoard(aiResult.board);
            setCaptured(aiResult.captured);
            if (aiCapture) SFX.capture();
            else SFX.move();
            setLastMove(ai);
            if (!hasAnyLegalMove(aiResult.board, "w")) {
              setGameOver(true);
              setIsWin(false);
              setStatus(isKingInCheck(aiResult.board, "w") ? "Checkmate! AI wins!" : "Stalemate!");
              setAiThinking(false);
              return;
            }
            if (isKingInCheck(aiResult.board, "w")) setStatus("Check!");
            else setStatus("");
          }
          setAiThinking(false);
          setIsPlayerTurn(true);
        }, 100);
        return;
      } else if (getColor(board[r][c]) === "w") {
        SFX.tap();
        setSelected([r, c]);
      } else {
        setSelected(null);
      }
    } else if (getColor(board[r][c]) === "w") {
      SFX.tap();
      setSelected([r, c]);
    }
  }, [board, selected, isPlayerTurn, gameOver, legalSet, doMove, captured, settings.values.difficulty]);

  const restart = () => {
    if (aiTimeout.current) clearTimeout(aiTimeout.current);
    setBoard(cloneBoard(INIT_BOARD));
    setSelected(null);
    setIsPlayerTurn(true);
    setGameOver(false);
    setAiThinking(false);
    setStatus("");
    setCaptured({ w: [], b: [] });
    setGameKey(k => k + 1);
    setLastMove(null);
  };

  return (
    <div className="w-full min-h-screen bg-[#050210] flex flex-col items-center" key={gameKey}>
      <div className="w-full px-3 py-3 flex items-center justify-between max-w-lg mx-auto">
        <button onClick={onBack} className="px-3 py-1.5 bg-white/10 rounded-lg text-white text-xs font-medium active:scale-95 transition-transform">Back</button>
        <div className="flex items-center gap-2">
          {aiThinking ? <ThinkingIndicator /> : (
            <span className="text-white/60 text-xs">{status || (isPlayerTurn ? "Your turn (White)" : "")}</span>
          )}
          <GameSettings {...settings} compact />
        </div>
      </div>
      <div className="flex gap-2 mb-1 px-3">
        <div className="text-xs text-white/40">Captured: <span className="text-lg">{captured.b.map(p => PIECE_CHARS[p] || "").join("")}</span></div>
        <div className="px-2 py-0.5 bg-white/5 rounded text-[10px] text-white/30 capitalize">{settings.values.difficulty}</div>
      </div>
      <div className="w-full max-w-[min(90vw,400px)] aspect-square mx-auto">
        <div className="grid grid-cols-8 w-full h-full border border-white/20 rounded-lg overflow-hidden">
          {board.map((row, r) => row.map((cell, c) => {
            const isDark = (r + c) % 2 === 1;
            const isSelected = selected && selected[0] === r && selected[1] === c;
            const isTarget = legalSet.has(`${r}-${c}`);
            const hasCapture = isTarget && cell;
            const isLastMoveSquare = lastMove && (
              (lastMove.from[0] === r && lastMove.from[1] === c) ||
              (lastMove.to[0] === r && lastMove.to[1] === c)
            );
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCell(r, c)}
                className={`aspect-square flex items-center justify-center text-[clamp(1.2rem,4.5vw,2.2rem)] leading-none transition-all duration-200 ${
                  isSelected ? "bg-[#00D9FF]/40" :
                  isTarget ? (hasCapture ? "bg-red-500/30" : "bg-[#00D9FF]/20") :
                  isLastMoveSquare ? (isDark ? "bg-amber-700/30" : "bg-amber-400/20") :
                  isDark ? "bg-[#2d1b69]" : "bg-[#ddd6fe]/15"
                }`}
              >
                {cell && <span className={`transition-transform duration-200 ${getColor(cell) === "w" ? "text-white drop-shadow-lg" : "text-gray-300 drop-shadow-lg"}`}>{PIECE_CHARS[cell]}</span>}
                {isTarget && !cell && <div className="w-2 h-2 rounded-full bg-[#00D9FF]/50" />}
              </button>
            );
          }))}
        </div>
      </div>
      <div className="flex gap-2 mt-2 px-3">
        <div className="text-xs text-white/40">Lost: <span className="text-lg">{captured.w.map(p => PIECE_CHARS[p] || "").join("")}</span></div>
      </div>
      <GameOverModal show={gameOver} title={status} isWin={isWin} onRestart={restart} onBack={onBack} />
    </div>
  );
}
