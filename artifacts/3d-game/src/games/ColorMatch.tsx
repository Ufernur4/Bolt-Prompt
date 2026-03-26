import { useRef, useState, useCallback, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SFX } from "@/lib/sounds";
import GameOverModal from "@/components/GameOverModal";

interface Card { id: number; colorIndex: number; flipped: boolean; matched: boolean; row: number; col: number; }

const CARD_COLORS = ["#8b5cf6", "#06b6d4", "#ef4444", "#f59e0b", "#10b981", "#ec4899", "#3b82f6", "#f97316",
  "#14b8a6", "#a855f7", "#f43f5e", "#84cc16", "#22d3ee", "#e879f9", "#fb923c", "#34d399",
  "#818cf8", "#facc15"];

type GridOption = "4x4" | "6x6" | "8x8";
const GRID_CONFIGS: Record<GridOption, { rows: number; cols: number; pairs: number }> = {
  "4x4": { rows: 4, cols: 4, pairs: 8 },
  "6x6": { rows: 6, cols: 6, pairs: 18 },
  "8x8": { rows: 8, cols: 8, pairs: 32 },
};

function CardMesh({
  card,
  onClick,
  totalCols,
  totalRows,
}: {
  card: Card;
  onClick: (id: number) => void;
  totalCols: number;
  totalRows: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const targetRotation = card.flipped || card.matched ? Math.PI : 0;
  const currentRotation = useRef(0);
  useFrame((_, delta) => {
    if (!ref.current) return;
    currentRotation.current = THREE.MathUtils.lerp(currentRotation.current, targetRotation, delta * 8);
    ref.current.rotation.y = currentRotation.current;
    if (card.matched) ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, -0.3, delta * 3);
  });
  const spacing = totalCols <= 4 ? 1.8 : (totalCols <= 6 ? 1.2 : 0.95);
  const spacingZ = totalRows <= 4 ? 2.2 : (totalRows <= 6 ? 1.4 : 1.1);
  const x = (card.col - (totalCols - 1) / 2) * spacing;
  const z = (card.row - (totalRows - 1) / 2) * spacingZ;
  const cardW = totalCols <= 4 ? 1.4 : (totalCols <= 6 ? 0.95 : 0.75);
  const cardH = totalRows <= 4 ? 1.8 : (totalRows <= 6 ? 1.15 : 0.85);

  return (
    <group ref={ref} position={[x, 0, z]}>
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          if (!card.matched && !card.flipped) onClick(card.id);
        }}
        castShadow
      >
        <boxGeometry args={[cardW, 0.15, cardH]} />
        <meshStandardMaterial color="#2d1b69" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.08, 0]} rotation={[0, Math.PI, 0]}>
        <boxGeometry args={[cardW - 0.2, 0.05, cardH - 0.3]} />
        <meshStandardMaterial
          color={card.flipped || card.matched ? CARD_COLORS[card.colorIndex % CARD_COLORS.length] : "#1a0a3e"}
          emissive={card.flipped || card.matched ? CARD_COLORS[card.colorIndex % CARD_COLORS.length] : "#000000"}
          emissiveIntensity={card.flipped || card.matched ? 0.3 : 0}
        />
      </mesh>
    </group>
  );
}

function Scene({ cards, onCardClick, totalCols, totalRows }: { cards: Card[]; onCardClick: (id: number) => void; totalCols: number; totalRows: number }) {
  return (
    <>
      <ambientLight intensity={0.4} /><directionalLight position={[5, 10, 5]} intensity={0.7} castShadow />
      <pointLight position={[0, 4, 0]} color="#00D9FF" intensity={1} distance={10} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow><planeGeometry args={[14, 14]} /><meshStandardMaterial color="#0f0524" roughness={0.9} /></mesh>
      {cards.map((card) => (<CardMesh key={card.id} card={card} onClick={onCardClick} totalCols={totalCols} totalRows={totalRows} />))}
      <fog attach="fog" args={["#050210", 5, 20]} />
    </>
  );
}

function generateCards(pairs: number, rows: number, cols: number): Card[] {
  const indices: number[] = [];
  for (let i = 0; i < pairs; i++) {
    indices.push(i, i);
  }
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.map((colorIndex, i) => ({
    id: i,
    colorIndex,
    flipped: false,
    matched: false,
    row: Math.floor(i / cols),
    col: i % cols,
  }));
}

export default function ColorMatch({ onBack }: { onBack: () => void }) {
  const [gridOption, setGridOption] = useState<GridOption>("4x4");
  const config = GRID_CONFIGS[gridOption];
  const [cards, setCards] = useState<Card[]>(() => generateCards(config.pairs, config.rows, config.cols));
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);
  const [locked, setLocked] = useState(false);
  const [gameKey, setGameKey] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleCardClick = useCallback((id: number) => {
    if (locked || flippedIds.length >= 2) return;
    const card = cards.find((c) => c.id === id);
    if (!card || card.flipped || card.matched) return;
    SFX.flip();
    const newCards = cards.map((c) => (c.id === id ? { ...c, flipped: true } : c));
    setCards(newCards);
    const newFlipped = [...flippedIds, id];
    setFlippedIds(newFlipped);
    if (newFlipped.length === 2) {
      setMoves((m) => m + 1); setLocked(true);
      const [a, b] = newFlipped;
      const cardA = newCards.find((c) => c.id === a)!;
      const cardB = newCards.find((c) => c.id === b)!;
      if (cardA.colorIndex === cardB.colorIndex) {
        SFX.match();
        setTimeout(() => {
          setCards((prev) => { const updated = prev.map((c) => c.id === a || c.id === b ? { ...c, matched: true } : c); if (updated.every((c) => c.matched)) setWon(true); return updated; });
          setFlippedIds([]); setLocked(false);
        }, 500);
      } else {
        setTimeout(() => { setCards((prev) => prev.map((c) => (c.id === a || c.id === b ? { ...c, flipped: false } : c))); setFlippedIds([]); setLocked(false); }, 1000);
      }
    },
    [cards, flippedIds, locked]
  );

  const handleRestart = (newGrid?: GridOption) => {
    const g = newGrid || gridOption;
    const cfg = GRID_CONFIGS[g];
    if (newGrid) setGridOption(g);
    setCards(generateCards(cfg.pairs, cfg.rows, cfg.cols));
    setFlippedIds([]);
    setMoves(0);
    setWon(false);
    setLocked(false);
    setGameKey((k) => k + 1);
  };

  const matched = cards.filter((c) => c.matched).length / 2;

  const camHeight = gridOption === "4x4" ? 8 : (gridOption === "6x6" ? 10 : 12);
  const camZ = gridOption === "4x4" ? 6 : (gridOption === "6x6" ? 7 : 8);

  return (
    <div className="w-full h-screen relative bg-[#050210]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium active:scale-95">
          Back
        </button>
        <button onClick={() => setSettingsOpen(true)} className="px-2 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm">
          ⚙️
        </button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">
          Moves: {moves}
        </div>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">
          Pairs: {matched}/{config.pairs}
        </div>
      </div>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">
        Click cards to flip and match pairs · {gridOption}
      </div>
      <GameOverModal show={won} title="All Matched!" subtitle={`Completed in ${moves} moves`} isWin={true} score={moves} scoreLabel="moves" onRestart={() => handleRestart()} onBack={onBack} />
      {settingsOpen && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setSettingsOpen(false)}>
          <div className="p-5 bg-[#1a0a3e]/95 backdrop-blur-xl rounded-2xl border border-white/10 mx-4 min-w-[280px]" onClick={e => e.stopPropagation()}>
            <h3 className="text-white font-bold text-lg mb-4">Memory Settings</h3>
            <div className="mb-4">
              <label className="text-white/60 text-xs mb-2 block">Grid Size</label>
              <div className="flex gap-2">
                {(["4x4", "6x6", "8x8"] as GridOption[]).map(g => (
                  <button key={g} onClick={() => handleRestart(g)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex-1 ${
                      gridOption === g ? "bg-[#00D9FF] text-[#050210]" : "bg-white/10 text-white/60 hover:bg-white/20"
                    }`}>
                    {g}
                    <span className="block text-[10px] opacity-60">{GRID_CONFIGS[g].pairs} pairs</span>
                  </button>
                ))}
              </div>
            </div>
            <button onClick={() => setSettingsOpen(false)} className="w-full px-4 py-2 bg-white/10 rounded-lg text-white text-sm font-medium">Close</button>
          </div>
        </div>
      )}
      <Canvas key={gameKey} shadows camera={{ position: [0, camHeight, camZ], fov: 45 }}>
        <Scene cards={cards} onCardClick={handleCardClick} totalCols={config.cols} totalRows={config.rows} />
      </Canvas>
    </div>
  );
}
