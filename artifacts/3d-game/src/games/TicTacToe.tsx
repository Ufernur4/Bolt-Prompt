import { useRef, useState, useCallback, useMemo, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SFX } from "@/lib/sounds";
import GameOverModal from "@/components/GameOverModal";

type CellValue = "" | "X" | "O";
type Board = CellValue[];

function getWinningLines(size: number): number[][] {
  const lines: number[][] = [];
  for (let r = 0; r < size; r++) {
    const row: number[] = [];
    for (let c = 0; c < size; c++) row.push(r * size + c);
    lines.push(row);
  }
  for (let c = 0; c < size; c++) {
    const col: number[] = [];
    for (let r = 0; r < size; r++) col.push(r * size + c);
    lines.push(col);
  }
  const d1: number[] = [], d2: number[] = [];
  for (let i = 0; i < size; i++) { d1.push(i * size + i); d2.push(i * size + (size - 1 - i)); }
  lines.push(d1, d2);
  return lines;
}

function checkWinner(board: Board, size: number): CellValue {
  const lines = getWinningLines(size);
  for (const line of lines) {
    const first = board[line[0]];
    if (first && line.every(i => board[i] === first)) return first;
  }
  return "";
}

function minimax(board: Board, isMax: boolean, size: number, depth: number, maxDepth: number): number {
  const w = checkWinner(board, size);
  if (w === "O") return 10 - depth;
  if (w === "X") return depth - 10;
  if (board.every((c) => c !== "") || depth >= maxDepth) return 0;
  let best = isMax ? -Infinity : Infinity;
  for (let i = 0; i < board.length; i++) {
    if (board[i] === "") {
      board[i] = isMax ? "O" : "X";
      const score = minimax(board, !isMax, size, depth + 1, maxDepth);
      board[i] = "";
      best = isMax ? Math.max(best, score) : Math.min(best, score);
    }
  }
  return best;
}

function getAIMove(board: Board, difficulty: string, size: number): number {
  const empty = board.map((v, i) => (v === "" ? i : -1)).filter((i) => i >= 0);
  if (empty.length === 0) return -1;
  if (difficulty === "easy") {
    if (Math.random() < 0.6) return empty[Math.floor(Math.random() * empty.length)];
  } else if (difficulty === "medium") {
    if (Math.random() < 0.3) return empty[Math.floor(Math.random() * empty.length)];
  }
  const maxDepth = size === 3 ? 9 : (size === 4 ? 4 : 3);
  let bestScore = -Infinity;
  let bestMove = empty[0];
  for (const i of empty) {
    board[i] = "O";
    const score = minimax(board, false, size, 0, maxDepth);
    board[i] = "";
    if (score > bestScore) { bestScore = score; bestMove = i; }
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
      <div className="w-4 h-4 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
      <span className="text-purple-300 text-xs font-medium">AI thinking{dots}</span>
    </div>
  );
}

function XMark({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  const scale = useRef(0);
  useFrame((_, delta) => { if (ref.current) { scale.current = Math.min(scale.current + delta * 5, 1); ref.current.scale.setScalar(scale.current); } });
  return (
    <group ref={ref} position={position}>
      <mesh rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.08, 0.7, 0.08]} /><meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.3} /></mesh>
      <mesh rotation={[0, 0, -Math.PI / 4]}><boxGeometry args={[0.08, 0.7, 0.08]} /><meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.3} /></mesh>
    </group>
  );
}

function OMark({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Mesh>(null);
  const scale = useRef(0);
  useFrame((_, delta) => { if (ref.current) { scale.current = Math.min(scale.current + delta * 5, 1); ref.current.scale.setScalar(scale.current); } });
  return (
    <mesh ref={ref} position={position}><torusGeometry args={[0.25, 0.05, 16, 32]} /><meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={0.3} /></mesh>
  );
}

function Cell({
  index,
  value,
  onClick,
  isWinning,
  gridSize,
}: {
  index: number;
  value: CellValue;
  onClick: () => void;
  isWinning: boolean;
  gridSize: number;
}) {
  const row = Math.floor(index / gridSize);
  const col = index % gridSize;
  const center = (gridSize - 1) / 2;
  const spacing = gridSize <= 3 ? 1.2 : (gridSize === 4 ? 1.0 : 0.85);
  const x = (col - center) * spacing;
  const z = (row - center) * spacing;
  const cellSize = gridSize <= 3 ? 1.1 : (gridSize === 4 ? 0.9 : 0.75);

  return (
    <group>
      <mesh position={[x, 0, z]} onClick={onClick}>
        <boxGeometry args={[cellSize, 0.1, cellSize]} />
        <meshStandardMaterial
          color={isWinning ? "#1e1b4b" : "#1a0a3e"}
          emissive={isWinning ? "#00D9FF" : "#000000"}
          emissiveIntensity={isWinning ? 0.3 : 0}
        />
      </mesh>
      {value === "X" && <XMark position={[x, 0.15, z]} />}
      {value === "O" && <OMark position={[x, 0.15, z]} />}
    </group>
  );
}

function GridLines({ gridSize }: { gridSize: number }) {
  const mat = <meshStandardMaterial color="#2d1b69" />;
  const spacing = gridSize <= 3 ? 1.2 : (gridSize === 4 ? 1.0 : 0.85);
  const totalWidth = spacing * gridSize;
  const lines: JSX.Element[] = [];

  for (let i = 1; i < gridSize; i++) {
    const pos = (i - gridSize / 2) * spacing;
    lines.push(
      <mesh key={`v-${i}`} position={[pos, 0.06, 0]}><boxGeometry args={[0.04, 0.08, totalWidth]} />{mat}</mesh>,
      <mesh key={`h-${i}`} position={[0, 0.06, pos]}><boxGeometry args={[totalWidth, 0.08, 0.04]} />{mat}</mesh>
    );
  }
  return <group>{lines}</group>;
}

function Scene({
  board,
  onCellClick,
  winningLine,
  gridSize,
}: {
  board: Board;
  onCellClick: (i: number) => void;
  winningLine: number[];
  gridSize: number;
}) {
  const planeSize = gridSize <= 3 ? 6 : (gridSize === 4 ? 7 : 8);
  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 10, 5]} intensity={0.7} />
      <pointLight position={[0, 3, 0]} color="#00D9FF" intensity={1} distance={8} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]}>
        <planeGeometry args={[planeSize, planeSize]} />
        <meshStandardMaterial color="#0f0524" />
      </mesh>
      <GridLines gridSize={gridSize} />
      {board.map((val, i) => (
        <Cell
          key={i}
          index={i}
          value={val}
          onClick={() => onCellClick(i)}
          isWinning={winningLine.includes(i)}
          gridSize={gridSize}
        />
      ))}
      <fog attach="fog" args={["#050210", 5, 15]} />
    </>
  );
}

export default function TicTacToe({ onBack }: { onBack: () => void }) {
  const [gridSize, setGridSize] = useState(3);
  const [board, setBoard] = useState<Board>(Array(9).fill(""));
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [difficulty, setDifficulty] = useState("medium");
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState<CellValue>("");
  const [winningLine, setWinningLine] = useState<number[]>([]);
  const [playerScore, setPlayerScore] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [gameKey, setGameKey] = useState(0);
  const [aiThinking, setAiThinking] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const findWinningLine = useCallback((b: Board): number[] => {
    const lines = getWinningLines(gridSize);
    for (const line of lines) {
      const first = b[line[0]];
      if (first && line.every(i => b[i] === first)) return line;
    }
    return [];
  }, [gridSize]);

  const handleCellClick = useCallback(
    (index: number) => {
      if (!isPlayerTurn || board[index] !== "" || gameOver) return;
      SFX.place();
      const newBoard = [...board];
      newBoard[index] = "X";
      const w = checkWinner(newBoard, gridSize);
      if (w) {
        setBoard(newBoard);
        setWinner(w);
        setWinningLine(findWinningLine(newBoard));
        setGameOver(true);
        if (w === "X") { SFX.win(); setPlayerScore((s) => s + 1); }
        else { SFX.lose(); }
        return;
      }

      if (newBoard.every((c) => c !== "")) {
        setBoard(newBoard);
        SFX.draw();
        setGameOver(true);
        return;
      }

      setBoard(newBoard);
      setIsPlayerTurn(false);
      setAiThinking(true);
      setTimeout(() => {
        const aiMove = getAIMove([...newBoard], difficulty, gridSize);
        if (aiMove >= 0) {
          newBoard[aiMove] = "O";
          SFX.place();
          setBoard([...newBoard]);
          const w2 = checkWinner(newBoard, gridSize);
          if (w2) {
            setWinner(w2);
            setWinningLine(findWinningLine(newBoard));
            setGameOver(true);
            if (w2 === "O") { SFX.lose(); setAiScore((s) => s + 1); }
            else { SFX.win(); }
          } else if (newBoard.every((c) => c !== "")) {
            SFX.draw();
            setGameOver(true);
          }
        }
        setAiThinking(false);
        setIsPlayerTurn(true);
      }, 300);
    },
    [board, isPlayerTurn, gameOver, difficulty, findWinningLine, gridSize]
  );

  const handleRestart = () => {
    SFX.click();
    setBoard(Array(gridSize * gridSize).fill(""));
    setIsPlayerTurn(true);
    setGameOver(false);
    setWinner("");
    setWinningLine([]);
    setGameKey((k) => k + 1);
    setAiThinking(false);
  };

  const handleGridChange = (size: number) => {
    SFX.tap();
    setGridSize(size);
    setBoard(Array(size * size).fill(""));
    setIsPlayerTurn(true);
    setGameOver(false);
    setWinner("");
    setWinningLine([]);
    setGameKey((k) => k + 1);
  };

  const camHeight = gridSize <= 3 ? 5 : (gridSize === 4 ? 6 : 7);
  const camZ = gridSize <= 3 ? 3.5 : (gridSize === 4 ? 4.5 : 5.5);

  return (
    <div className="w-full h-screen relative bg-[#050210]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={() => { SFX.tap(); onBack(); }} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium active:scale-95">
          Back
        </button>
        <button onClick={() => { SFX.tap(); setSettingsOpen(true); }} className="px-2 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm active:scale-95">
          ⚙️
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
          <button key={d} onClick={() => { SFX.tap(); setDifficulty(d); handleRestart(); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors active:scale-95 ${difficulty === d ? "bg-[#00D9FF] text-white" : "bg-white/10 text-white/60 hover:bg-white/20"}`}
          >{d.charAt(0).toUpperCase() + d.slice(1)}</button>
        ))}
      </div>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">
        {aiThinking ? <ThinkingIndicator /> : (isPlayerTurn ? `Your turn (X) · ${gridSize}x${gridSize}` : "AI thinking...")}
      </div>
      <GameOverModal
        show={gameOver}
        title={winner === "X" ? "You Win!" : winner === "O" ? "AI Wins!" : "Draw!"}
        subtitle={winner === "X" ? "Great move!" : winner === "O" ? "Better luck next time!" : "It's a tie!"}
        isWin={winner === "X"}
        onRestart={handleRestart}
        onBack={onBack}
      />
      {settingsOpen && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => { SFX.tap(); setSettingsOpen(false); }}>
          <div className="p-5 bg-[#050210]/95 backdrop-blur-xl rounded-2xl border border-white/10 mx-4 min-w-[280px]" onClick={e => e.stopPropagation()}>
            <h3 className="text-white font-bold text-lg mb-4">Tic Tac Toe Settings</h3>
            <div className="mb-4">
              <label className="text-white/60 text-xs mb-2 block">Grid Size</label>
              <div className="flex gap-2">
                {[3, 4, 5].map(s => (
                  <button key={s} onClick={() => handleGridChange(s)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex-1 ${
                      gridSize === s ? "bg-[#00D9FF] text-white" : "bg-white/10 text-white/60 hover:bg-white/20"
                    }`}>
                    {s}x{s}
                  </button>
                ))}
              </div>
            </div>
            <div className="mb-4">
              <label className="text-white/60 text-xs mb-2 block">AI Difficulty</label>
              <div className="flex gap-2">
                {["easy", "medium", "hard"].map(d => (
                  <button key={d} onClick={() => { SFX.tap(); setDifficulty(d); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex-1 ${
                      difficulty === d ? "bg-[#00D9FF] text-white" : "bg-white/10 text-white/60 hover:bg-white/20"
                    }`}>
                    {d.charAt(0).toUpperCase() + d.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <button onClick={() => { SFX.tap(); setSettingsOpen(false); }} className="w-full px-4 py-2 bg-white/10 rounded-lg text-white text-sm font-medium active:scale-95">Close</button>
          </div>
        </div>
      )}
      <Canvas key={gameKey} camera={{ position: [0, camHeight, camZ], fov: 45 }}>
        <Scene board={board} onCellClick={handleCellClick} winningLine={winningLine} gridSize={gridSize} />
      </Canvas>
    </div>
  );
}
