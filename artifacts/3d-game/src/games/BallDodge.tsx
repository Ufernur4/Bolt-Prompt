import { useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameInput, useIsTouchDevice } from "@/hooks/useGameInput";
import { VirtualJoystick, TouchOverlay } from "@/components/game/TouchControls";

interface Obstacle { id: number; position: THREE.Vector3; speed: number; size: number; color: string; }

function Arena() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow><circleGeometry args={[8, 64]} /><meshStandardMaterial color="#1a0a3e" roughness={0.9} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}><ringGeometry args={[7.8, 8.2, 64]} /><meshStandardMaterial color="#8b5cf6" emissive="#8b5cf6" emissiveIntensity={0.5} /></mesh>
    </>
  );
}

function PlayerBall({ playerRef, inputRef }: { playerRef: React.RefObject<THREE.Mesh | null>; inputRef: React.RefObject<any> }) {
  useFrame((_, delta) => {
    if (!playerRef.current || !inputRef.current) return;
    const speed = 7;
    const input = inputRef.current;
    const pos = playerRef.current.position;
    if (Math.abs(input.dx) > 0.1 || Math.abs(input.dy) > 0.1) {
      pos.x += input.dx * speed * delta;
      pos.z -= input.dy * speed * delta;
    } else {
      if (input.left) pos.x -= speed * delta;
      if (input.right) pos.x += speed * delta;
      if (input.up) pos.z -= speed * delta;
      if (input.down) pos.z += speed * delta;
    }
    const dist = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
    if (dist > 7.5) { pos.x *= 7.5 / dist; pos.z *= 7.5 / dist; }
  });
  return (<mesh ref={playerRef} position={[0, 0.4, 0]} castShadow><sphereGeometry args={[0.4, 16, 16]} /><meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={0.4} /></mesh>);
}

function ObstacleBall({ obstacle }: { obstacle: Obstacle }) {
  const ref = useRef<THREE.Mesh>(null);
  const angle = useRef(Math.random() * Math.PI * 2);
  useFrame((_, delta) => {
    if (!ref.current) return;
    angle.current += obstacle.speed * delta;
    const radius = 4 + Math.sin(angle.current * 0.3) * 3;
    ref.current.position.x = Math.cos(angle.current) * radius;
    ref.current.position.z = Math.sin(angle.current) * radius;
    obstacle.position.copy(ref.current.position);
  });
  return (<mesh ref={ref} position={obstacle.position.clone()} castShadow><sphereGeometry args={[obstacle.size, 12, 12]} /><meshStandardMaterial color={obstacle.color} emissive={obstacle.color} emissiveIntensity={0.3} /></mesh>);
}

function GameScene({ onGameOver, onTick, inputRef }: { onGameOver: () => void; onTick: () => void; inputRef: React.RefObject<any> }) {
  const playerRef = useRef<THREE.Mesh>(null);
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const spawnTimer = useRef(0);
  const nextId = useRef(0);
  const tickTimer = useRef(0);
  const gameOverRef = useRef(false);
  const obstacleColors = ["#ef4444", "#f59e0b", "#ec4899", "#f97316"];

  useFrame((_, delta) => {
    if (gameOverRef.current) return;
    tickTimer.current += delta;
    if (tickTimer.current >= 1) { tickTimer.current = 0; onTick(); }
    spawnTimer.current += delta;
    if (spawnTimer.current > 2.5) {
      spawnTimer.current = 0;
      setObstacles((prev) => [...prev.slice(-15), {
        id: nextId.current++,
        position: new THREE.Vector3((Math.random() - 0.5) * 10, 0.4, (Math.random() - 0.5) * 10),
        speed: 1 + Math.random() * 2, size: 0.3 + Math.random() * 0.3,
        color: obstacleColors[Math.floor(Math.random() * obstacleColors.length)],
      }]);
    }
    if (playerRef.current) {
      for (const ob of obstacles) {
        if (playerRef.current.position.distanceTo(ob.position) < 0.4 + ob.size) { gameOverRef.current = true; onGameOver(); return; }
      }
    }
  });

  return (
    <>
      <ambientLight intensity={0.3} /><directionalLight position={[5, 15, 5]} intensity={0.7} castShadow />
      <pointLight position={[0, 3, 0]} color="#8b5cf6" intensity={1.5} distance={12} />
      <Arena /><PlayerBall playerRef={playerRef} inputRef={inputRef} />
      {obstacles.map((ob) => <ObstacleBall key={ob.id} obstacle={ob} />)}
      <fog attach="fog" args={["#0a0520", 8, 20]} />
    </>
  );
}

export default function BallDodge({ onBack }: { onBack: () => void }) {
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameKey, setGameKey] = useState(0);
  const { inputRef, setJoystick } = useGameInput();
  const isTouch = useIsTouchDevice();

  const handleRestart = () => { setScore(0); setGameOver(false); setGameKey((k) => k + 1); };

  return (
    <div className="w-full h-screen relative bg-[#0a0520]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium">Back</button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">Survived: {score}s</div>
      </div>
      {!isTouch && <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">WASD or Arrow Keys to dodge</div>}
      {gameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="text-center p-8 bg-card/90 backdrop-blur-xl rounded-2xl border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-2">Hit!</h2>
            <p className="text-cyan-300 mb-1">Survived: {score} seconds</p>
            <div className="flex gap-3 justify-center mt-4">
              <button onClick={handleRestart} className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 rounded-lg text-white font-medium transition-colors">Try Again</button>
              <button onClick={onBack} className="px-6 py-2.5 bg-white/10 hover:bg-white/20 rounded-lg text-white font-medium transition-colors">Back to Lobby</button>
            </div>
          </div>
        </div>
      )}
      <TouchOverlay show={isTouch && !gameOver}>
        <VirtualJoystick onMove={setJoystick} />
        <div />
      </TouchOverlay>
      <Canvas key={gameKey} shadows camera={{ position: [0, 12, 8], fov: 50 }}>
        <GameScene onGameOver={() => setGameOver(true)} onTick={() => setScore((s) => s + 1)} inputRef={inputRef} />
      </Canvas>
    </div>
  );
}
