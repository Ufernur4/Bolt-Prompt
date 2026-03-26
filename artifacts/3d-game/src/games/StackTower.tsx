import { useRef, useState, useCallback, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface Block {
  id: number;
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  placed: boolean;
}

const COLORS = ["#8b5cf6", "#6366f1", "#3b82f6", "#06b6d4", "#14b8a6", "#10b981", "#f59e0b", "#ef4444", "#ec4899"];

function PlacedBlock({ block }: { block: Block }) {
  return (
    <mesh position={block.position} castShadow receiveShadow>
      <boxGeometry args={block.size} />
      <meshStandardMaterial color={block.color} roughness={0.4} metalness={0.1} />
    </mesh>
  );
}

function MovingBlock({
  block,
  onPlace,
}: {
  block: Block;
  onPlace: (pos: [number, number, number]) => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const direction = useRef(1);
  const speed = 3 + block.id * 0.15;
  const axis = block.id % 2 === 0 ? "x" : "z";

  useFrame((_, delta) => {
    if (!ref.current || block.placed) return;
    const pos = ref.current.position;
    if (axis === "x") {
      pos.x += direction.current * speed * delta;
      if (pos.x > 3) direction.current = -1;
      if (pos.x < -3) direction.current = 1;
    } else {
      pos.z += direction.current * speed * delta;
      if (pos.z > 3) direction.current = -1;
      if (pos.z < -3) direction.current = 1;
    }
  });

  return (
    <mesh
      ref={ref}
      position={block.position}
      castShadow
      onClick={() => {
        if (ref.current) {
          onPlace([ref.current.position.x, ref.current.position.y, ref.current.position.z]);
        }
      }}
    >
      <boxGeometry args={block.size} />
      <meshStandardMaterial
        color={block.color}
        emissive={block.color}
        emissiveIntensity={0.15}
        roughness={0.3}
      />
    </mesh>
  );
}

function Tower({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks
        .filter((b) => b.placed)
        .map((b) => (
          <PlacedBlock key={b.id} block={b} />
        ))}
    </>
  );
}

function Platform() {
  return (
    <mesh position={[0, -0.25, 0]} receiveShadow>
      <boxGeometry args={[4, 0.5, 4]} />
      <meshStandardMaterial color="#1e1b4b" roughness={0.8} />
    </mesh>
  );
}

function Scene({
  blocks,
  currentBlock,
  onPlace,
}: {
  blocks: Block[];
  currentBlock: Block | null;
  onPlace: (pos: [number, number, number]) => void;
}) {
  const cameraTargetY = useRef(0);

  useFrame(({ camera }) => {
    const topY = blocks.filter((b) => b.placed).length * 0.5;
    cameraTargetY.current = THREE.MathUtils.lerp(cameraTargetY.current, topY, 0.03);
    camera.position.set(6, cameraTargetY.current + 5, 6);
    camera.lookAt(0, cameraTargetY.current, 0);
  });

  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[8, 15, 8]} intensity={0.8} castShadow />
      <pointLight position={[0, blocks.filter((b) => b.placed).length * 0.5 + 2, 0]} color="#8b5cf6" intensity={1} distance={8} />
      <Platform />
      <Tower blocks={blocks} />
      {currentBlock && !currentBlock.placed && (
        <MovingBlock block={currentBlock} onPlace={onPlace} />
      )}
      <fog attach="fog" args={["#0f0a2a", 5, 25]} />
    </>
  );
}

export default function StackTower({ onBack }: { onBack: () => void }) {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [currentBlock, setCurrentBlock] = useState<Block | null>(() => ({
    id: 0,
    position: [-3, 0.25, 0],
    size: [2, 0.5, 2],
    color: COLORS[0],
    placed: false,
  }));
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [gameKey, setGameKey] = useState(0);

  const handlePlace = useCallback(
    (pos: [number, number, number]) => {
      if (!currentBlock || gameOver) return;

      const lastBlock = blocks.filter((b) => b.placed).slice(-1)[0];
      let newSize = [...currentBlock.size] as [number, number, number];
      let newPos = [...pos] as [number, number, number];

      if (lastBlock) {
        const axis = currentBlock.id % 2 === 0 ? 0 : 2;
        const overlap = newSize[axis] - Math.abs(pos[axis] - lastBlock.position[axis]);
        if (overlap <= 0) {
          setGameOver(true);
          return;
        }
        newSize[axis] = overlap;
        newPos[axis] = (pos[axis] + lastBlock.position[axis]) / 2;
      }

      const placedBlock: Block = {
        ...currentBlock,
        position: newPos,
        size: newSize,
        placed: true,
      };

      const newBlocks = [...blocks, placedBlock];
      setBlocks(newBlocks);
      setScore((s) => s + 1);

      const nextId = currentBlock.id + 1;
      const nextY = (nextId + 1) * 0.5 - 0.25;
      const nextAxis = nextId % 2 === 0 ? 0 : 2;
      const nextPos: [number, number, number] = [0, nextY, 0];
      nextPos[nextAxis] = -3;

      setCurrentBlock({
        id: nextId,
        position: nextPos,
        size: [...newSize],
        color: COLORS[nextId % COLORS.length],
        placed: false,
      });
    },
    [currentBlock, blocks, gameOver]
  );

  const handleRestart = () => {
    setBlocks([]);
    setScore(0);
    setGameOver(false);
    setGameKey((k) => k + 1);
    setCurrentBlock({
      id: 0,
      position: [-3, 0.25, 0],
      size: [2, 0.5, 2],
      color: COLORS[0],
      placed: false,
    });
  };

  return (
    <div className="w-full h-screen relative bg-[#0f0a2a]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium">
          Back
        </button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">
          Height: {score}
        </div>
      </div>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">
        Click or tap to place the block
      </div>
      {gameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="text-center p-8 bg-card/90 backdrop-blur-xl rounded-2xl border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-2">Tower Collapsed!</h2>
            <p className="text-purple-300 mb-1">Height: {score} blocks</p>
            <p className="text-white/50 mb-6 text-sm">Missed the platform!</p>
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
      <div className="w-full h-full" onClick={() => !gameOver && currentBlock && handlePlace(currentBlock.position)}>
        <Canvas key={gameKey} shadows camera={{ position: [6, 5, 6], fov: 45 }}>
          <Scene blocks={blocks} currentBlock={currentBlock} onPlace={handlePlace} />
        </Canvas>
      </div>
    </div>
  );
}
