import { useRef, useState, useCallback } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Player = 0 | 1 | 2;
const ROWS = 6;
const COLS = 7;

function createBoard(): Player[][] {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function checkWin(board: Player[][], player: Player): [number, number][] | null {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
      for (const [dr, dc] of directions) {
        const cells: [number, number][] = [];
        let ok = true;
        for (let i = 0; i < 4; i++) {
          const nr = r + dr * i;
          const nc = c + dc * i;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || board[nr][nc] !== player) {
            ok = false;
            break;
          }
          cells.push([nr, nc]);
        }
        if (ok) return cells;
      }
    }
  }
  return null;
}

function getAIMove(board: Player[][]): number {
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
  if (board[ROWS - 1][3] === 0) return 3;
  const available = [];
  for (let c = 0; c < COLS; c++) {
    if (board[0][c] === 0) available.push(c);
  }
  const center = available.sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3));
  return center[Math.floor(Math.random() * Math.min(3, center.length))];
}

function getDropRow(board: Player[][], col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) return r;
  }
  return -1;
}

function Disc({ position, player, isWinning }: { position: [number, number, number]; player: Player; isWinning: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const targetY = useRef(position[1]);
  const currentY = useRef(position[1] + 8);

  useFrame((state, delta) => {
    if (ref.current) {
      currentY.current = THREE.MathUtils.lerp(currentY.current, targetY.current, delta * 8);
      ref.current.position.y = currentY.current;
      if (isWinning) {
        ref.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 4) * 0.05);
      }
    }
  });

  const color = player === 1 ? "#ef4444" : "#fbbf24";

  return (
    <mesh ref={ref} position={position} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.4, 0.4, 0.2, 24]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={isWinning ? 0.5 : 0.15}
        roughness={0.3}
        metalness={0.2}
      />
    </mesh>
  );
}

function BoardFrame() {
  return (
    <mesh position={[0, 0, -0.15]}>
      <boxGeometry args={[COLS * 1.0 + 0.4, ROWS * 1.0 + 0.4, 0.3]} />
      <meshStandardMaterial color="#1e1b4b" roughness={0.6} transparent opacity={0.9} />
    </mesh>
  );
}

function Scene({
  board,
  onColumnClick,
  winCells,
}: {
  board: Player[][];
  onColumnClick: (col: number) => void;
  winCells: [number, number][];
}) {
  const winSet = new Set(winCells.map(([r, c]) => `${r}-${c}`));

  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 10, 8]} intensity={0.7} />
      <pointLight position={[0, 3, 3]} color="#8b5cf6" intensity={1} distance={10} />
      <BoardFrame />
      {Array.from({ length: COLS }).map((_, col) => (
        <mesh
          key={col}
          position={[(col - 3) * 1.0, 3.5, 0.1]}
          onClick={() => onColumnClick(col)}
        >
          <boxGeometry args={[0.9, 0.5, 0.1]} />
          <meshStandardMaterial color="#8b5cf6" transparent opacity={0.3} />
        </mesh>
      ))}
      {board.map((row, r) =>
        row.map((cell, c) =>
          cell !== 0 ? (
            <Disc
              key={`${r}-${c}`}
              position={[(c - 3) * 1.0, (ROWS - 1 - r) * 1.0 - 2.5, 0]}
              player={cell}
              isWinning={winSet.has(`${r}-${c}`)}
            />
          ) : null
        )
      )}
      <fog attach="fog" args={["#0a0520", 8, 20]} />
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

  const handleColumnClick = useCallback(
    (col: number) => {
      if (!isPlayerTurn || gameOver) return;
      const newBoard = board.map((r) => [...r]);
      const row = getDropRow(newBoard, col);
      if (row < 0) return;

      newBoard[row][col] = 1;
      setBoard(newBoard);

      const win = checkWin(newBoard, 1);
      if (win) {
        setWinCells(win);
        setWinner("You");
        setGameOver(true);
        setPlayerScore((s) => s + 1);
        return;
      }

      if (newBoard.every((r) => r.every((c) => c !== 0))) {
        setWinner("Draw");
        setGameOver(true);
        return;
      }

      setIsPlayerTurn(false);
      setTimeout(() => {
        const aiCol = getAIMove(newBoard.map((r) => [...r]));
        const aiRow = getDropRow(newBoard, aiCol);
        if (aiRow >= 0) {
          newBoard[aiRow][aiCol] = 2;
          setBoard([...newBoard.map((r) => [...r])]);
          const aiWin = checkWin(newBoard, 2);
          if (aiWin) {
            setWinCells(aiWin);
            setWinner("AI");
            setGameOver(true);
            setAiScore((s) => s + 1);
          } else if (newBoard.every((r) => r.every((c) => c !== 0))) {
            setWinner("Draw");
            setGameOver(true);
          }
        }
        setIsPlayerTurn(true);
      }, 500);
    },
    [board, isPlayerTurn, gameOver]
  );

  const handleRestart = () => {
    setBoard(createBoard());
    setIsPlayerTurn(true);
    setGameOver(false);
    setWinner("");
    setWinCells([]);
    setGameKey((k) => k + 1);
  };

  return (
    <div className="w-full h-screen relative bg-[#0a0520]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium">
          Back
        </button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-red-400 text-sm font-medium">
          You: {playerScore}
        </div>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-yellow-400 text-sm font-medium">
          AI: {aiScore}
        </div>
      </div>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">
        {isPlayerTurn ? "Click a column to drop your disc" : "AI thinking..."}
      </div>
      {gameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="text-center p-8 bg-card/90 backdrop-blur-xl rounded-2xl border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-2">
              {winner === "You" ? "You Win!" : winner === "AI" ? "AI Wins!" : "Draw!"}
            </h2>
            <div className="flex gap-3 justify-center mt-6">
              <button onClick={handleRestart} className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 rounded-lg text-white font-medium transition-colors">
                Play Again
              </button>
              <button onClick={onBack} className="px-6 py-2.5 bg-white/10 hover:bg-white/20 rounded-lg text-white font-medium transition-colors">
                Back to Lobby
              </button>
            </div>
          </div>
        </div>
      )}
      <Canvas key={gameKey} camera={{ position: [0, 0, 10], fov: 45 }}>
        <Scene board={board} onColumnClick={handleColumnClick} winCells={winCells} />
      </Canvas>
    </div>
  );
}
