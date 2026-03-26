import { useRef, useState, useCallback, useMemo, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SFX } from "@/lib/sounds";
import GameOverModal from "@/components/GameOverModal";
import GameSettings, { useGameSettings } from "@/components/GameSettings";

type Cell = 0 | 1 | 2;
type Board = Cell[][];
const SIZE = 8;
const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];

const POSITION_WEIGHTS = [
  [120, -20,  20,   5,   5,  20, -20, 120],
  [-20, -40,  -5,  -5,  -5,  -5, -40, -20],
  [ 20,  -5,  15,   3,   3,  15,  -5,  20],
  [  5,  -5,   3,   3,   3,   3,  -5,   5],
  [  5,  -5,   3,   3,   3,   3,  -5,   5],
  [ 20,  -5,  15,   3,   3,  15,  -5,  20],
  [-20, -40,  -5,  -5,  -5,  -5, -40, -20],
  [120, -20,  20,   5,   5,  20, -20, 120],
];

function createBoard(): Board { const b: Board = Array.from({ length: SIZE }, () => Array(SIZE).fill(0)); b[3][3] = 2; b[3][4] = 1; b[4][3] = 1; b[4][4] = 2; return b; }

function getFlips(board: Board, r: number, c: number, player: Cell): [number, number][] {
  if (board[r][c] !== 0) return [];
  const opp: Cell = player === 1 ? 2 : 1;
  const flips: [number, number][] = [];
  for (const [dr, dc] of DIRS) {
    const line: [number, number][] = [];
    let nr = r + dr, nc = c + dc;
    while (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === opp) { line.push([nr, nc]); nr += dr; nc += dc; }
    if (line.length > 0 && nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === player) flips.push(...line);
  }
  return flips;
}

function getValidMoves(board: Board, player: Cell): { r: number; c: number; flips: [number, number][] }[] {
  const moves: { r: number; c: number; flips: [number, number][] }[] = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) { const f = getFlips(board, r, c, player); if (f.length > 0) moves.push({ r, c, flips: f }); }
  return moves;
}

function applyMove(board: Board, r: number, c: number, player: Cell, flips: [number, number][]): Board {
  const nb = board.map((row) => [...row]); nb[r][c] = player; for (const [fr, fc] of flips) nb[fr][fc] = player; return nb;
}

function evaluateBoard(board: Board): number {
  let score = 0;
  let p1Count = 0, p2Count = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] === 2) { score += POSITION_WEIGHTS[r][c]; p2Count++; }
      else if (board[r][c] === 1) { score -= POSITION_WEIGHTS[r][c]; p1Count++; }
    }
  }

  const p2Moves = getValidMoves(board, 2).length;
  const p1Moves = getValidMoves(board, 1).length;
  score += (p2Moves - p1Moves) * 5;

  if (p1Count + p2Count > 55) score += (p2Count - p1Count) * 10;
  return score;
}

function minimaxReversi(board: Board, depth: number, alpha: number, beta: number, isMax: boolean): number {
  if (depth === 0) return evaluateBoard(board);

  const player: Cell = isMax ? 2 : 1;
  const moves = getValidMoves(board, player);

  if (moves.length === 0) {
    const otherMoves = getValidMoves(board, isMax ? 1 : 2);
    if (otherMoves.length === 0) {
      let p1 = 0, p2 = 0;
      for (const row of board) for (const c of row) { if (c === 1) p1++; if (c === 2) p2++; }
      return p2 > p1 ? 10000 : p1 > p2 ? -10000 : 0;
    }
    return minimaxReversi(board, depth - 1, alpha, beta, !isMax);
  }

  if (isMax) {
    let maxEval = -Infinity;
    for (const move of moves) {
      const nb = applyMove(board, move.r, move.c, 2, move.flips);
      const ev = minimaxReversi(nb, depth - 1, alpha, beta, false);
      maxEval = Math.max(maxEval, ev);
      alpha = Math.max(alpha, ev);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      const nb = applyMove(board, move.r, move.c, 1, move.flips);
      const ev = minimaxReversi(nb, depth - 1, alpha, beta, true);
      minEval = Math.min(minEval, ev);
      beta = Math.min(beta, ev);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

const DIFFICULTY_DEPTH: Record<string, number> = { easy: 1, medium: 3, hard: 5 };

function getAIMove(board: Board, difficulty: string): { r: number; c: number; flips: [number, number][] } | null {
  const moves = getValidMoves(board, 2);
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];

  const depth = DIFFICULTY_DEPTH[difficulty] || 3;
  if (difficulty === "easy" && Math.random() < 0.25) {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  let bestScore = -Infinity;
  let bestMove = moves[0];
  for (const move of moves) {
    const nb = applyMove(board, move.r, move.c, 2, move.flips);
    const score = minimaxReversi(nb, depth - 1, -Infinity, Infinity, false);
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }
  return bestMove;
}

function countPieces(board: Board): { p1: number; p2: number } { let p1 = 0, p2 = 0; for (const row of board) for (const cell of row) { if (cell === 1) p1++; if (cell === 2) p2++; } return { p1, p2 }; }

function ThinkingIndicator() {
  const [dots, setDots] = useState("");
  useEffect(() => {
    const interval = setInterval(() => setDots(d => d.length >= 3 ? "" : d + "."), 400);
    return () => clearInterval(interval);
  }, []);
  return (
    <div className="flex items-center gap-2">
      <div className="w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
      <span className="text-emerald-300 text-xs font-medium">AI thinking{dots}</span>
    </div>
  );
}

function Disc({ position, player, isNew }: { position: [number, number, number]; player: Cell; isNew: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const scale = useRef(isNew ? 0 : 1);
  useFrame((_, delta) => { if (ref.current) { scale.current = Math.min(scale.current + delta * 6, 1); ref.current.scale.setScalar(scale.current); } });
  const color = player === 1 ? "#10b981" : "#6366f1";
  return (<mesh ref={ref} position={position} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.4, 0.4, 0.12, 24]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.2} roughness={0.3} metalness={0.3} /></mesh>);
}

function BoardTile({ row, col, highlight, onClick }: { row: number; col: number; highlight: boolean; onClick: () => void }) {
  return (<mesh position={[col - 3.5, 0, row - 3.5]} onClick={onClick} receiveShadow><boxGeometry args={[0.95, 0.08, 0.95]} /><meshStandardMaterial color={highlight ? "#065f46" : "#064e3b"} emissive={highlight ? "#00D9FF" : "#000000"} emissiveIntensity={highlight ? 0.3 : 0} roughness={0.8} /></mesh>);
}

function Scene({ board, validMoves, onCellClick }: { board: Board; validMoves: Set<string>; onCellClick: (r: number, c: number) => void }) {
  return (
    <>
      <ambientLight intensity={0.4} /><directionalLight position={[5, 10, 5]} intensity={0.7} castShadow />
      <pointLight position={[0, 4, 0]} color="#10b981" intensity={1} distance={10} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}><planeGeometry args={[10, 10]} /><meshStandardMaterial color="#022c22" /></mesh>
      {Array.from({ length: SIZE }).map((_, r) => Array.from({ length: SIZE }).map((_, c) => (<BoardTile key={`${r}-${c}`} row={r} col={c} highlight={validMoves.has(`${r}-${c}`)} onClick={() => onCellClick(r, c)} />)))}
      {board.map((row, r) => row.map((cell, c) => cell !== 0 ? <Disc key={`d-${r}-${c}-${cell}`} position={[c - 3.5, 0.1, r - 3.5]} player={cell} isNew={false} /> : null))}
      <fog attach="fog" args={["#050210", 8, 20]} />
    </>
  );
}

export default function Reversi({ onBack }: { onBack: () => void }) {
  const [board, setBoard] = useState<Board>(createBoard);
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [gameOver, setGameOver] = useState(false);
  const [gameKey, setGameKey] = useState(0);
  const [aiThinking, setAiThinking] = useState(false);
  const aiTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  useEffect(() => { mountedRef.current = true; return () => { mountedRef.current = false; if (aiTimeout.current) clearTimeout(aiTimeout.current); }; }, []);

  const settingsData = useGameSettings([
    { key: "difficulty", label: "AI Difficulty", type: "select", options: [
      { value: "easy", label: "Easy" }, { value: "medium", label: "Medium" }, { value: "hard", label: "Hard" },
    ], defaultValue: "medium" },
  ]);

  const { p1, p2 } = countPieces(board);
  const playerMoves = useMemo(() => getValidMoves(board, 1), [board]);
  const validSet = new Set(playerMoves.map((m) => `${m.r}-${m.c}`));
  const checkEnd = useCallback((b: Board) => getValidMoves(b, 1).length === 0 && getValidMoves(b, 2).length === 0, []);

  const runAITurns = useCallback((startBoard: Board, diff: string) => {
    setIsPlayerTurn(false);
    setAiThinking(true);
    aiTimeout.current = setTimeout(() => {
      if (!mountedRef.current) return;
      let currentBoard = startBoard;
      let safety = 0;
      while (safety++ < 60) {
        const aiMoves = getValidMoves(currentBoard, 2);
        const playerCanMove = getValidMoves(currentBoard, 1).length > 0;
        if (aiMoves.length === 0 && !playerCanMove) { 
          setBoard(currentBoard); 
          setGameOver(true); 
          setAiThinking(false); 
          return; 
        }
        if (aiMoves.length === 0) break;
        const aiMove = getAIMove(currentBoard, diff);
        if (!aiMove) break;
        SFX.place();
        currentBoard = applyMove(currentBoard, aiMove.r, aiMove.c, 2, aiMove.flips);
        setBoard(currentBoard);
        const playerCanMoveAfter = getValidMoves(currentBoard, 1).length > 0;
        const aiCanMoveAfter = getValidMoves(currentBoard, 2).length > 0;
        if (!playerCanMoveAfter && !aiCanMoveAfter) { 
          setGameOver(true); 
          setAiThinking(false); 
          return; 
        }
        if (playerCanMoveAfter) break;
      }
      if (!mountedRef.current) return;
      setAiThinking(false);
      setIsPlayerTurn(true);
    }, 600);
  }, []);

  const handleCellClick = useCallback((r: number, c: number) => {
    if (!isPlayerTurn || gameOver) return;
    const move = playerMoves.find((m) => m.r === r && m.c === c);
    if (!move) return;
    SFX.place();
    if (move.flips.length >= 3) SFX.streak();
    const newBoard = applyMove(board, r, c, 1, move.flips);
    setBoard(newBoard);
    if (checkEnd(newBoard)) { setGameOver(true); return; }
    runAITurns(newBoard, settingsData.values.difficulty as string);
  }, [board, isPlayerTurn, gameOver, playerMoves, checkEnd, settingsData.values.difficulty, runAITurns]);

  const handleRestart = () => { if (aiTimeout.current) clearTimeout(aiTimeout.current); setBoard(createBoard()); setIsPlayerTurn(true); setGameOver(false); setAiThinking(false); setGameKey((k) => k + 1); };
  const winner = p1 > p2 ? "You" : p2 > p1 ? "AI" : "Draw";

  return (
    <div className="w-full h-screen relative bg-[#050210]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium active:scale-95">Back</button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-emerald-400 text-sm font-medium">You: {p1}</div>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-indigo-400 text-sm font-medium">AI: {p2}</div>
        <GameSettings {...settingsData} compact />
      </div>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">
        {aiThinking ? <ThinkingIndicator /> : (isPlayerTurn ? `Your turn · ${playerMoves.length} moves available` : "")}
      </div>
      <GameOverModal show={gameOver} title={winner === "You" ? "You Win!" : winner === "AI" ? "AI Wins!" : "Draw!"} isWin={winner === "You"} subtitle={`Final: ${p1} - ${p2}`} onRestart={handleRestart} onBack={onBack} />
      <Canvas key={gameKey} camera={{ position: [0, 8, 5], fov: 45 }}><Scene board={board} validMoves={isPlayerTurn ? validSet : new Set()} onCellClick={handleCellClick} /></Canvas>
    </div>
  );
}
