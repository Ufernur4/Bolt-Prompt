import { useRef, useState, useCallback, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SFX } from "@/lib/sounds";
import GameOverModal from "@/components/GameOverModal";
import GameSettings, { useGameSettings } from "@/components/GameSettings";

type Player = 0 | 1 | 2;
const ROWS = 6;
const COLS = 7;

function createBoard(): Player[][] { return Array.from({ length: ROWS }, () => Array(COLS).fill(0)); }

function checkWin(board: Player[][], player: Player): [number, number][] | null {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (const [dr, dc] of directions) {
      const cells: [number, number][] = [];
      let ok = true;
      for (let i = 0; i < 4; i++) {
        const nr = r + dr * i, nc = c + dc * i;
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || board[nr][nc] !== player) { ok = false; break; }
        cells.push([nr, nc]);
      }
      if (ok) return cells;
    }
  }
  return null;
}

function getDropRow(board: Player[][], col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) if (board[r][col] === 0) return r;
  return -1;
}

function evaluateWindow(window: Player[], player: Player): number {
  const opp: Player = player === 1 ? 2 : 1;
  const pCount = window.filter(c => c === player).length;
  const oCount = window.filter(c => c === opp).length;
  const empty = window.filter(c => c === 0).length;
  if (pCount === 4) return 100;
  if (pCount === 3 && empty === 1) return 5;
  if (pCount === 2 && empty === 2) return 2;
  if (oCount === 3 && empty === 1) return -4;
  return 0;
}

function scorePosition(board: Player[][], player: Player): number {
  let score = 0;
  for (let c = 0; c < COLS; c++) score += board.map(r => r[c]).filter(v => v === player).length * (c === 3 ? 3 : (c === 2 || c === 4) ? 2 : 1);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c <= COLS - 4; c++) score += evaluateWindow([board[r][c], board[r][c+1], board[r][c+2], board[r][c+3]], player);
  for (let c = 0; c < COLS; c++) for (let r = 0; r <= ROWS - 4; r++) score += evaluateWindow([board[r][c], board[r+1][c], board[r+2][c], board[r+3][c]], player);
  for (let r = 0; r <= ROWS - 4; r++) for (let c = 0; c <= COLS - 4; c++) score += evaluateWindow([board[r][c], board[r+1][c+1], board[r+2][c+2], board[r+3][c+3]], player);
  for (let r = 3; r < ROWS; r++) for (let c = 0; c <= COLS - 4; c++) score += evaluateWindow([board[r][c], board[r-1][c+1], board[r-2][c+2], board[r-3][c+3]], player);
  return score;
}

function isFull(board: Player[][]): boolean { return board[0].every(c => c !== 0); }

function minimax(board: Player[][], depth: number, alpha: number, beta: number, isMax: boolean): number {
  if (checkWin(board, 2)) return 100000 + depth;
  if (checkWin(board, 1)) return -100000 - depth;
  if (isFull(board) || depth === 0) return scorePosition(board, 2);

  const validCols = [3, 2, 4, 1, 5, 0, 6].filter(c => board[0][c] === 0);
  if (isMax) {
    let maxEval = -Infinity;
    for (const c of validCols) {
      const r = getDropRow(board, c);
      board[r][c] = 2;
      const ev = minimax(board, depth - 1, alpha, beta, false);
      board[r][c] = 0;
      maxEval = Math.max(maxEval, ev);
      alpha = Math.max(alpha, ev);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const c of validCols) {
      const r = getDropRow(board, c);
      board[r][c] = 1;
      const ev = minimax(board, depth - 1, alpha, beta, true);
      board[r][c] = 0;
      minEval = Math.min(minEval, ev);
      beta = Math.min(beta, ev);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

function getAIMove(board: Player[][], difficulty: string): number {
  const depth = difficulty === "easy" ? 2 : difficulty === "medium" ? 4 : 6;
  const validCols = [3, 2, 4, 1, 5, 0, 6].filter(c => board[0][c] === 0);

  if (difficulty === "easy" && Math.random() < 0.25) {
    return validCols[Math.floor(Math.random() * validCols.length)];
  }

  let bestScore = -Infinity;
  let bestCol = validCols[0];
  for (const c of validCols) {
    const r = getDropRow(board, c);
    board[r][c] = 2;
    const score = minimax(board, depth - 1, -Infinity, Infinity, false);
    board[r][c] = 0;
    if (score > bestScore) { bestScore = score; bestCol = c; }
  }
  return bestCol;
}

function Disc({ position, player, isWinning }: { position: [number, number, number]; player: Player; isWinning: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const targetY = useRef(position[1]);
  const currentY = useRef(position[1] + 8);
  useFrame((state, delta) => {
    if (ref.current) {
      currentY.current = THREE.MathUtils.lerp(currentY.current, targetY.current, delta * 8);
      ref.current.position.y = currentY.current;
      if (isWinning) ref.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 4) * 0.05);
    }
  });
  const color = player === 1 ? "#ef4444" : "#fbbf24";
  return (
    <mesh ref={ref} position={position} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.4, 0.4, 0.2, 24]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={isWinning ? 0.5 : 0.15} roughness={0.3} metalness={0.2} />
    </mesh>
  );
}

function BoardFrame() {
  return (<mesh position={[0, 0, -0.15]}><boxGeometry args={[COLS * 1.0 + 0.4, ROWS * 1.0 + 0.4, 0.3]} /><meshStandardMaterial color="#1e1b4b" roughness={0.6} transparent opacity={0.9} /></mesh>);
}

function Scene({ board, onColumnClick, winCells }: { board: Player[][]; onColumnClick: (col: number) => void; winCells: [number, number][] }) {
  const winSet = new Set(winCells.map(([r, c]) => `${r}-${c}`));
  return (
    <>
      <ambientLight intensity={0.4} /><directionalLight position={[5, 10, 8]} intensity={0.7} />
      <pointLight position={[0, 3, 3]} color="#00D9FF" intensity={1} distance={10} />
      <BoardFrame />
      {Array.from({ length: COLS }).map((_, col) => (
        <mesh key={col} position={[(col - 3) * 1.0, 3.5, 0.1]} onClick={() => onColumnClick(col)}>
          <boxGeometry args={[0.9, 0.5, 0.1]} /><meshStandardMaterial color="#8b5cf6" transparent opacity={0.3} />
        </mesh>
      ))}
      {board.map((row, r) => row.map((cell, c) => cell !== 0 ? (<Disc key={`${r}-${c}`} position={[(c - 3) * 1.0, (ROWS - 1 - r) * 1.0 - 2.5, 0]} player={cell} isWinning={winSet.has(`${r}-${c}`)} />) : null))}
      <fog attach="fog" args={["#050210", 8, 20]} />
    </>
  );
}

export default function Connect4({ onBack }: { onBack: () => void }) {
  const [board, setBoard] = useState<Player[][]>(createBoard);
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState<string>("");
  const [winCells, setWinCells] = useState<[number, number][]>([]);
  const [playerScore, setPlayerScore] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [gameKey, setGameKey] = useState(0);
  const [aiThinking, setAiThinking] = useState(false);
  const aiTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  useEffect(() => { mountedRef.current = true; return () => { mountedRef.current = false; if (aiTimeout.current) clearTimeout(aiTimeout.current); }; }, []);

  const settings = useGameSettings([
    { key: "difficulty", label: "AI Difficulty", type: "select", options: [
      { value: "easy", label: "Easy" }, { value: "medium", label: "Medium" }, { value: "hard", label: "Hard" },
    ], defaultValue: "medium" },
  ]);

  const handleColumnClick = useCallback((col: number) => {
    if (!isPlayerTurn || gameOver) return;
    const newBoard = board.map((r) => [...r]);
    const row = getDropRow(newBoard, col);
    if (row < 0) return;
    SFX.place();
    newBoard[row][col] = 1;
    setBoard(newBoard);
    const win = checkWin(newBoard, 1);
    if (win) { setWinCells(win); setWinner("You"); setGameOver(true); setPlayerScore((s) => s + 1); return; }
    if (isFull(newBoard)) { setWinner("Draw"); setGameOver(true); return; }
    setIsPlayerTurn(false);
    setAiThinking(true);
    aiTimeout.current = setTimeout(() => {
      if (!mountedRef.current) return;
      const boardCopy = newBoard.map(r => [...r]);
      const aiCol = getAIMove(boardCopy, settings.values.difficulty as string);
      if (!mountedRef.current) return;
      const aiRow = getDropRow(newBoard, aiCol);
      setAiThinking(false);
      if (aiRow >= 0) {
        newBoard[aiRow][aiCol] = 2;
        SFX.place();
        setBoard([...newBoard.map((r) => [...r])]);
        const aiWin = checkWin(newBoard, 2);
        if (aiWin) { setWinCells(aiWin); setWinner("AI"); setGameOver(true); setAiScore((s) => s + 1); }
        else if (isFull(newBoard)) { setWinner("Draw"); setGameOver(true); }
      }
      setIsPlayerTurn(true);
    }, 100);
  }, [board, isPlayerTurn, gameOver, settings.values.difficulty]);

  const handleRestart = () => { if (aiTimeout.current) clearTimeout(aiTimeout.current); setBoard(createBoard()); setIsPlayerTurn(true); setGameOver(false); setAiThinking(false); setWinner(""); setWinCells([]); setGameKey((k) => k + 1); };

  return (
    <div className="w-full h-screen relative bg-[#050210]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium active:scale-95">Back</button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-red-400 text-sm font-medium">You: {playerScore}</div>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-yellow-400 text-sm font-medium">AI: {aiScore}</div>
        <GameSettings {...settings} compact />
      </div>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">
        {aiThinking ? (
          <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-[#00D9FF] rounded-full animate-pulse" />AI thinking...</span>
        ) : isPlayerTurn ? "Click a column to drop your disc" : ""}
      </div>
      <GameOverModal show={gameOver} title={winner === "You" ? "You Win!" : winner === "AI" ? "AI Wins!" : "Draw!"} isWin={winner === "You"} onRestart={handleRestart} onBack={onBack} />
      <Canvas key={gameKey} camera={{ position: [0, 0, 10], fov: 45 }}><Scene board={board} onColumnClick={handleColumnClick} winCells={winCells} /></Canvas>
    </div>
  );
}
