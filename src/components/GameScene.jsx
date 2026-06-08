import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

function Bug({ data, onCrush }) {
  const ref = useRef();
  const [hovered, setHovered] = useState(false);

  useFrame((state, delta) => {
    if (!ref.current) return;
    const pos = ref.current.position;
    pos.x += data.velocity.x * delta;
    pos.y += data.velocity.y * delta;
    pos.z += Math.sin(state.clock.elapsedTime * 2 + data.phase) * 0.02;

    if (pos.x > 3.2 || pos.x < -3.2) data.velocity.x *= -1;
    if (pos.y > 2.2 || pos.y < -2.2) data.velocity.y *= -1;
    ref.current.rotation.z += delta * 0.7;
    ref.current.rotation.y += delta * 0.3;
  });

  return (
    <group
      ref={ref}
      position={[data.position.x, data.position.y, 0]}
      scale={hovered ? 1.12 : 1}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
      onPointerDown={(e) => {
        e.stopPropagation();
        onCrush(data.id);
      }}
      castShadow>
      <mesh>
        <sphereGeometry args={[0.22, 28, 22]} />
        <meshStandardMaterial color={hovered ? '#fb923c' : '#facc15'} metalness={0.3} roughness={0.25} emissive={hovered ? '#ffedd5' : '#fef08a'} emissiveIntensity={0.1} />
      </mesh>
      <mesh position={[0, -0.24, 0]}> 
        <cylinderGeometry args={[0.15, 0.18, 0.14, 16]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.3} roughness={0.35} />
      </mesh>
      <mesh position={[0.18, 0.16, 0.16]}> 
        <sphereGeometry args={[0.05, 14, 12]} />
        <meshStandardMaterial color="#ffffff" roughness={0.2} />
      </mesh>
      <mesh position={[-0.18, 0.16, 0.16]}> 
        <sphereGeometry args={[0.05, 14, 12]} />
        <meshStandardMaterial color="#ffffff" roughness={0.2} />
      </mesh>
      <mesh position={[0.18, 0.16, 0.23]}> 
        <sphereGeometry args={[0.02, 12, 12]} />
        <meshStandardMaterial color="#111827" />
      </mesh>
      <mesh position={[-0.18, 0.16, 0.23]}> 
        <sphereGeometry args={[0.02, 12, 12]} />
        <meshStandardMaterial color="#111827" />
      </mesh>
      <mesh position={[0.3, 0, 0]} rotation={[0, 0, Math.PI / 6]}> 
        <cylinderGeometry args={[0.02, 0.02, 0.5, 8]} />
        <meshStandardMaterial color="#eab308" metalness={0.3} roughness={0.35} />
      </mesh>
      <mesh position={[-0.3, 0, 0]} rotation={[0, 0, -Math.PI / 6]}> 
        <cylinderGeometry args={[0.02, 0.02, 0.5, 8]} />
        <meshStandardMaterial color="#eab308" metalness={0.3} roughness={0.35} />
      </mesh>
    </group>
  );
}

function Surface() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.3]} receiveShadow>
      <planeGeometry args={[10, 8]} />
      <meshStandardMaterial color="#09151f" metalness={0.2} roughness={0.8} />
    </mesh>
  );
}

export default function GameScene({ level, speed, spawnRate, weapon = 'knife', onScore, onKill, onGameOver, isRunning, background }) {
  const [bugs, setBugs] = useState([]);
  const maxBugs = 12;
  const ids = useRef(0);
  const timer = useRef(0);
  const levelDuration = 22;

  const createBug = useCallback(() => {
    ids.current += 1;
    return {
      id: ids.current,
      position: {
        x: THREE.MathUtils.randFloatSpread(6),
        y: THREE.MathUtils.randFloatSpread(4),
      },
      velocity: {
        x: THREE.MathUtils.randFloat(speed * 0.8, speed * 1.2) * (Math.random() > 0.5 ? 1 : -1),
        y: THREE.MathUtils.randFloat(speed * 0.7, speed * 1.1) * (Math.random() > 0.5 ? 1 : -1),
      },
      phase: Math.random() * Math.PI * 2,
    };
  }, [speed]);

  useEffect(() => {
    setBugs([]);
    timer.current = 0;
    ids.current = 0;
  }, [level]);

  useEffect(() => {
    if (!isRunning) return;
    const tick = setInterval(() => {
      setBugs((current) => {
        if (current.length >= maxBugs) return current;
        return [...current, createBug()];
      });
    }, Math.max(450, spawnRate));

    return () => clearInterval(tick);
  }, [createBug, spawnRate, isRunning]);

  useEffect(() => {
    if (!isRunning) return;
    const frame = setInterval(() => {
      timer.current += 1;
      if (timer.current >= levelDuration) {
        onGameOver();
      }
    }, 1000);
    return () => clearInterval(frame);
  }, [isRunning, levelDuration, onGameOver]);

  const handleCrush = (id) => {
    setBugs((current) => current.filter((bug) => bug.id !== id));
    const base = 10 + level * 2;
    const points = weapon === 'gun' ? Math.floor(base * 2.2) : base;
    onScore(points);
    if (onKill) onKill();
  };

  const sceneStyle = useMemo(
    () => ({
      background: background,
    }),
    [background]
  );

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[32px] border border-white/10 bg-slate-950/80 shadow-2xl shadow-slate-950/40">
      <div className="absolute inset-0 opacity-25" style={sceneStyle} />
      <Canvas shadows camera={{ position: [0, 0, 9], fov: 45 }} className="h-full w-full">
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 5, 5]} intensity={1.1} castShadow />
        <directionalLight position={[-6, -2, 5]} intensity={0.6} />
        <Surface />
        {bugs.map((bug) => (
          <Bug key={bug.id} data={bug} onCrush={handleCrush} />
        ))}
        <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.4} />
      </Canvas>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(34,197,94,0.14),_transparent_30%),radial-gradient(circle_at_bottom_right,_rgba(59,130,246,0.14),_transparent_25%)]" />
    </div>
  );
}
