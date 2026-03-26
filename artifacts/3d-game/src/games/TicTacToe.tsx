import { useRef, useState, useCallback, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

type CellValue = "" | "X" | "O";
type Board = CellValue[];

const WINNING_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function checkWinner(board: Board): CellValue {
  for (const [a, b, c] of WINNING_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return "";
}

function minimax(board: Board, isMax: boolean): number {
  const w = checkWinner(board);
  if (w === "O") return 1;
  if (w === "X") return -1;
  if (board.every((c) => c !== "")) return 0;
  let best = isMax ? -Infinity : Infinity;
  for (let i = 0; i < 9; i++) {
    if (board[i] === "") {
      board[i] = isMax ? "O" : "X";
      const score = minimax(board, !isMax);
      board[i] = "";
      best = isMax ? Math.max(best, score) : Math.min(best, score);
    }
  }
  return best;
}

function getAIMove(board: Board, difficulty: string): number {
  const empty = board.map((v, i) => (v === "" ? i : -1)).filter((i) => i >= 0);
  if (empty.length === 0) return -1;

  if (difficulty === "easy") {
    if (Math.random() < 0.6) return empty[Math.floor(Math.random() * empty.length)];
  } else if (difficulty === "medium") {
    if (Math.random() < 0.3) return empty[Math.floor(Math.random() * empty.length)];
  }

  let bestScore = -Infinity;
  let bestMove = empty[0];
  for (const i of empty) {
    board[i] = "O";
    const score = minimax(board, false);
    board[i] = "";
    if (score > bestScore) {
      bestScore = score;
      bestMove = i;
    }
  }
  return bestMove;
}

function XMark({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  const scale = useRef(0);

  useFrame((_, delta) => {
    if (ref.current) {
      scale.current = Math.min(scale.current + delta * 5, 1);
      ref.current.scale.setScalar(scale.current);
    }
  });

  return (
    <group ref={ref} position={position}>
      <mesh rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.08, 0.7, 0.08]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.3} />
      </mesh>
      <mesh rotation={[0, 0, -Math.PI / 4]}>
        <boxGeometry args={[0.08, 0.7, 0.08]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.3} />
      </mesh>
    </group>
  );
}

function OMark({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Mesh>(null);
  const scale = useRef(0);

  useFrame((_, delta) => {
    if (ref.current) {
      scale.current = Math.min(scale.current + delta * 5, 1);
      ref.current.scale.setScalar(scale.current);
    }
  });

  return (
    <mesh ref={ref} position={position}>
      <torusGeometry args={[0.25, 0.05, 16, 32]} />
      <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={0.3} />
    </mesh>
  );
}

function Cell({
  index,
  value,
  onClick,
  isWinning,
}: {
  index: number;
  value: CellValue;
  onClick: () => void;
  isWinning: boolean;
}) {
  const row = Math.floor(index / 3);
  const col = index % 3;
  const x = (col - 1) * 1.2;
  const z = (row - 1) * 1.2;

  return (
    <group>
      <mesh position={[x, 0, z]} onClick={onClick}>
        <boxGeometry args={[1.1, 0.1, 1.1]} />
        <meshStandardMaterial
          color={isWinning ? "#1e1b4b" : "#1a0a3e"}
          emissive={isWinning ? "#8b5cf6" : "#000000"}
          emissiveIntensity={isWinning ? 0.3 : 0}
        />
      </mesh>
      {value === "X" && <XMark position={[x, 0.15, z]} />}
      {value === "O" && <OMark position={[x, 0.15, z]} />}
    </group>
  );
}

function GridLines() {
  const mat = <meshStandardMaterial color="#2d1b69" />;
  return (
    <group>
      <mesh position={[-0.6, 0.06, 0]}><boxGeometry args={[0.04, 0.08, 3.5]} />{mat}</mesh>
      <mesh position={[0.6, 0.06, 0]}><boxGeometry args={[0.04, 0.08, 3.5]} />{mat}</mesh>
      <mesh position={[0, 0.06, -0.6]}><boxGeometry args={[3.5, 0.08, 0.04]} />{mat}</mesh>
      <mesh position={[0, 0.06, 0.6]}><boxGeometry args={[3.5, 0.08, 0.04]} />{mat}</mesh>
    </group>
  );
}

function Scene({
  board,
  onCellClick,
  winningLine,
}: {
  board: Board;
  onCellClick: (i: number) => void;
  winningLine: number[];
}) {
  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 10, 5]} intensity={0.7} />
      <pointLight position={[0, 3, 0]} color="#8b5cf6" intensity={1} distance={8} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]}>
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial color="#0f0524" />
      </mesh>
      <GridLines />
      {board.map((val, i) => (
        <Cell
          key={i}
          index={i}
          value={val}
          onClick={() => onCellClick(i)}
          isWinning={winningLine.includes(i)}
        />
      ))}
      <fog attach="fog" args={["#0a0520", 5, 15]} />
    </>
  );
}

export default function TicTacToe({ onBack }: { onBack: () => void }) {
  const [board, setBoard] = useState<Board>(Array(9).fill(""));
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [difficulty, setDifficulty] = useState("medium");
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState<CellValue>("");
  const [winningLine, setWinningLine] = useState<number[]>([]);
  const [playerScore, setPlayerScore] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [gameKey, setGameKey] = useState(0);

  const findWinningLine = useCallback((b: Board): number[] => {
    for (const line of WINNING_LINES) {
      const [a, b2, c] = line;
      if (b[a] && b[a] === b[b2] && b[a] === b[c]) return line;
    }
    return [];
  }, []);

  const handleCellClick = useCallback(
    (index: number) => {
      if (!isPlayerTurn || board[index] !== "" || gameOver) return;
      const newBoard = [...board];
      newBoard[index] = "X";

      const w = checkWinner(newBoard);
      if (w) {
        setBoard(newBoard);
        setWinner(w);
        setWinningLine(findWinningLine(newBoard));
        setGameOver(true);
        if (w === "X") setPlayerScore((s) => s + 1);
        return;
      }

      if (newBoard.every((c) => c !== "")) {
        setBoard(newBoard);
        setGameOver(true);
        return;
      }

      setBoard(newBoard);
      setIsPlayerTurn(false);

      setTimeout(() => {
        const aiMove = getAIMove([...newBoard], difficulty);
        if (aiMove >= 0) {
          newBoard[aiMove] = "O";
          setBoard([...newBoard]);
          const w2 = checkWinner(newBoard);
          if (w2) {
            setWinner(w2);
            setWinningLine(findWinningLine(newBoard));
            setGameOver(true);
            if (w2 === "O") setAiScore((s) => s + 1);
          } else if (newBoard.every((c) => c !== "")) {
            setGameOver(true);
          }
        }
        setIsPlayerTurn(true);
      }, 400);
    },
    [board, isPlayerTurn, gameOver, difficulty, findWinningLine]
  );

  const handleRestart = () => {
    setBoard(Array(9).fill(""));
    setIsPlayerTurn(true);
    setGameOver(false);
    setWinner("");
    setWinningLine([]);
    setGameKey((k) => k + 1);
  };

  return (
    <div className="w-full h-screen relative bg-[#0a0520]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium">
          Back
        </button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">
          You: {playerScore}
        </div>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">
          AI: {aiScore}
        </div>
      </div>
      <div className="absolute top-4 right-4 z-10 flex gap-2">
        {["easy", "medium", "hard"].map((d) => (
          <button
            key={d}
            onClick={() => { setDifficulty(d); handleRestart(); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              difficulty === d ? "bg-purple-600 text-white" : "bg-white/10 text-white/60 hover:bg-white/20"
            }`}
          >
            {d.charAt(0).toUpperCase() + d.slice(1)}
          </button>
        ))}
      </div>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">
        {isPlayerTurn ? "Your turn (X)" : "AI thinking..."}
      </div>
      {gameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="text-center p-8 bg-card/90 backdrop-blur-xl rounded-2xl border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-2">
              {winner === "X" ? "You Win!" : winner === "O" ? "AI Wins!" : "Draw!"}
            </h2>
            <p className="text-white/50 mb-6 text-sm">
              {winner === "X" ? "Great move!" : winner === "O" ? "Better luck next time!" : "It's a tie!"}
            </p>
            <div className="flex gap-3 justify-center">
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
      <Canvas key={gameKey} camera={{ position: [0, 5, 3.5], fov: 45 }}>
        <Scene board={board} onCellClick={handleCellClick} winningLine={winningLine} />
      </Canvas>
    </div>
  );
}
