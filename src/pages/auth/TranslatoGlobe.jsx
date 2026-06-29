import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Line, Text } from "@react-three/drei";
import * as THREE from "three";

export function TranslatoGlobe() {
  const globeRef = useRef(null);
  const r1 = useRef(null), r2 = useRef(null), r3 = useRef(null);

  useFrame((_, d) => {
    if (globeRef.current) globeRef.current.rotation.y += d * 0.10;
    if (r1.current) r1.current.rotation.z += d * 0.18;
    if (r2.current) r2.current.rotation.x += d * 0.12;
    if (r3.current) r3.current.rotation.y += d * 0.07;
  });

  const points = [
    [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0.7, 0.7, 0.14],
    [-0.6, 0.5, 0.6], [0.3, -0.8, 0.52], [0.5, 0.3, -0.8], [-0.4, -0.6, -0.7]
  ];

  const connections = [
    [0, 3], [3, 6], [6, 2], [2, 4], [4, 1], [1, 7], [7, 5], [5, 0], [3, 4], [6, 5]
  ];

  return (
    <group rotation={[0.2, 0, 0]}>
      <mesh ref={globeRef}>
        <sphereGeometry args={[1, 56, 56]} />
        <meshStandardMaterial color="#22c55e" wireframe transparent opacity={0.18} emissive="#16a34a" emissiveIntensity={0.8} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.9, 28, 28]} />
        <meshStandardMaterial color="#14532d" transparent opacity={0.12} emissive="#15803d" emissiveIntensity={0.35} />
      </mesh>

      <mesh ref={r1} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.2, 0.008, 16, 120]} />
        <meshBasicMaterial color="#4ade80" opacity={0.6} transparent />
      </mesh>
      <mesh ref={r2} rotation={[Math.PI / 3, 0.5, 0]}>
        <torusGeometry args={[1.34, 0.005, 8, 100]} />
        <meshBasicMaterial color="#22d3ee" opacity={0.3} transparent />
      </mesh>
      <mesh ref={r3} rotation={[Math.PI / 5, -0.6, Math.PI / 4]}>
        <torusGeometry args={[1.48, 0.003, 8, 100]} />
        <meshBasicMaterial color="#a78bfa" opacity={0.25} transparent />
      </mesh>

      <group ref={globeRef}>
        {points.map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]}>
            <sphereGeometry args={[0.035, 16, 16]} />
            <meshBasicMaterial color={i % 2 === 0 ? "#4ade80" : "#22d3ee"} opacity={1} transparent />
          </mesh>
        ))}
        {connections.map(([startIdx, endIdx], i) => {
          const start = new THREE.Vector3(...points[startIdx]);
          const end = new THREE.Vector3(...points[endIdx]);
          const mid = start.clone().lerp(end, 0.5).normalize().multiplyScalar(1.1);
          const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
          return (
            <Line
              key={i}
              points={curve.getPoints(20)}
              color={i % 2 === 0 ? "#4ade80" : "#22d3ee"}
              opacity={0.35}
              transparent
              lineWidth={1.5}
            />
          );
        })}

        <Text position={[1.4, 0.4, 0]} fontSize={0.15} color="#4ade80" rotation={[0, -Math.PI / 4, 0]}>Bonjour</Text>
        <Text position={[-1.3, -0.6, 0.4]} fontSize={0.15} color="#22d3ee" rotation={[0, Math.PI / 4, 0]}>Hola</Text>
        <Text position={[0, 1.3, 0.6]} fontSize={0.15} color="#a78bfa" rotation={[-Math.PI / 6, 0, 0]}>Ciao</Text>
        <Text position={[0.5, -1.2, -0.8]} fontSize={0.15} color="#ffffff" rotation={[0, Math.PI, 0]}>Hello</Text>
        <Text position={[0.9, 1.1, 0.6]} fontSize={0.12} color="#fbbf24" rotation={[0.2, -0.3, 0]}>مرحبا</Text>
        <Text position={[-0.7, -1.0, 1.0]} fontSize={0.12} color="#f472b6" rotation={[0.1, 0.5, 0]}>こんにちは</Text>
      </group>
    </group>
  );
}
