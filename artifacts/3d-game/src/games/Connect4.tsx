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
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) return r;
  }
  return -1;
}

function countThreats(board: Player[][], player: Player): number {
  let threats = 0;
  const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      for (const [dr, dc] of directions) {
        let count = 0;
        let empty = 0;
        for (let i = 0; i < 4; i++) {
          const nr = r + dr * i;
          const nc = c + dc * i;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) { count = -1; break; }
          if (board[nr][nc] === player) count++;
          else if (board[nr][nc] === 0) empty++;
          else { count = -1; break; }
        }
        if (count === 3 && empty === 1) threats++;
        if (count === 2 && empty === 2) threats += 0.3;
      }
    }
  }
  return threats;
}

function evaluateBoard(board: Player[][]): number {
  const CENTER_WEIGHT = [0, 1, 2, 3, 2, 1, 0];
  let score = 0;

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] === 2) score += CENTER_WEIGHT[c];
      else if (board[r][c] === 1) score -= CENTER_WEIGHT[c];
    }
  }

  score += countThreats(board, 2) * 5;
  score -= countThreats(board, 1) * 5;

  return score;
}

function minimaxC4(board: Player[][], depth: number, alpha: number, beta: number, isMax: boolean): number {
  const win2 = checkWin(board, 2);
  if (win2) return 10000 + depth;
  const win1 = checkWin(board, 1);
  if (win1) return -10000 - depth;

  if (depth === 0) return evaluateBoard(board);

  const available: number[] = [];
  for (let c = 0; c < COLS; c++) if (board[0][c] === 0) available.push(c);
  if (available.length === 0) return 0;

  available.sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3));

  if (isMax) {
    let maxEval = -Infinity;
    for (const col of available) {
      const row = getDropRow(board, col);
      board[row][col] = 2;
      const ev = minimaxC4(board, depth - 1, alpha, beta, false);
      board[row][col] = 0;
      maxEval = Math.max(maxEval, ev);
      alpha = Math.max(alpha, ev);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const col of available) {
      const row = getDropRow(board, col);
      board[row][col] = 1;
      const ev = minimaxC4(board, depth - 1, alpha, beta, true);
      board[row][col] = 0;
      minEval = Math.min(minEval, ev);
      beta = Math.min(beta, ev);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

const DIFFICULTY_DEPTH_C4: Record<string, number> = { easy: 2, medium: 4, hard: 6 };

function getAIMove(board: Player[][], depth: number): number {
  for (let c = 0; c < COLS; c++) {
    const r = getDropRow(board, c);
    if (r >= 0) {
      board[r][c] = 2;
      if (checkWin(board, 2)) { board[r][c] = 0; return c; }
      board[r][c] = 0;
    }
  }
  for (let c = 0; c < COLS; c++) {
    const r = getDropRow(board, c);
    if (r >= 0) {
      board[r][c] = 1;
      if (checkWin(board, 1)) { board[r][c] = 0; return c; }
      board[r][c] = 0;
    }
  }

  const available: number[] = [];
  for (let c = 0; c < COLS; c++) if (board[0][c] === 0) available.push(c);
  if (available.length === 0) return -1;

  let bestScore = -Infinity;
  let bestCol = available[0];
  for (const col of available) {
    const row = getDropRow(board, col);
    board[row][col] = 2;
    const score = minimaxC4(board, depth - 1, -Infinity, Infinity, false);
    board[row][col] = 0;
    if (score > bestScore) {
      bestScore = score;
      bestCol = col;
    }
  }
  return bestCol;
}


function isFull(board: Player[][]): boolean { return board[0].every(c => c !== 0); }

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

function ThinkingIndicator() {
  const [dots, setDots] = useState("");
  useEffect(() => {
    const interval = setInterval(() => setDots(d => d.length >= 3 ? "" : d + "."), 400);
    return () => clearInterval(interval);
  }, []);
  return (
    <div className="flex items-center gap-2">
      <div className="w-4 h-4 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin" />
      <span className="text-yellow-300 text-xs font-medium">AI thinking{dots}</span>
    </div>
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
    const depth = DIFFICULTY_DEPTH_C4[settings.values.difficulty as string] || 4;
    aiTimeout.current = setTimeout(() => {
      if (!mountedRef.current) return;
      const boardCopy = newBoard.map(r => [...r]);
      const aiCol = getAIMove(boardCopy, depth);
      if (!mountedRef.current) return;

      setAiThinking(false);

      if (aiCol < 0) {
        setWinner("Draw");
        setGameOver(true);
        return;
      }

      const aiRow = getDropRow(newBoard, aiCol);
      if (aiRow >= 0) {
        newBoard[aiRow][aiCol] = 2;
        SFX.place();
        setBoard([...newBoard.map((r) => [...r])]);
        const aiWin = checkWin(newBoard, 2);
        if (aiWin) {
          setWinCells(aiWin);
          setWinner("AI");
          setGameOver(true);
          setAiScore((s) => s + 1);
        } else if (isFull(newBoard)) {
          setWinner("Draw");
          setGameOver(true);
        }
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
        {aiThinking ? <ThinkingIndicator /> : (isPlayerTurn ? "Click a column to drop your disc" : "")}

      </div>
      <GameOverModal show={gameOver} title={winner === "You" ? "You Win!" : winner === "AI" ? "AI Wins!" : "Draw!"} isWin={winner === "You"} onRestart={handleRestart} onBack={onBack} />
      <Canvas key={gameKey} camera={{ position: [0, 0, 10], fov: 45 }}>
        <Scene board={board} onColumnClick={handleColumnClick} winCells={winCells} />
      </Canvas>
    </div>
  );
}
