/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function PressMesh({ mode }: { mode: 'hero' | 'auth' | 'onboarding' }) {
  const groupRef = useRef<THREE.Group>(null);
  const rollerRef = useRef<THREE.Mesh>(null);
  const blocksRef = useRef<THREE.InstancedMesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const blockCount = 24;

  useEffect(() => {
    if (!blocksRef.current) return;
    const colors = [
      new THREE.Color('#B8371F'),
      new THREE.Color('#1F6F5C'),
      new THREE.Color('#8A6A12'),
      new THREE.Color('#2F5E9E'),
    ];
    for (let i = 0; i < blockCount; i++) {
      const row = Math.floor(i / 6);
      const col = i % 6;
      dummy.position.set(0.75 + col * 0.28, -0.35 + row * 0.24, 0.08);
      dummy.scale.set(0.18 + ((i * 7) % 4) * 0.03, 0.14, 0.06);
      dummy.updateMatrix();
      blocksRef.current.setMatrixAt(i, dummy.matrix);
      blocksRef.current.setColorAt(i, colors[row % colors.length]);
    }
    blocksRef.current.instanceMatrix.needsUpdate = true;
    if (blocksRef.current.instanceColor) {
      blocksRef.current.instanceColor.needsUpdate = true;
    }
  }, [dummy]);

  useFrame((state, delta) => {
    if (rollerRef.current) {
      rollerRef.current.rotation.x += delta * (mode === 'hero' ? 0.45 : 0.25);
    }
    if (groupRef.current) {
      const targetY = state.pointer.x * (mode === 'auth' ? 0.1 : 0.14);
      const targetX = -state.pointer.y * 0.08;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetY - 0.22, 0.05);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetX + 0.18, 0.05);
    }
  });

  return (
    <group ref={groupRef} rotation={[0.18, -0.22, 0]}>
      {/* Warm brass/iron press frame */}
      <mesh position={[0, 0, -0.18]}>
        <boxGeometry args={[4.4, 1.8, 0.12]} />
        <meshStandardMaterial color="#E0D9CB" roughness={0.75} metalness={0.1} />
      </mesh>

      {/* Incoming generic grey draft ribbon */}
      <mesh position={[-1.3, 0, 0.02]}>
        <boxGeometry args={[1.6, 1.05, 0.03]} />
        <meshStandardMaterial color="#DCD8D0" roughness={0.9} />
      </mesh>

      {/* Central letterpress roller in vermilion */}
      <mesh ref={rollerRef} position={[0, 0, 0.18]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.38, 0.38, 1.45, 28]} />
        <meshStandardMaterial color="#B8371F" roughness={0.38} metalness={0.22} />
      </mesh>
      {/* Roller axle caps */}
      <mesh position={[0, 0.78, 0.18]}>
        <boxGeometry args={[0.24, 0.14, 0.24]} />
        <meshStandardMaterial color="#161514" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, -0.78, 0.18]}>
        <boxGeometry args={[0.24, 0.14, 0.24]} />
        <meshStandardMaterial color="#161514" roughness={0.5} metalness={0.4} />
      </mesh>

      {/* Outgoing warm cream brand-voice sheet */}
      <mesh position={[1.38, 0, 0.02]}>
        <boxGeometry args={[1.85, 1.15, 0.03]} />
        <meshStandardMaterial color="#FAF7F0" roughness={0.85} />
      </mesh>

      {/* Instanced inked type blocks in the four demo brands' colours */}
      <instancedMesh ref={blocksRef} args={[undefined, undefined, blockCount]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.5} />
      </instancedMesh>
    </group>
  );
}

function StaticLetterpressFallback({ className = '' }: { className?: string }) {
  return (
    <div
      className={`relative flex items-center justify-center rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-6 ${className}`}
      role="img"
      aria-label="Letterpress illustration showing a plain draft ribbon passing through a vermilion roller and emerging with distinct brand-voice typography."
    >
      <svg viewBox="0 0 460 220" className="w-full h-auto max-w-[440px]" fill="none">
        <rect x="20" y="55" width="150" height="110" rx="6" fill="var(--surface-2)" stroke="var(--line)" />
        <line x1="38" y1="82" x2="145" y2="82" stroke="var(--ink-2)" strokeOpacity="0.4" strokeWidth="4" strokeLinecap="round" />
        <line x1="38" y1="104" x2="132" y2="104" stroke="var(--ink-2)" strokeOpacity="0.4" strokeWidth="4" strokeLinecap="round" />
        <line x1="38" y1="126" x2="140" y2="126" stroke="var(--ink-2)" strokeOpacity="0.4" strokeWidth="4" strokeLinecap="round" />
        <rect x="182" y="28" width="56" height="164" rx="18" fill="var(--primary)" />
        <rect x="254" y="48" width="186" height="124" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <rect x="272" y="68" width="72" height="10" rx="3" fill="var(--primary)" />
        <rect x="352" y="68" width="48" height="10" rx="3" fill="var(--ink)" />
        <rect x="272" y="92" width="110" height="10" rx="3" fill="var(--added)" />
        <rect x="272" y="116" width="60" height="10" rx="3" fill="var(--close)" />
        <rect x="340" y="116" width="76" height="10" rx="3" fill="var(--ink)" />
        <rect x="272" y="140" width="96" height="10" rx="3" fill="var(--info)" />
      </svg>
    </div>
  );
}

export default function Letterpress3D({
  mode = 'hero',
  className = '',
}: {
  mode?: 'hero' | 'auth' | 'onboarding';
  className?: string;
}) {
  const [canUseWebGL, setCanUseWebGL] = useState(false);

  useEffect(() => {
    try {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const saveData = (navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData;
      const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
      if (reduced || saveData || (typeof mem === 'number' && mem <= 4)) {
        setCanUseWebGL(false);
        return;
      }
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      setCanUseWebGL(Boolean(gl));
    } catch {
      setCanUseWebGL(false);
    }
  }, []);

  if (!canUseWebGL) {
    return <StaticLetterpressFallback className={className} />;
  }

  return (
    <div
      className={`relative rounded-[16px] border border-[var(--line)] bg-[var(--surface)] overflow-hidden ${className}`}
      style={{ aspectRatio: '16 / 10' }}
      aria-label="Interactive 3D letterpress roller transforming generic drafts into brand-voice typography"
    >
      <Suspense fallback={<StaticLetterpressFallback className="h-full border-0" />}>
        <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.2, 4.4], fov: 36 }}>
          <ambientLight intensity={0.85} />
          <directionalLight position={[4, 6, 5]} intensity={1.1} color="#FFF6E8" />
          <directionalLight position={[-4, -2, 3]} intensity={0.4} color="#E6EEF8" />
          <PressMesh mode={mode} />
        </Canvas>
      </Suspense>
      <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] font-mono text-[var(--ink-2)]">
        <span>Generic AI draft →</span>
        <span className="text-[var(--primary)] font-medium">Shaili Press</span>
        <span>→ Brand voice</span>
      </div>
    </div>
  );
}
