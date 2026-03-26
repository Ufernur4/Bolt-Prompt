import { useRef, useState, useCallback, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Cell = 0 | 1 | 2;
type Board = Cell[][];
const SIZE = 8;
const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];

function createBoard(): Board {
  const b: Board = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  b[3][3] = 2; b[3][4] = 1; b[4][3] = 1; b[4][4] = 2;
  return b;
}

function getFlips(board: Board, r: number, c: number, player: Cell): [number, number][] {
  if (board[r][c] !== 0) return [];
  const opp: Cell = player === 1 ? 2 : 1;
  const flips: [number, number][] = [];
  for (const [dr, dc] of DIRS) {
    const line: [number, number][] = [];
    let nr = r + dr, nc = c + dc;
    while (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === opp) {
      line.push([nr, nc]); nr += dr; nc += dc;
    }
    if (line.length > 0 && nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === player) {
      flips.push(...line);
    }
  }
  return flips;
}

function getValidMoves(board: Board, player: Cell): { r: number; c: number; flips: [number, number][] }[] {
  const moves: { r: number; c: number; flips: [number, number][] }[] = [];
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++) {
      const flips = getFlips(board, r, c, player);
      if (flips.length > 0) moves.push({ r, c, flips });
    }
  return moves;
}

function applyMove(board: Board, r: number, c: number, player: Cell, flips: [number, number][]): Board {
  const nb = board.map((row) => [...row]);
  nb[r][c] = player;
  for (const [fr, fc] of flips) nb[fr][fc] = player;
  return nb;
}

function getAIMove(board: Board): { r: number; c: number; flips: [number, number][] } | null {
  const moves = getValidMoves(board, 2);
  if (moves.length === 0) return null;
  const corners = moves.filter((m) => (m.r === 0 || m.r === 7) && (m.c === 0 || m.c === 7));
  if (corners.length > 0) return corners[0];
  const edges = moves.filter((m) => m.r === 0 || m.r === 7 || m.c === 0 || m.c === 7);
  if (edges.length > 0) return edges.sort((a, b) => b.flips.length - a.flips.length)[0];
  return moves.sort((a, b) => b.flips.length - a.flips.length)[0];
}

function countPieces(board: Board): { p1: number; p2: number } {
  let p1 = 0, p2 = 0;
  for (const row of board) for (const cell of row) { if (cell === 1) p1++; if (cell === 2) p2++; }
  return { p1, p2 };
}

function Disc({ position, player, isNew }: { position: [number, number, number]; player: Cell; isNew: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const scale = useRef(isNew ? 0 : 1);
  useFrame((_, delta) => {
    if (ref.current) {
      scale.current = Math.min(scale.current + delta * 6, 1);
      ref.current.scale.setScalar(scale.current);
    }
  });
  const color = player === 1 ? "#10b981" : "#6366f1";
  return (
    <mesh ref={ref} position={position} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.4, 0.4, 0.12, 24]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.2} roughness={0.3} metalness={0.3} />
    </mesh>
  );
}

function BoardTile({ row, col, highlight, onClick }: { row: number; col: number; highlight: boolean; onClick: () => void }) {
  return (
    <mesh position={[col - 3.5, 0, row - 3.5]} onClick={onClick} receiveShadow>
      <boxGeometry args={[0.95, 0.08, 0.95]} />
      <meshStandardMaterial
        color={highlight ? "#065f46" : "#064e3b"}
        emissive={highlight ? "#10b981" : "#000000"}
        emissiveIntensity={highlight ? 0.3 : 0}
        roughness={0.8}
      />
    </mesh>
  );
}

function Scene({ board, validMoves, onCellClick }: { board: Board; validMoves: Set<string>; onCellClick: (r: number, c: number) => void }) {
  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 10, 5]} intensity={0.7} castShadow />
      <pointLight position={[0, 4, 0]} color="#10b981" intensity={1} distance={10} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}><planeGeometry args={[10, 10]} /><meshStandardMaterial color="#022c22" /></mesh>
      {Array.from({ length: SIZE }).map((_, r) =>
        Array.from({ length: SIZE }).map((_, c) => (
          <BoardTile key={`${r}-${c}`} row={r} col={c} highlight={validMoves.has(`${r}-${c}`)} onClick={() => onCellClick(r, c)} />
        ))
      )}
      {board.map((row, r) =>
        row.map((cell, c) =>
          cell !== 0 ? <Disc key={`d-${r}-${c}-${cell}`} position={[c - 3.5, 0.1, r - 3.5]} player={cell} isNew={false} /> : null
        )
      )}
      <fog attach="fog" args={["#0a0520", 8, 20]} />
    </>
  );
}

export default function Reversi({ onBack }: { onBack: () => void }) {
  const [board, setBoard] = useState<Board>(createBoard);
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [gameOver, setGameOver] = useState(false);
  const [gameKey, setGameKey] = useState(0);

  const { p1, p2 } = countPieces(board);
  const playerMoves = useMemo(() => getValidMoves(board, 1), [board]);
  const validSet = new Set(playerMoves.map((m) => `${m.r}-${m.c}`));

  const checkEnd = useCallback((b: Board) => {
    return getValidMoves(b, 1).length === 0 && getValidMoves(b, 2).length === 0;
  }, []);

  const handleCellClick = useCallback(
    (r: number, c: number) => {
      if (!isPlayerTurn || gameOver) return;
      const move = playerMoves.find((m) => m.r === r && m.c === c);
      if (!move) return;

      const newBoard = applyMove(board, r, c, 1, move.flips);
      setBoard(newBoard);

      if (checkEnd(newBoard)) { setGameOver(true); return; }

      setIsPlayerTurn(false);
      setTimeout(() => {
        let currentBoard = newBoard;
        const aiMove = getAIMove(currentBoard);
        if (aiMove) {
          currentBoard = applyMove(currentBoard, aiMove.r, aiMove.c, 2, aiMove.flips);
          setBoard(currentBoard);
        }
        if (checkEnd(currentBoard)) { setGameOver(true); return; }
        if (getValidMoves(currentBoard, 1).length === 0) {
          const ai2 = getAIMove(currentBoard);
          if (ai2) {
            currentBoard = applyMove(currentBoard, ai2.r, ai2.c, 2, ai2.flips);
            setBoard(currentBoard);
            if (checkEnd(currentBoard)) { setGameOver(true); return; }
          }
        }
        setIsPlayerTurn(true);
      }, 600);
    },
    [board, isPlayerTurn, gameOver, playerMoves, checkEnd]
  );

  const handleRestart = () => { setBoard(createBoard()); setIsPlayerTurn(true); setGameOver(false); setGameKey((k) => k + 1); };
  const winner = p1 > p2 ? "You" : p2 > p1 ? "AI" : "Draw";

  return (
    <div className="w-full h-screen relative bg-[#0a0520]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium">Back</button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-emerald-400 text-sm font-medium">You: {p1}</div>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-indigo-400 text-sm font-medium">AI: {p2}</div>
      </div>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">
        {isPlayerTurn ? `Your turn · ${playerMoves.length} moves available` : "AI thinking..."}
      </div>
      {gameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="text-center p-8 bg-[#1a0a3e]/90 backdrop-blur-xl rounded-2xl border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-2">{winner === "You" ? "You Win!" : winner === "AI" ? "AI Wins!" : "Draw!"}</h2>
            <p className="text-white/50 mb-1">Final: {p1} - {p2}</p>
            <div className="flex gap-3 justify-center mt-6">
              <button onClick={handleRestart} className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 rounded-lg text-white font-medium transition-colors">Play Again</button>
              <button onClick={onBack} className="px-6 py-2.5 bg-white/10 hover:bg-white/20 rounded-lg text-white font-medium transition-colors">Back to Lobby</button>
            </div>
          </div>
        </div>
      )}
      <Canvas key={gameKey} camera={{ position: [0, 8, 5], fov: 45 }}>
        <Scene board={board} validMoves={isPlayerTurn ? validSet : new Set()} onCellClick={handleCellClick} />
      </Canvas>
    </div>
  );
}
