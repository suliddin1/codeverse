"use client";

import { Grid, PerspectiveCamera, Stars } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group, Mesh } from "three";

function NeonStrip({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <mesh position={position}>
      <boxGeometry args={[0.06, 1.85, 0.04]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.8} />
    </mesh>
  );
}

function Monitor({
  position,
  rotation = [0, 0, 0],
  color,
  width,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  color: string;
  width: number;
}) {
  const screenRef = useRef<Mesh>(null);

  useFrame((state) => {
    if (screenRef.current) {
      screenRef.current.scale.y = 1 + Math.sin(state.clock.elapsedTime * 2.4) * 0.012;
    }
  });

  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[width, 0.82, 0.07]} />
        <meshStandardMaterial color="#050a14" metalness={0.55} roughness={0.28} />
      </mesh>
      <mesh ref={screenRef} position={[0, 0.01, 0.043]}>
        <boxGeometry args={[width - 0.12, 0.68, 0.012]} />
        <meshStandardMaterial color="#081626" emissive={color} emissiveIntensity={0.55} />
      </mesh>
      <mesh position={[0, -0.55, -0.01]}>
        <boxGeometry args={[0.08, 0.32, 0.06]} />
        <meshStandardMaterial color="#1f2a44" metalness={0.45} roughness={0.35} />
      </mesh>
      <mesh position={[0, -0.72, 0]}>
        <boxGeometry args={[0.55, 0.05, 0.24]} />
        <meshStandardMaterial color="#172036" metalness={0.45} roughness={0.3} />
      </mesh>
    </group>
  );
}

function Keyboard() {
  const keys = useMemo(
    () =>
      Array.from({ length: 28 }, (_, index) => ({
        x: -0.84 + (index % 7) * 0.28,
        z: -0.62 + Math.floor(index / 7) * 0.16,
      })),
    [],
  );

  return (
    <group position={[0, -0.05, 0.42]}>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[2.16, 0.05, 0.78]} />
        <meshStandardMaterial color="#0b1220" metalness={0.32} roughness={0.38} />
      </mesh>
      {keys.map((key) => (
        <mesh key={`${key.x}-${key.z}`} position={[key.x, 0.05, key.z]}>
          <boxGeometry args={[0.18, 0.035, 0.085]} />
          <meshStandardMaterial color="#111c30" emissive="#22d3ee" emissiveIntensity={0.07} />
        </mesh>
      ))}
    </group>
  );
}

function CodingRoom() {
  const roomRef = useRef<Group>(null);

  useFrame((state) => {
    if (roomRef.current) {
      roomRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.18) * 0.035;
    }
  });

  return (
    <group ref={roomRef} position={[0, -0.28, 0]}>
      <mesh position={[0, -0.06, 0.1]}>
        <boxGeometry args={[4.8, 0.14, 1.55]} />
        <meshStandardMaterial color="#101827" metalness={0.44} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.19, -0.62]}>
        <boxGeometry args={[4.95, 0.14, 0.16]} />
        <meshStandardMaterial color="#25314d" emissive="#1d4ed8" emissiveIntensity={0.14} />
      </mesh>
      <Monitor position={[0, 0.68, -0.72]} color="#22d3ee" width={1.88} />
      <Monitor position={[-1.55, 0.52, -0.55]} rotation={[0, 0.34, 0]} color="#a855f7" width={1.2} />
      <Monitor position={[1.55, 0.52, -0.55]} rotation={[0, -0.34, 0]} color="#38bdf8" width={1.2} />
      <Keyboard />
      <mesh position={[1.35, 0.08, 0.34]}>
        <boxGeometry args={[0.34, 0.06, 0.52]} />
        <meshStandardMaterial color="#070b14" emissive="#86efac" emissiveIntensity={0.14} />
      </mesh>
      {[-2.18, -1.28, 1.28, 2.18].map((x) => (
        <mesh key={x} position={[x, -0.74, 0.16]}>
          <boxGeometry args={[0.1, 1.1, 0.1]} />
          <meshStandardMaterial color="#1b2742" metalness={0.36} roughness={0.34} />
        </mesh>
      ))}
      <NeonStrip position={[-2.86, 0.62, -1.14]} color="#22d3ee" />
      <NeonStrip position={[2.86, 0.62, -1.14]} color="#a855f7" />
      <mesh position={[0, 1.74, -1.28]}>
        <boxGeometry args={[3.4, 0.055, 0.055]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[0, 0.55, -1.34]}>
        <boxGeometry args={[5.9, 2.55, 0.05]} />
        <meshStandardMaterial color="#060b18" metalness={0.12} roughness={0.65} />
      </mesh>
    </group>
  );
}

export function WorkspaceScene() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <Canvas dpr={[1, 1.55]} gl={{ antialias: true, alpha: true }}>
        <PerspectiveCamera makeDefault position={[0, 1.9, 5.8]} fov={44} />
        <fog attach="fog" args={["#03050d", 4.6, 10]} />
        <ambientLight intensity={0.34} />
        <pointLight position={[0, 2.2, 1.4]} intensity={2.2} color="#38bdf8" />
        <pointLight position={[-3.2, 1.7, 0.4]} intensity={1.8} color="#a855f7" />
        <pointLight position={[3.2, 1.4, 0.8]} intensity={1.0} color="#86efac" />
        <Stars radius={28} depth={12} count={420} factor={2.1} saturation={0} fade speed={0.32} />
        <CodingRoom />
        <Grid
          position={[0, -1.06, 0.15]}
          args={[9, 9]}
          cellColor="#123456"
          cellSize={0.48}
          cellThickness={0.5}
          fadeDistance={7.5}
          fadeStrength={1.35}
          sectionColor="#22d3ee"
          sectionSize={1.92}
          sectionThickness={1.05}
        />
      </Canvas>
    </div>
  );
}
