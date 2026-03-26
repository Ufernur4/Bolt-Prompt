import { useRef, useState, useCallback, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SFX } from "@/lib/sounds";
import GameOverModal from "@/components/GameOverModal";
import GameSettings, { useGameSettings } from "@/components/GameSettings";

type Player = 0 | 1 | 2;
type Board = { player: Player; king: boolean }[][];
const SIZE = 8;

function createBoard(): Board {
  const board: Board = Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => ({ player: 0 as Player, king: false })));
  for (let r = 0; r < 3; r++) for (let c = 0; c < SIZE; c++) if ((r + c) % 2 === 1) board[r][c] = { player: 2, king: false };
  for (let r = 5; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if ((r + c) % 2 === 1) board[r][c] = { player: 1, king: false };
  return board;
}

function getJumpSequences(board: Board, r: number, c: number, player: Player, visited: Set<string> = new Set()): { to: [number, number]; captures: [number, number][] }[] {
  const dirs = board[r][c].king ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : (player === 1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]);
  const sequences: { to: [number, number]; captures: [number, number][] }[] = [];

  for (const [dr, dc] of dirs) {
    const mr = r + dr, mc = c + dc;
    const jr = r + 2 * dr, jc = c + 2 * dc;
    const key = `${mr}-${mc}`;
    if (jr >= 0 && jr < SIZE && jc >= 0 && jc < SIZE &&
        board[mr][mc].player !== 0 && board[mr][mc].player !== player &&
        board[jr][jc].player === 0 && !visited.has(key)) {
      const newVisited = new Set(visited);
      newVisited.add(key);

      const savedJump = { ...board[jr][jc] };
      const savedMid = { ...board[mr][mc] };
      const savedOrig = { ...board[r][c] };
      board[jr][jc] = { ...board[r][c] };
      board[mr][mc] = { player: 0, king: false };
      board[r][c] = { player: 0, king: false };

      if ((player === 1 && jr === 0) || (player === 2 && jr === SIZE - 1)) {
        board[jr][jc].king = true;
      }

      const further = getJumpSequences(board, jr, jc, player, newVisited);

      board[r][c] = savedOrig;
      board[mr][mc] = savedMid;
      board[jr][jc] = savedJump;

      if (further.length > 0) {
        for (const seq of further) {
          sequences.push({ to: seq.to, captures: [[mr, mc], ...seq.captures] });
        }
      } else {
        sequences.push({ to: [jr, jc], captures: [[mr, mc]] });
      }
    }
  }
  return sequences;
}

function getValidMoves(board: Board, player: Player): { from: [number, number]; to: [number, number]; captures: [number, number][] }[] {
  const moves: { from: [number, number]; to: [number, number]; captures: [number, number][] }[] = [];
  const captures: typeof moves = [];
  const dirs = player === 1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
  const kingDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c].player !== player) continue;

      const jumpSeqs = getJumpSequences(board, r, c, player);
      for (const seq of jumpSeqs) {
        captures.push({ from: [r, c], to: seq.to, captures: seq.captures });
      }

      const useDirs = board[r][c].king ? kingDirs : dirs;
      for (const [dr, dc] of useDirs) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc].player === 0) {
          moves.push({ from: [r, c], to: [nr, nc], captures: [] });
        }
      }
    }
  }
  return captures.length > 0 ? captures : moves;
}

function applyMove(board: Board, move: { from: [number, number]; to: [number, number]; captures: [number, number][] }): Board {
  const newBoard = board.map((row) => row.map((cell) => ({ ...cell })));
  const [fr, fc] = move.from; const [tr, tc] = move.to;
  newBoard[tr][tc] = { ...newBoard[fr][fc] }; newBoard[fr][fc] = { player: 0, king: false };
  for (const [cr, cc] of move.captures) newBoard[cr][cc] = { player: 0, king: false };
  if (newBoard[tr][tc].player === 1 && tr === 0) newBoard[tr][tc].king = true;
  if (newBoard[tr][tc].player === 2 && tr === SIZE - 1) newBoard[tr][tc].king = true;
  return newBoard;
}

function evaluateBoard(board: Board): number {
  let score = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const cell = board[r][c];
      if (cell.player === 0) continue;
      let val = cell.king ? 5 : 3;
      if (cell.player === 2) {
        val += r * 0.1;
        if (c === 0 || c === SIZE - 1) val += 0.5;
        if (r === SIZE - 1) val += 1;
        score += val;
      } else {
        val += (SIZE - 1 - r) * 0.1;
        if (c === 0 || c === SIZE - 1) val += 0.5;
        if (r === 0) val += 1;
        score -= val;
      }
    }
  }
  return score;
}

function minimaxCheckers(board: Board, depth: number, alpha: number, beta: number, isMax: boolean): number {
  const p1Moves = getValidMoves(board, 1);
  const p2Moves = getValidMoves(board, 2);
  if (p1Moves.length === 0) return 1000 + depth;
  if (p2Moves.length === 0) return -1000 - depth;
  if (depth === 0) return evaluateBoard(board);

  const moves = isMax ? p2Moves : p1Moves;
  if (isMax) {
    let maxEval = -Infinity;
    for (const move of moves) {
      const nb = applyMove(board, move);
      const ev = minimaxCheckers(nb, depth - 1, alpha, beta, false);
      maxEval = Math.max(maxEval, ev);
      alpha = Math.max(alpha, ev);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      const nb = applyMove(board, move);
      const ev = minimaxCheckers(nb, depth - 1, alpha, beta, true);
      minEval = Math.min(minEval, ev);
      beta = Math.min(beta, ev);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

const DIFFICULTY_DEPTH: Record<string, number> = { easy: 1, medium: 3, hard: 5 };

function getAIMove(board: Board, depth: number): { from: [number, number]; to: [number, number]; captures: [number, number][] } | null {
  const moves = getValidMoves(board, 2);
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];

  let bestScore = -Infinity;
  let bestMove = moves[0];
  for (const move of moves) {
    const nb = applyMove(board, move);
    const score = minimaxCheckers(nb, depth - 1, -Infinity, Infinity, false);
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
      <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
      <span className="text-indigo-300 text-xs font-medium">AI thinking{dots}</span>
    </div>
  );
}

function Piece({ position, player, king, selected, onClick }: { position: [number, number, number]; player: Player; king: boolean; selected: boolean; onClick: () => void }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => { if (ref.current && selected) ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 4) * 0.1; });
  const color = player === 1 ? "#ef4444" : "#1e1b4b";
  return (
    <group>
      <mesh ref={ref} position={position} onClick={onClick} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.38, 0.38, king ? 0.3 : 0.15, 24]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected ? 0.5 : 0.15} roughness={0.3} metalness={0.2} />
      </mesh>
      {king && (<mesh position={[position[0], position[1] + 0.2, position[2]]}><octahedronGeometry args={[0.12, 0]} /><meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.6} /></mesh>)}
    </group>
  );
}

function BoardTile({ row, col, highlight, onClick }: { row: number; col: number; highlight: boolean; onClick: () => void }) {
  const isDark = (row + col) % 2 === 1;
  return (
    <mesh position={[col - 3.5, 0, row - 3.5]} onClick={onClick} receiveShadow>
      <boxGeometry args={[1, 0.1, 1]} />
      <meshStandardMaterial color={highlight ? "#4c1d95" : isDark ? "#2d1b69" : "#ddd6fe"} emissive={highlight ? "#00D9FF" : "#000000"} emissiveIntensity={highlight ? 0.4 : 0} roughness={0.7} />
    </mesh>
  );
}

function Scene({ board, selected, validTargets, onCellClick }: { board: Board; selected: [number, number] | null; validTargets: [number, number][]; onCellClick: (r: number, c: number) => void }) {
  const targetSet = new Set(validTargets.map(([r, c]) => `${r}-${c}`));
  return (
    <>
      <ambientLight intensity={0.4} /><directionalLight position={[5, 10, 5]} intensity={0.7} castShadow />
      <pointLight position={[0, 5, 0]} color="#00D9FF" intensity={1} distance={12} />
      {Array.from({ length: SIZE }).map((_, r) => Array.from({ length: SIZE }).map((_, c) => (
        <BoardTile key={`${r}-${c}`} row={r} col={c} highlight={targetSet.has(`${r}-${c}`) || (selected !== null && selected[0] === r && selected[1] === c)} onClick={() => onCellClick(r, c)} />
      )))}
      {board.map((row, r) => row.map((cell, c) => cell.player !== 0 ? (
        <Piece key={`piece-${r}-${c}`} position={[c - 3.5, 0.15, r - 3.5]} player={cell.player} king={cell.king} selected={selected !== null && selected[0] === r && selected[1] === c} onClick={() => onCellClick(r, c)} />
      ) : null))}
      <fog attach="fog" args={["#050210", 8, 20]} />
    </>
  );
}

export default function Checkers({ onBack }: { onBack: () => void }) {
  const [board, setBoard] = useState<Board>(createBoard);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState("");
  const [playerScore, setPlayerScore] = useState(0);
  const [aiScore, setAiScore] = useState(0);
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

  const validMoves = useCallback(() => getValidMoves(board, 1), [board]);
  const validTargets: [number, number][] = selected ? validMoves().filter((m) => m.from[0] === selected[0] && m.from[1] === selected[1]).map((m) => m.to) : [];
  const checkGameEnd = useCallback((b: Board) => { const p1 = getValidMoves(b, 1); const p2 = getValidMoves(b, 2); if (p1.length === 0) return "AI"; if (p2.length === 0) return "You"; return null; }, []);

  const handleCellClick = useCallback((r: number, c: number) => {
    if (!isPlayerTurn || gameOver) return;
    if (selected) {
      const move = validMoves().find((m) => m.from[0] === selected[0] && m.from[1] === selected[1] && m.to[0] === r && m.to[1] === c);
      if (move) {
        if (move.captures.length > 0) SFX.capture();
        else SFX.move();
        const newBoard = applyMove(board, move);
        setBoard(newBoard); setSelected(null);
        const end = checkGameEnd(newBoard);
        if (end) {
          setWinner(end); setGameOver(true);
          if (end === "You") { setPlayerScore((s) => s + 1); SFX.win(); }
          else { setAiScore((s) => s + 1); SFX.lose(); }
          return;
        }
        setIsPlayerTurn(false);
        setAiThinking(true);
        const depth = DIFFICULTY_DEPTH[settingsData.values.difficulty as string] || 3;
        aiTimeout.current = setTimeout(() => {
          if (!mountedRef.current) return;
          const aiMove = getAIMove(newBoard, depth);
          if (!mountedRef.current) return;
          setAiThinking(false);
          if (aiMove) {
            if (aiMove.captures.length > 0) SFX.capture();
            else SFX.move();
            const aiBoard = applyMove(newBoard, aiMove);
            setBoard(aiBoard);
            const end2 = checkGameEnd(aiBoard);
            if (end2) {
              setWinner(end2); setGameOver(true);
              if (end2 === "You") { setPlayerScore((s) => s + 1); SFX.win(); }
              else { setAiScore((s) => s + 1); SFX.lose(); }
            }
          } else {
            setWinner("You"); setGameOver(true);
            setPlayerScore((s) => s + 1); SFX.win();
          }
          setIsPlayerTurn(true);
        }, 500);
      } else if (board[r][c].player === 1) { SFX.tap(); setSelected([r, c]); }
      else setSelected(null);
    } else if (board[r][c].player === 1) { SFX.tap(); setSelected([r, c]); }
  }, [board, selected, isPlayerTurn, gameOver, validMoves, checkGameEnd, settingsData.values.difficulty]);

  const handleRestart = () => { if (aiTimeout.current) clearTimeout(aiTimeout.current); setBoard(createBoard()); setSelected(null); setIsPlayerTurn(true); setGameOver(false); setAiThinking(false); setWinner(""); setGameKey((k) => k + 1); };

  return (
    <div className="w-full h-screen relative bg-[#050210]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium active:scale-95">Back</button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-red-400 text-sm font-medium">You: {playerScore}</div>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-indigo-300 text-sm font-medium">AI: {aiScore}</div>
        <GameSettings {...settingsData} compact />
      </div>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">
        {aiThinking ? <ThinkingIndicator /> : (isPlayerTurn ? (selected ? "Tap a highlighted square to move" : "Tap a red piece to select") : "")}
      </div>
      <GameOverModal show={gameOver} title={winner === "You" ? "You Win!" : "AI Wins!"} isWin={winner === "You"} onRestart={handleRestart} onBack={onBack} />
      <Canvas key={gameKey} camera={{ position: [0, 8, 6], fov: 45 }}>
        <Scene board={board} selected={selected} validTargets={validTargets} onCellClick={handleCellClick} />
      </Canvas>
    </div>
  );
}
