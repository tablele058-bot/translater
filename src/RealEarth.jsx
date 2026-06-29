import { useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { TextureLoader, Color, BackSide } from "three";

const EARTH_MAP = "https://unpkg.com/three-globe@2.31.1/example/img/earth-blue-marble.jpg";
const EARTH_BUMP = "https://unpkg.com/three-globe@2.31.1/example/img/earth-topology.png";

export default function RealEarth({ dark = false }) {
  const earthRef = useRef(null);
  const cloudsRef = useRef(null);
  const glowRef = useRef(null);
  const controlsRef = useRef(null);

  const [colorMap, bumpMap] = useLoader(TextureLoader, [EARTH_MAP, EARTH_BUMP]);

  useFrame((_, d) => {
    if (earthRef.current) earthRef.current.rotation.y += d * 0.08;
    if (cloudsRef.current) cloudsRef.current.rotation.y += d * 0.1;
    if (dark && glowRef.current) {
      glowRef.current.rotation.y += d * 0.02;
    }
  });

  return (
    <>
      <ambientLight intensity={dark ? 0.15 : 0.5} />
      <directionalLight position={[5, 3, 5]} intensity={dark ? 2.5 : 1.5} />
      <directionalLight position={[-5, 0, 3]} intensity={dark ? 1.2 : 0.4} color="#4ade80" />
      <pointLight position={[-3, -2, -1]} intensity={dark ? 1.5 : 0.3} color="#8b5cf6" />
      {dark && <pointLight position={[3, 1, -2]} intensity={0.8} color="#34d399" />}

      <group>
        <mesh ref={earthRef}>
          <sphereGeometry args={[1, 64, 64]} />
          <meshPhongMaterial
            map={colorMap}
            bumpMap={bumpMap}
            bumpScale={0.04}
            specular={new Color(dark ? "222222" : "333333")}
            shininess={dark ? 15 : 5}
            emissive={dark ? new Color("#064e3b") : new Color("000000")}
            emissiveIntensity={dark ? 0.15 : 0}
          />
        </mesh>

        <mesh ref={cloudsRef}>
          <sphereGeometry args={[1.01, 64, 64]} />
          <meshPhongMaterial
            transparent
            opacity={dark ? 0.25 : 0.15}
            color="#ffffff"
            depthWrite={false}
          />
        </mesh>

        <mesh ref={glowRef}>
          <sphereGeometry args={[1.15, 48, 48]} />
          <meshBasicMaterial
            color={dark ? "#34d399" : "#4ade80"}
            transparent
            opacity={dark ? 0.12 : 0.06}
            side={BackSide}
          />
        </mesh>

        {dark && (
          <mesh>
            <sphereGeometry args={[1.25, 32, 32]} />
            <meshBasicMaterial
              color="#34d399"
              transparent
              opacity={0.04}
              side={BackSide}
            />
          </mesh>
        )}
      </group>

      <OrbitControls
        ref={controlsRef}
        enableZoom={true}
        enablePan={false}
        rotateSpeed={0.8}
        zoomSpeed={0.5}
        minDistance={1.8}
        maxDistance={4}
        autoRotate={false}
      />
    </>
  );
}
