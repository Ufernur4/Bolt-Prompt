import { useRef, useState, useEffect, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameInput, useIsTouchDevice } from "@/hooks/useGameInput";
import { VirtualJoystick, ActionButton, TouchOverlay } from "@/components/game/TouchControls";

const COLORS = ["#8b5cf6", "#6366f1", "#3b82f6", "#06b6d4", "#14b8a6", "#10b981"];

interface PlatformData { id: number; x: number; y: number; z: number; width: number; color: string; moving?: boolean; moveRange?: number; moveSpeed?: number; }

function generatePlatforms(count: number): PlatformData[] {
  const p: PlatformData[] = [{ id: 0, x: 0, y: 0, z: 0, width: 3, color: COLORS[0] }];
  for (let i = 1; i < count; i++) {
    const prev = p[i - 1];
    p.push({ id: i, x: prev.x + (Math.random() - 0.5) * 4, y: prev.y + 1.2 + Math.random() * 0.8, z: prev.z - 3 - Math.random() * 2, width: 2.5 - Math.min(i * 0.03, 1), color: COLORS[i % COLORS.length], moving: i > 5 && Math.random() > 0.6, moveRange: 2 + Math.random() * 2, moveSpeed: 1 + Math.random() });
  }
  return p;
}

function Platform({ data }: { data: PlatformData }) {
  const ref = useRef<THREE.Mesh>(null);
  const startX = useRef(data.x);
  useFrame((state) => {
    if (!ref.current || !data.moving) return;
    ref.current.position.x = startX.current + Math.sin(state.clock.elapsedTime * (data.moveSpeed || 1)) * (data.moveRange || 2);
    data.x = ref.current.position.x;
  });
  return (<mesh ref={ref} position={[data.x, data.y, data.z]} castShadow receiveShadow><boxGeometry args={[data.width, 0.3, 2]} /><meshStandardMaterial color={data.color} roughness={0.4} /></mesh>);
}

function Player({ platforms, onScore, onGameOver, inputRef }: { platforms: PlatformData[]; onScore: (s: number) => void; onGameOver: () => void; inputRef: React.RefObject<any> }) {
  const ref = useRef<THREE.Mesh>(null);
  const velocity = useRef(new THREE.Vector3(0, 0, 0));
  const onGround = useRef(true);
  const highestPlatform = useRef(0);

  useFrame((_, delta) => {
    if (!ref.current || !inputRef.current) return;
    const pos = ref.current.position;
    const vel = velocity.current;
    const input = inputRef.current;
    const moveSpeed = 6;

    if (Math.abs(input.dx) > 0.1) {
      vel.x = input.dx * moveSpeed;
    } else {
      if (input.left) vel.x = -moveSpeed;
      else if (input.right) vel.x = moveSpeed;
      else vel.x *= 0.85;
    }

    if (input.action && onGround.current) { vel.y = 8; onGround.current = false; }
    vel.y -= 18 * delta;
    pos.x += vel.x * delta;
    pos.y += vel.y * delta;

    onGround.current = false;
    for (const p of platforms) {
      const halfW = p.width / 2;
      if (pos.x > p.x - halfW && pos.x < p.x + halfW && pos.z > p.z - 1 && pos.z < p.z + 1 && pos.y > p.y + 0.15 && pos.y < p.y + 0.8 && vel.y <= 0) {
        pos.y = p.y + 0.55; vel.y = 0; onGround.current = true;
        if (p.id > highestPlatform.current) { highestPlatform.current = p.id; onScore(p.id); }
        break;
      }
    }
    if (pos.y < -10) onGameOver();
  });

  return (<mesh ref={ref} position={[0, 1, 0]} castShadow><boxGeometry args={[0.5, 0.7, 0.5]} /><meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.3} /></mesh>);
}

function CameraFollow() {
  useFrame(({ scene, camera }) => {
    const player = scene.children.find((c): c is THREE.Mesh => c instanceof THREE.Mesh && (c.geometry as any)?.parameters?.width === 0.5);
    if (player) { const t = new THREE.Vector3(player.position.x * 0.5, player.position.y + 3, player.position.z + 8); camera.position.lerp(t, 0.05); camera.lookAt(player.position.x * 0.5, player.position.y, player.position.z); }
  });
  return null;
}

export default function PlatformJump({ onBack }: { onBack: () => void }) {
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameKey, setGameKey] = useState(0);
  const platforms = useMemo(() => generatePlatforms(60), [gameKey]);
  const { inputRef, setJoystick, setAction } = useGameInput();
  const isTouch = useIsTouchDevice();

  const handleRestart = () => { setScore(0); setGameOver(false); setGameKey((k) => k + 1); };

  return (
    <div className="w-full h-screen relative bg-[#0a0520]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium">Back</button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">Platforms: {score}</div>
      </div>
      {!isTouch && <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">A/D to move · Space to jump</div>}
      {gameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="text-center p-8 bg-card/90 backdrop-blur-xl rounded-2xl border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-2">Fell Off!</h2>
            <p className="text-yellow-300 mb-1">Reached platform {score}</p>
            <div className="flex gap-3 justify-center mt-4">
              <button onClick={handleRestart} className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 rounded-lg text-white font-medium transition-colors">Try Again</button>
              <button onClick={onBack} className="px-6 py-2.5 bg-white/10 hover:bg-white/20 rounded-lg text-white font-medium transition-colors">Back to Lobby</button>
            </div>
          </div>
        </div>
      )}
      <TouchOverlay show={isTouch && !gameOver}>
        <VirtualJoystick onMove={setJoystick} />
        <ActionButton label="JUMP" onPress={() => setAction(true)} onRelease={() => setAction(false)} color="amber" size={70} />
      </TouchOverlay>
      <Canvas key={gameKey} shadows camera={{ position: [0, 5, 10], fov: 50 }}>
        <ambientLight intensity={0.35} /><directionalLight position={[5, 15, 5]} intensity={0.7} castShadow />
        {platforms.map((p) => <Platform key={p.id} data={p} />)}
        <Player platforms={platforms} onScore={setScore} onGameOver={() => setGameOver(true)} inputRef={inputRef} />
        <CameraFollow /><fog attach="fog" args={["#0a0520", 10, 35]} />
      </Canvas>
    </div>
  );
}
