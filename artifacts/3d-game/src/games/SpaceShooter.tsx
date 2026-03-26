import { useRef, useState, useMemo, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useGameInput, useIsTouchDevice } from "@/hooks/useGameInput";
import { VirtualJoystick, ActionButton, TouchOverlay } from "@/components/game/TouchControls";

interface Bullet { id: number; position: THREE.Vector3; direction: THREE.Vector3; createdAt: number; }
interface Enemy { id: number; position: THREE.Vector3; speed: number; }

function Stars() {
  const positions = useMemo(() => { const a = new Float32Array(3000); for (let i = 0; i < 3000; i++) a[i] = (Math.random() - 0.5) * 100; return a; }, []);
  return (<points><bufferGeometry><bufferAttribute attach="attributes-position" count={1000} array={positions} itemSize={3} /></bufferGeometry><pointsMaterial size={0.1} color="#ffffff" sizeAttenuation /></points>);
}

function PlayerShip({ shipRef }: { shipRef: React.RefObject<THREE.Group | null> }) {
  return (
    <group ref={shipRef} position={[0, 0, 0]}>
      <mesh><coneGeometry args={[0.3, 1, 4]} /><meshStandardMaterial color="#8b5cf6" emissive="#8b5cf6" emissiveIntensity={0.4} /></mesh>
      <mesh position={[-0.3, 0, 0.2]} rotation={[0, 0, Math.PI / 6]}><boxGeometry args={[0.1, 0.6, 0.15]} /><meshStandardMaterial color="#6d28d9" /></mesh>
      <mesh position={[0.3, 0, 0.2]} rotation={[0, 0, -Math.PI / 6]}><boxGeometry args={[0.1, 0.6, 0.15]} /><meshStandardMaterial color="#6d28d9" /></mesh>
      <pointLight position={[0, -0.5, 0]} color="#8b5cf6" intensity={1} distance={3} />
    </group>
  );
}

function BulletMesh({ bullet }: { bullet: Bullet }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => { if (ref.current) { ref.current.position.add(bullet.direction.clone().multiplyScalar(25 * delta)); bullet.position.copy(ref.current.position); } });
  return (<mesh ref={ref} position={bullet.position.clone()}><sphereGeometry args={[0.08, 8, 8]} /><meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={1} /></mesh>);
}

function EnemyMesh({ enemy }: { enemy: Enemy }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => { if (ref.current) { ref.current.position.z += enemy.speed * delta; ref.current.rotation.x += delta; ref.current.rotation.y += delta * 0.5; enemy.position.copy(ref.current.position); } });
  return (<mesh ref={ref} position={enemy.position.clone()}><octahedronGeometry args={[0.4, 0]} /><meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.3} /></mesh>);
}

function GameScene({ onScore, onGameOver, score, inputRef }: { onScore: (s: number) => void; onGameOver: () => void; score: number; inputRef: React.RefObject<any> }) {
  const shipRef = useRef<THREE.Group>(null);
  const [bullets, setBullets] = useState<Bullet[]>([]);
  const [enemies, setEnemies] = useState<Enemy[]>([]);
  const nextBulletId = useRef(0);
  const nextEnemyId = useRef(0);
  const lastShot = useRef(0);
  const spawnTimer = useRef(0);
  const { camera } = useThree();

  useFrame((state, delta) => {
    if (!shipRef.current || !inputRef.current) return;
    const ship = shipRef.current;
    const input = inputRef.current;
    const moveSpeed = 8;

    if (Math.abs(input.dx) > 0.1 || Math.abs(input.dy) > 0.1) {
      ship.position.x += input.dx * moveSpeed * delta;
      ship.position.z -= input.dy * moveSpeed * delta;
    } else {
      if (input.left) ship.position.x -= moveSpeed * delta;
      if (input.right) ship.position.x += moveSpeed * delta;
      if (input.up) ship.position.z -= moveSpeed * delta;
      if (input.down) ship.position.z += moveSpeed * delta;
    }

    ship.position.x = THREE.MathUtils.clamp(ship.position.x, -6, 6);
    ship.position.z = THREE.MathUtils.clamp(ship.position.z, -3, 5);
    camera.position.set(ship.position.x * 0.3, 8, ship.position.z + 10);
    camera.lookAt(ship.position.x * 0.3, 0, ship.position.z - 5);

    const now = state.clock.elapsedTime;
    if (input.action && now - lastShot.current > 0.15) {
      lastShot.current = now;
      setBullets((prev) => [...prev, { id: nextBulletId.current++, position: ship.position.clone(), direction: new THREE.Vector3(0, 0, -1), createdAt: now }]);
    }

    spawnTimer.current += delta;
    if (spawnTimer.current > Math.max(0.5, 2 - score * 0.01)) {
      spawnTimer.current = 0;
      setEnemies((prev) => [...prev, { id: nextEnemyId.current++, position: new THREE.Vector3((Math.random() - 0.5) * 12, 0, -15), speed: 3 + Math.random() * 2 + score * 0.02 }]);
    }

    setBullets((prev) => prev.filter((b) => now - b.createdAt < 3));

    const hitEnemyIds = new Set<number>();
    const hitBulletIds = new Set<number>();
    for (const enemy of enemies) {
      for (const bullet of bullets) {
        if (bullet.position.distanceTo(enemy.position) < 0.8) { hitEnemyIds.add(enemy.id); hitBulletIds.add(bullet.id); onScore(score + 10); }
      }
      if (enemy.position.z > 8) onGameOver();
    }
    if (hitEnemyIds.size > 0) {
      setEnemies((prev) => prev.filter((e) => !hitEnemyIds.has(e.id)));
      setBullets((prev) => prev.filter((b) => !hitBulletIds.has(b.id)));
    }
    setEnemies((prev) => prev.filter((e) => e.position.z < 10));
  });

  return (
    <>
      <ambientLight intensity={0.2} /><directionalLight position={[5, 10, 5]} intensity={0.6} />
      <Stars /><PlayerShip shipRef={shipRef} />
      {bullets.map((b) => <BulletMesh key={b.id} bullet={b} />)}
      {enemies.map((e) => <EnemyMesh key={e.id} enemy={e} />)}
      <fog attach="fog" args={["#000010", 10, 50]} />
    </>
  );
}

export default function SpaceShooter({ onBack }: { onBack: () => void }) {
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameKey, setGameKey] = useState(0);
  const { inputRef, setJoystick, setAction } = useGameInput();
  const isTouch = useIsTouchDevice();

  const handleRestart = () => { setScore(0); setGameOver(false); setGameKey((k) => k + 1); };

  return (
    <div className="w-full h-screen relative bg-[#000010]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium">Back</button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">Score: {score}</div>
      </div>
      {!isTouch && <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">WASD to move · Space to shoot</div>}
      {gameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="text-center p-8 bg-card/90 backdrop-blur-xl rounded-2xl border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-2">Game Over</h2>
            <p className="text-cyan-300 mb-1">Score: {score}</p>
            <div className="flex gap-3 justify-center mt-4">
              <button onClick={handleRestart} className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 rounded-lg text-white font-medium transition-colors">Try Again</button>
              <button onClick={onBack} className="px-6 py-2.5 bg-white/10 hover:bg-white/20 rounded-lg text-white font-medium transition-colors">Back to Lobby</button>
            </div>
          </div>
        </div>
      )}
      <TouchOverlay show={isTouch && !gameOver}>
        <VirtualJoystick onMove={setJoystick} />
        <ActionButton label="FIRE" onPress={() => setAction(true)} onRelease={() => setAction(false)} color="cyan" size={70} />
      </TouchOverlay>
      <Canvas key={gameKey} camera={{ position: [0, 8, 10], fov: 60 }}>
        <GameScene onScore={setScore} onGameOver={() => setGameOver(true)} score={score} inputRef={inputRef} />
      </Canvas>
    </div>
  );
}
