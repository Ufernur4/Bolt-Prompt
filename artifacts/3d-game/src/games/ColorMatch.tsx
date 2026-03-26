import { useRef, useState, useCallback, useMemo, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface Card {
  id: number;
  colorIndex: number;
  flipped: boolean;
  matched: boolean;
  row: number;
  col: number;
}

const CARD_COLORS = ["#8b5cf6", "#06b6d4", "#ef4444", "#f59e0b", "#10b981", "#ec4899", "#3b82f6", "#f97316"];

function CardMesh({
  card,
  onClick,
}: {
  card: Card;
  onClick: (id: number) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const targetRotation = card.flipped || card.matched ? Math.PI : 0;
  const currentRotation = useRef(0);

  useFrame((_, delta) => {
    if (!ref.current) return;
    currentRotation.current = THREE.MathUtils.lerp(currentRotation.current, targetRotation, delta * 8);
    ref.current.rotation.y = currentRotation.current;

    if (card.matched) {
      ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, -0.3, delta * 3);
    }
  });

  const x = (card.col - 1.5) * 1.8;
  const z = (card.row - 1.5) * 2.2;

  return (
    <group ref={ref} position={[x, 0, z]}>
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          if (!card.matched && !card.flipped) onClick(card.id);
        }}
        castShadow
      >
        <boxGeometry args={[1.4, 0.15, 1.8]} />
        <meshStandardMaterial color="#2d1b69" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.08, 0]} rotation={[0, Math.PI, 0]}>
        <boxGeometry args={[1.2, 0.05, 1.5]} />
        <meshStandardMaterial
          color={card.flipped || card.matched ? CARD_COLORS[card.colorIndex] : "#1a0a3e"}
          emissive={card.flipped || card.matched ? CARD_COLORS[card.colorIndex] : "#000000"}
          emissiveIntensity={card.flipped || card.matched ? 0.3 : 0}
        />
      </mesh>
    </group>
  );
}

function Scene({ cards, onCardClick }: { cards: Card[]; onCardClick: (id: number) => void }) {
  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 10, 5]} intensity={0.7} castShadow />
      <pointLight position={[0, 4, 0]} color="#8b5cf6" intensity={1} distance={10} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#0f0524" roughness={0.9} />
      </mesh>
      {cards.map((card) => (
        <CardMesh key={card.id} card={card} onClick={onCardClick} />
      ))}
      <fog attach="fog" args={["#0a0520", 5, 20]} />
    </>
  );
}

function generateCards(): Card[] {
  const pairs = 8;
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
    row: Math.floor(i / 4),
    col: i % 4,
  }));
}

export default function ColorMatch({ onBack }: { onBack: () => void }) {
  const [cards, setCards] = useState<Card[]>(() => generateCards());
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);
  const [locked, setLocked] = useState(false);
  const [gameKey, setGameKey] = useState(0);

  const handleCardClick = useCallback(
    (id: number) => {
      if (locked || flippedIds.length >= 2) return;
      const card = cards.find((c) => c.id === id);
      if (!card || card.flipped || card.matched) return;

      const newCards = cards.map((c) => (c.id === id ? { ...c, flipped: true } : c));
      setCards(newCards);
      const newFlipped = [...flippedIds, id];
      setFlippedIds(newFlipped);

      if (newFlipped.length === 2) {
        setMoves((m) => m + 1);
        setLocked(true);
        const [a, b] = newFlipped;
        const cardA = newCards.find((c) => c.id === a)!;
        const cardB = newCards.find((c) => c.id === b)!;

        if (cardA.colorIndex === cardB.colorIndex) {
          setTimeout(() => {
            setCards((prev) => {
              const updated = prev.map((c) =>
                c.id === a || c.id === b ? { ...c, matched: true } : c
              );
              if (updated.every((c) => c.matched)) {
                setWon(true);
              }
              return updated;
            });
            setFlippedIds([]);
            setLocked(false);
          }, 500);
        } else {
          setTimeout(() => {
            setCards((prev) =>
              prev.map((c) => (c.id === a || c.id === b ? { ...c, flipped: false } : c))
            );
            setFlippedIds([]);
            setLocked(false);
          }, 1000);
        }
      }
    },
    [cards, flippedIds, locked]
  );

  const handleRestart = () => {
    setCards(generateCards());
    setFlippedIds([]);
    setMoves(0);
    setWon(false);
    setLocked(false);
    setGameKey((k) => k + 1);
  };

  const matched = cards.filter((c) => c.matched).length / 2;

  return (
    <div className="w-full h-screen relative bg-[#0a0520]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium">
          Back
        </button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">
          Moves: {moves}
        </div>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">
          Pairs: {matched}/8
        </div>
      </div>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">
        Click cards to flip and match pairs
      </div>
      {won && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="text-center p-8 bg-card/90 backdrop-blur-xl rounded-2xl border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-2">All Matched!</h2>
            <p className="text-purple-300 mb-1">Completed in {moves} moves</p>
            <p className="text-white/50 mb-6 text-sm">Great memory!</p>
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
      <Canvas key={gameKey} shadows camera={{ position: [0, 8, 6], fov: 45 }}>
        <Scene cards={cards} onCardClick={handleCardClick} />
      </Canvas>
    </div>
  );
}
