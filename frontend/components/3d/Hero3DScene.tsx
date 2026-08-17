"use client";

import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Sphere, Torus, MeshDistortMaterial } from "@react-three/drei";
import * as THREE from "three";

function AbstractShape() {
  const meshRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.getElapsedTime() * 0.2;
      meshRef.current.rotation.y = state.clock.getElapsedTime() * 0.3;
    }
    if (ringRef.current) {
      ringRef.current.rotation.x = state.clock.getElapsedTime() * -0.1;
      ringRef.current.rotation.y = state.clock.getElapsedTime() * -0.2;
      ringRef.current.rotation.z = Math.sin(state.clock.getElapsedTime() * 0.5) * 0.5;
    }
  });

  return (
    <group>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1.5} color="#00E5FF" />
      <directionalLight position={[-10, -10, -5]} intensity={1.5} color="#00E5FF" />
      
      {/* Center distorted sphere */}
      <Sphere ref={meshRef as any} args={[1.5, 64, 64]} position={[0, 0, 0]}>
        <MeshDistortMaterial
          color="#00E5FF"
          envMapIntensity={1}
          clearcoat={1}
          clearcoatRoughness={0.1}
          metalness={0.8}
          roughness={0.2}
          distort={0.4}
          speed={2}
          wireframe={true}
        />
      </Sphere>

      {/* Outer rotating ring */}
      <Torus ref={ringRef as any} args={[2.5, 0.05, 16, 100]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#00E5FF" emissive="#00E5FF" emissiveIntensity={2} toneMapped={false} />
      </Torus>
    </group>
  );
}

export default function Hero3DScene() {
  return (
    <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", zIndex: 0, opacity: 0.6, pointerEvents: "none" }}>
      <Canvas camera={{ position: [0, 0, 6], fov: 45 }}>
        <AbstractShape />
        <Environment preset="city" />
      </Canvas>
    </div>
  );
}
