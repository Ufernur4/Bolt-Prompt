import { useRef, useState, useCallback } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Player = 0 | 1 | 2;
type Board = { player: Player; king: boolean }[][];

const SIZE = 8;

function createBoard(): Board {
  const board: Board = Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => ({ player: 0 as Player, king: false }))
  );
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < SIZE; c++)
      if ((r + c) % 2 === 1) board[r][c] = { player: 2, king: false };
  for (let r = 5; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++)
      if ((r + c) % 2 === 1) board[r][c] = { player: 1, king: false };
  return board;
}

function getValidMoves(board: Board, player: Player): { from: [number, number]; to: [number, number]; captures: [number, number][] }[] {
  const moves: { from: [number, number]; to: [number, number]; captures: [number, number][] }[] = [];
  const captures: typeof moves = [];
  const dirs = player === 1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
  const kingDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c].player !== player) continue;
      const useDirs = board[r][c].king ? kingDirs : dirs;
      for (const [dr, dc] of useDirs) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
          if (board[nr][nc].player === 0) {
            moves.push({ from: [r, c], to: [nr, nc], captures: [] });
          } else if (board[nr][nc].player !== player) {
            const jr = nr + dr, jc = nc + dc;
            if (jr >= 0 && jr < SIZE && jc >= 0 && jc < SIZE && board[jr][jc].player === 0) {
              captures.push({ from: [r, c], to: [jr, jc], captures: [[nr, nc]] });
            }
          }
        }
      }
    }
  }
  return captures.length > 0 ? captures : moves;
}

function applyMove(board: Board, move: { from: [number, number]; to: [number, number]; captures: [number, number][] }): Board {
  const newBoard = board.map((row) => row.map((cell) => ({ ...cell })));
  const [fr, fc] = move.from;
  const [tr, tc] = move.to;
  newBoard[tr][tc] = { ...newBoard[fr][fc] };
  newBoard[fr][fc] = { player: 0, king: false };
  for (const [cr, cc] of move.captures) {
    newBoard[cr][cc] = { player: 0, king: false };
  }
  if (newBoard[tr][tc].player === 1 && tr === 0) newBoard[tr][tc].king = true;
  if (newBoard[tr][tc].player === 2 && tr === SIZE - 1) newBoard[tr][tc].king = true;
  return newBoard;
}

function getAIMove(board: Board): { from: [number, number]; to: [number, number]; captures: [number, number][] } | null {
  const moves = getValidMoves(board, 2);
  if (moves.length === 0) return null;
  const captures = moves.filter((m) => m.captures.length > 0);
  if (captures.length > 0) return captures[Math.floor(Math.random() * captures.length)];
  return moves[Math.floor(Math.random() * moves.length)];
}

function Piece({ position, player, king, selected, onClick }: {
  position: [number, number, number]; player: Player; king: boolean; selected: boolean; onClick: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (ref.current && selected) {
      ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 4) * 0.1;
    }
  });
  const color = player === 1 ? "#ef4444" : "#1e1b4b";
  return (
    <group>
      <mesh ref={ref} position={position} onClick={onClick} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.38, 0.38, king ? 0.3 : 0.15, 24]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={selected ? 0.5 : 0.15}
          roughness={0.3}
          metalness={0.2}
        />
      </mesh>
      {king && (
        <mesh position={[position[0], position[1] + 0.2, position[2]]}>
          <octahedronGeometry args={[0.12, 0]} />
          <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.6} />
        </mesh>
      )}
    </group>
  );
}

function BoardTile({ row, col, highlight, onClick }: {
  row: number; col: number; highlight: boolean; onClick: () => void;
}) {
  const isDark = (row + col) % 2 === 1;
  return (
    <mesh position={[col - 3.5, 0, row - 3.5]} onClick={onClick} receiveShadow>
      <boxGeometry args={[1, 0.1, 1]} />
      <meshStandardMaterial
        color={highlight ? "#4c1d95" : isDark ? "#2d1b69" : "#ddd6fe"}
        emissive={highlight ? "#8b5cf6" : "#000000"}
        emissiveIntensity={highlight ? 0.4 : 0}
        roughness={0.7}
      />
    </mesh>
  );
}

function Scene({ board, selected, validTargets, onCellClick }: {
  board: Board; selected: [number, number] | null; validTargets: [number, number][]; onCellClick: (r: number, c: number) => void;
}) {
  const targetSet = new Set(validTargets.map(([r, c]) => `${r}-${c}`));

  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 10, 5]} intensity={0.7} castShadow />
      <pointLight position={[0, 5, 0]} color="#8b5cf6" intensity={1} distance={12} />
      {Array.from({ length: SIZE }).map((_, r) =>
        Array.from({ length: SIZE }).map((_, c) => (
          <BoardTile
            key={`${r}-${c}`}
            row={r}
            col={c}
            highlight={targetSet.has(`${r}-${c}`) || (selected !== null && selected[0] === r && selected[1] === c)}
            onClick={() => onCellClick(r, c)}
          />
        ))
      )}
      {board.map((row, r) =>
        row.map((cell, c) =>
          cell.player !== 0 ? (
            <Piece
              key={`piece-${r}-${c}`}
              position={[c - 3.5, 0.15, r - 3.5]}
              player={cell.player}
              king={cell.king}
              selected={selected !== null && selected[0] === r && selected[1] === c}
              onClick={() => onCellClick(r, c)}
            />
          ) : null
        )
      )}
      <fog attach="fog" args={["#0a0520", 8, 20]} />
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

  const validMoves = useCallback(() => getValidMoves(board, 1), [board]);

  const validTargets: [number, number][] = selected
    ? validMoves()
        .filter((m) => m.from[0] === selected[0] && m.from[1] === selected[1])
        .map((m) => m.to)
    : [];

  const checkGameEnd = useCallback((b: Board) => {
    const p1Moves = getValidMoves(b, 1);
    const p2Moves = getValidMoves(b, 2);
    if (p1Moves.length === 0) return "AI";
    if (p2Moves.length === 0) return "You";
    return null;
  }, []);

  const handleCellClick = useCallback(
    (r: number, c: number) => {
      if (!isPlayerTurn || gameOver) return;

      if (selected) {
        const move = validMoves().find(
          (m) => m.from[0] === selected[0] && m.from[1] === selected[1] && m.to[0] === r && m.to[1] === c
        );
        if (move) {
          const newBoard = applyMove(board, move);
          setBoard(newBoard);
          setSelected(null);

          const end = checkGameEnd(newBoard);
          if (end) { setWinner(end); setGameOver(true); if (end === "You") setPlayerScore((s) => s + 1); else setAiScore((s) => s + 1); return; }

          setIsPlayerTurn(false);
          setTimeout(() => {
            const aiMove = getAIMove(newBoard);
            if (aiMove) {
              const aiBoard = applyMove(newBoard, aiMove);
              setBoard(aiBoard);
              const end2 = checkGameEnd(aiBoard);
              if (end2) { setWinner(end2); setGameOver(true); if (end2 === "You") setPlayerScore((s) => s + 1); else setAiScore((s) => s + 1); }
            } else { setWinner("You"); setGameOver(true); setPlayerScore((s) => s + 1); }
            setIsPlayerTurn(true);
          }, 500);
        } else if (board[r][c].player === 1) {
          setSelected([r, c]);
        } else {
          setSelected(null);
        }
      } else if (board[r][c].player === 1) {
        setSelected([r, c]);
      }
    },
    [board, selected, isPlayerTurn, gameOver, validMoves, checkGameEnd]
  );

  const handleRestart = () => { setBoard(createBoard()); setSelected(null); setIsPlayerTurn(true); setGameOver(false); setWinner(""); setGameKey((k) => k + 1); };

  return (
    <div className="w-full h-screen relative bg-[#0a0520]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium">Back</button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-red-400 text-sm font-medium">You: {playerScore}</div>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-indigo-300 text-sm font-medium">AI: {aiScore}</div>
      </div>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">
        {isPlayerTurn ? (selected ? "Tap a highlighted square to move" : "Tap a red piece to select") : "AI thinking..."}
      </div>
      {gameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="text-center p-8 bg-[#1a0a3e]/90 backdrop-blur-xl rounded-2xl border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-2">{winner === "You" ? "You Win!" : "AI Wins!"}</h2>
            <div className="flex gap-3 justify-center mt-6">
              <button onClick={handleRestart} className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 rounded-lg text-white font-medium transition-colors">Play Again</button>
              <button onClick={onBack} className="px-6 py-2.5 bg-white/10 hover:bg-white/20 rounded-lg text-white font-medium transition-colors">Back to Lobby</button>
            </div>
          </div>
        </div>
      )}
      <Canvas key={gameKey} camera={{ position: [0, 8, 6], fov: 45 }}>
        <Scene board={board} selected={selected} validTargets={validTargets} onCellClick={handleCellClick} />
      </Canvas>
    </div>
  );
}
