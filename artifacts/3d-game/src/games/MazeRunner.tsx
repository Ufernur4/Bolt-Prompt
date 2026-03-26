import { useRef, useState, useCallback, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useGameInput, useIsTouchDevice } from "@/hooks/useGameInput";
import { VirtualJoystick, TouchOverlay } from "@/components/game/TouchControls";

const CELL_SIZE = 2;
const WALL_HEIGHT = 3;
const MAZE_SIZE = 12;

function generateMaze(size: number): number[][] {
  const maze: number[][] = Array.from({ length: size }, () => Array(size).fill(1));
  function carve(x: number, y: number) {
    maze[y][x] = 0;
    const dirs = [[0, -2], [0, 2], [-2, 0], [2, 0]].sort(() => Math.random() - 0.5);
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy;
      if (nx > 0 && nx < size - 1 && ny > 0 && ny < size - 1 && maze[ny][nx] === 1) {
        maze[y + dy / 2][x + dx / 2] = 0;
        carve(nx, ny);
      }
    }
  }
  carve(1, 1);
  maze[1][1] = 0;
  maze[size - 2][size - 2] = 0;
  maze[size - 3][size - 2] = 0;
  maze[size - 2][size - 3] = 0;
  return maze;
}

function Wall({ position, size }: { position: [number, number, number]; size: [number, number, number] }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color="#2d1b69" roughness={0.7} />
    </mesh>
  );
}

function Floor({ size }: { size: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[size * CELL_SIZE / 2, -0.01, size * CELL_SIZE / 2]} receiveShadow>
      <planeGeometry args={[size * CELL_SIZE + 2, size * CELL_SIZE + 2]} />
      <meshStandardMaterial color="#1a0a3e" roughness={0.9} />
    </mesh>
  );
}

function Goal({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (ref.current) {
      ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 3) * 0.3;
      ref.current.rotation.y = state.clock.elapsedTime * 2;
    }
  });
  return (
    <mesh ref={ref} position={position}>
      <octahedronGeometry args={[0.4, 0]} />
      <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.5} />
    </mesh>
  );
}

function Collectible({ position, onCollect, id }: { position: [number, number, number]; onCollect: (id: number) => void; id: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const [collected, setCollected] = useState(false);
  useFrame((state) => {
    if (ref.current && !collected) {
      ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 2 + id) * 0.15;
      ref.current.rotation.y = state.clock.elapsedTime * 1.5;
    }
  });
  if (collected) return null;
  return (
    <mesh ref={ref} position={position} userData={{ type: "collectible", id, onCollect: () => { setCollected(true); onCollect(id); } }}>
      <dodecahedronGeometry args={[0.2, 0]} />
      <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={0.4} />
    </mesh>
  );
}

function Player({ maze, onWin, onCollect, collectibles, inputRef }: {
  maze: number[][];
  onWin: () => void;
  onCollect: (id: number) => void;
  collectibles: { id: number; x: number; z: number; collected: boolean }[];
  inputRef: React.RefObject<{ left: boolean; right: boolean; up: boolean; down: boolean; dx: number; dy: number }>;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const speed = 4;
  const goalX = (MAZE_SIZE - 2) * CELL_SIZE;
  const goalZ = (MAZE_SIZE - 2) * CELL_SIZE;

  const isWall = useCallback((x: number, z: number) => {
    const cx = Math.round(x / CELL_SIZE);
    const cz = Math.round(z / CELL_SIZE);
    if (cx < 0 || cx >= MAZE_SIZE || cz < 0 || cz >= MAZE_SIZE) return true;
    return maze[cz][cx] === 1;
  }, [maze]);

  useFrame((_, delta) => {
    if (!ref.current || !inputRef.current) return;
    const input = inputRef.current;
    const dir = new THREE.Vector3();

    if (Math.abs(input.dx) > 0.1 || Math.abs(input.dy) > 0.1) {
      dir.x = input.dx;
      dir.z = -input.dy;
    } else {
      if (input.up) dir.z -= 1;
      if (input.down) dir.z += 1;
      if (input.left) dir.x -= 1;
      if (input.right) dir.x += 1;
    }
    if (dir.length() === 0) return;
    dir.normalize();

    const pos = ref.current.position;
    const nx = pos.x + dir.x * speed * delta;
    const nz = pos.z + dir.z * speed * delta;
    const r = 0.35;
    if (!isWall(nx + r, pos.z) && !isWall(nx - r, pos.z)) pos.x = nx;
    if (!isWall(pos.x, nz + r) && !isWall(pos.x, nz - r)) pos.z = nz;

    for (const c of collectibles) {
      if (!c.collected) {
        const dx = pos.x - c.x * CELL_SIZE;
        const dz = pos.z - c.z * CELL_SIZE;
        if (Math.sqrt(dx * dx + dz * dz) < 0.6) onCollect(c.id);
      }
    }
    if (Math.abs(pos.x - goalX) < 1 && Math.abs(pos.z - goalZ) < 1) onWin();
  });

  return (
    <mesh ref={ref} position={[1 * CELL_SIZE, 0.5, 1 * CELL_SIZE]} castShadow>
      <sphereGeometry args={[0.35, 16, 16]} />
      <meshStandardMaterial color="#8b5cf6" emissive="#8b5cf6" emissiveIntensity={0.3} />
    </mesh>
  );
}

function FollowCamera() {
  const { scene, camera } = useThree();
  useFrame(() => {
    const meshes = scene.children.filter((c): c is THREE.Mesh => c instanceof THREE.Mesh && c.geometry?.type === "SphereGeometry");
    const p = meshes[0];
    if (!p) return;
    camera.position.lerp(new THREE.Vector3(p.position.x, 12, p.position.z + 8), 0.05);
    camera.lookAt(p.position);
  });
  return null;
}

function MazeScene({ onWin, score, onScore, inputRef }: { onWin: () => void; score: number; onScore: (s: number) => void; inputRef: React.RefObject<any> }) {
  const maze = useMemo(() => generateMaze(MAZE_SIZE), []);
  const collectibles = useMemo(() => {
    const items: { id: number; x: number; z: number; collected: boolean }[] = [];
    let id = 0;
    for (let z = 0; z < MAZE_SIZE; z++) {
      for (let x = 0; x < MAZE_SIZE; x++) {
        if (maze[z][x] === 0 && !(x === 1 && z === 1) && !(x === MAZE_SIZE - 2 && z === MAZE_SIZE - 2)) {
          if (Math.random() < 0.15) items.push({ id: id++, x, z, collected: false });
        }
      }
    }
    return items;
  }, [maze]);

  const handleCollect = useCallback((id: number) => {
    const c = collectibles.find((c) => c.id === id);
    if (c && !c.collected) { c.collected = true; onScore(score + 10); }
  }, [collectibles, score, onScore]);

  const walls = useMemo(() => {
    const w: JSX.Element[] = [];
    for (let z = 0; z < MAZE_SIZE; z++)
      for (let x = 0; x < MAZE_SIZE; x++)
        if (maze[z][x] === 1)
          w.push(<Wall key={`${x}-${z}`} position={[x * CELL_SIZE, WALL_HEIGHT / 2, z * CELL_SIZE]} size={[CELL_SIZE, WALL_HEIGHT, CELL_SIZE]} />);
    return w;
  }, [maze]);

  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight position={[10, 15, 10]} intensity={0.8} castShadow />
      <pointLight position={[1 * CELL_SIZE, 3, 1 * CELL_SIZE]} color="#8b5cf6" intensity={2} distance={8} />
      <pointLight position={[(MAZE_SIZE - 2) * CELL_SIZE, 3, (MAZE_SIZE - 2) * CELL_SIZE]} color="#fbbf24" intensity={2} distance={8} />
      <Floor size={MAZE_SIZE} />
      {walls}
      <Goal position={[(MAZE_SIZE - 2) * CELL_SIZE, 1, (MAZE_SIZE - 2) * CELL_SIZE]} />
      {collectibles.map((c) => !c.collected && <Collectible key={c.id} id={c.id} position={[c.x * CELL_SIZE, 0.5, c.z * CELL_SIZE]} onCollect={handleCollect} />)}
      <Player maze={maze} onWin={onWin} onCollect={handleCollect} collectibles={collectibles} inputRef={inputRef} />
      <FollowCamera />
      <fog attach="fog" args={["#0a0520", 5, 30]} />
    </>
  );
}

export default function MazeRunner({ onBack }: { onBack: () => void }) {
  const [won, setWon] = useState(false);
  const [score, setScore] = useState(0);
  const [gameKey, setGameKey] = useState(0);
  const { inputRef, setJoystick } = useGameInput();
  const isTouch = useIsTouchDevice();

  const handleRestart = () => { setWon(false); setScore(0); setGameKey((k) => k + 1); };

  return (
    <div className="w-full h-screen relative bg-[#0a0520]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium">Back</button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">Score: {score}</div>
      </div>
      {!isTouch && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">
          WASD or Arrow Keys to move
        </div>
      )}
      {won && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="text-center p-8 bg-card/90 backdrop-blur-xl rounded-2xl border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-2">You Win!</h2>
            <p className="text-purple-300 mb-1">Final Score: {score}</p>
            <div className="flex gap-3 justify-center mt-4">
              <button onClick={handleRestart} className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 rounded-lg text-white font-medium transition-colors">Play Again</button>
              <button onClick={onBack} className="px-6 py-2.5 bg-white/10 hover:bg-white/20 rounded-lg text-white font-medium transition-colors">Back to Lobby</button>
            </div>
          </div>
        </div>
      )}
      <TouchOverlay show={isTouch && !won}>
        <VirtualJoystick onMove={setJoystick} />
        <div />
      </TouchOverlay>
      <Canvas key={gameKey} shadows camera={{ position: [5, 12, 15], fov: 50 }}>
        <MazeScene onWin={() => setWon(true)} score={score} onScore={setScore} inputRef={inputRef} />
      </Canvas>
    </div>
  );
}
