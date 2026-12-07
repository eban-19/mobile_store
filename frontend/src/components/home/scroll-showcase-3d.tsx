"use client";

import React, { Component, Suspense, useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sparkles, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { HeroBackgroundTheme, HeroVisualMode } from "@/lib/types";

interface ScrollShowcaseProps {
  heroRef: React.RefObject<HTMLElement | null>;
  heroVisualMode?: HeroVisualMode;
  backgroundTheme?: HeroBackgroundTheme;
  enableParticles?: boolean;
  scrollRotationSpeed?: number;
  modelUrl?: string | null;
  imageUrl?: string | null;
}

const THEME_CONFIG: Record<
  HeroBackgroundTheme,
  {
    gradientClass: string;
    primaryHex: string;
    secondaryHex: string;
    screenMidHex: string;
  }
> = {
  AURORA_BLUE: {
    gradientClass:
      "bg-[radial-gradient(ellipse_at_top_right,_rgba(37,99,235,0.36),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(14,165,233,0.24),_transparent_50%)]",
    primaryHex: "#3b82f6",
    secondaryHex: "#38bdf8",
    screenMidHex: "#1d4ed8",
  },
  EMERALD_TECH: {
    gradientClass:
      "bg-[radial-gradient(ellipse_at_top_right,_rgba(16,185,129,0.34),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(20,184,166,0.22),_transparent_50%)]",
    primaryHex: "#10b981",
    secondaryHex: "#2dd4bf",
    screenMidHex: "#059669",
  },
  SUNSET_GOLD: {
    gradientClass:
      "bg-[radial-gradient(ellipse_at_top_right,_rgba(245,158,11,0.32),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(244,63,94,0.22),_transparent_50%)]",
    primaryHex: "#f59e0b",
    secondaryHex: "#fb7185",
    screenMidHex: "#d97706",
  },
  MIDNIGHT_PURPLE: {
    gradientClass:
      "bg-[radial-gradient(ellipse_at_top_right,_rgba(139,92,246,0.36),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(59,130,246,0.24),_transparent_50%)]",
    primaryHex: "#8b5cf6",
    secondaryHex: "#60a5fa",
    screenMidHex: "#6d28d9",
  },
};

function useScrollProgress(heroRef: React.RefObject<HTMLElement | null>) {
  const progressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const updateScroll = () => {
      const el = heroRef.current;
      if (!el) {
        const max = Math.max(1, window.innerHeight);
        progressRef.current = Math.min(1, Math.max(0, window.scrollY / max));
        return;
      }

      const rect = el.getBoundingClientRect();
      const totalTravel = Math.max(1, rect.height);
      const scrolled = Math.max(0, -rect.top);
      progressRef.current = Math.min(1, scrolled / totalTravel);
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, [heroRef]);

  return { progressRef, pointerRef };
}

function ProceduralFlagshipPhone({
  progressRef,
  pointerRef,
  scrollRotationSpeed,
  theme,
}: {
  progressRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  scrollRotationSpeed: number;
  theme: (typeof THEME_CONFIG)[HeroBackgroundTheme];
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ringOneRef = useRef<THREE.Mesh>(null);
  const ringTwoRef = useRef<THREE.Mesh>(null);

  const screenTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");

    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 512, 1024);
      grad.addColorStop(0, "#0f172a");
      grad.addColorStop(0.45, theme.screenMidHex);
      grad.addColorStop(0.8, theme.secondaryHex);
      grad.addColorStop(1, "#020617");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 1024);

      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(256, 540, 90 + i * 52, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, [theme.screenMidHex, theme.secondaryHex]);

  useEffect(() => {
    return () => {
      screenTexture.dispose();
    };
  }, [screenTexture]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const scroll = progressRef.current;

    if (groupRef.current) {
      const targetRotY =
        -0.35 + scroll * Math.PI * scrollRotationSpeed + pointerRef.current.x * 0.18;
      const targetRotX = 0.12 - scroll * 0.25 + pointerRef.current.y * 0.1;
      const targetY = Math.sin(t * 1.2) * 0.08 - scroll * 0.35;

      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotY,
        Math.min(1, delta * 4.5)
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetRotX,
        Math.min(1, delta * 4.5)
      );
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        targetY,
        Math.min(1, delta * 4.5)
      );
    }

    if (ringOneRef.current) {
      ringOneRef.current.rotation.z = t * 0.22 + scroll * 1.6;
      ringOneRef.current.rotation.x = 1.1 + scroll * 0.4;
    }

    if (ringTwoRef.current) {
      ringTwoRef.current.rotation.z = -t * 0.16 - scroll * 1.2;
      ringTwoRef.current.rotation.y = 0.6 + scroll * 0.5;
    }
  });

  return (
    <group position={[1.45, 0, 0]}>
      <Float speed={1.6} rotationIntensity={0.18} floatIntensity={0.35}>
        <group ref={groupRef} scale={1.08}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.38, 2.82, 0.14]} />
            <meshStandardMaterial
              color="#1e293b"
              metalness={0.88}
              roughness={0.22}
            />
          </mesh>

          <mesh position={[0, 0, 0.074]}>
            <planeGeometry args={[1.26, 2.68]} />
            <meshStandardMaterial
              map={screenTexture}
              emissive={theme.screenMidHex}
              emissiveIntensity={0.45}
              roughness={0.15}
              metalness={0.1}
            />
          </mesh>

          <mesh position={[0, 1.18, 0.078]}>
            <boxGeometry args={[0.36, 0.09, 0.01]} />
            <meshStandardMaterial color="#020617" roughness={0.4} />
          </mesh>

          <mesh position={[0, 0, -0.074]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[1.28, 2.7]} />
            <meshStandardMaterial
              color="#0f172a"
              metalness={0.65}
              roughness={0.28}
            />
          </mesh>

          <mesh position={[0.31, 0.88, -0.095]}>
            <boxGeometry args={[0.56, 0.62, 0.05]} />
            <meshStandardMaterial
              color="#1e293b"
              metalness={0.8}
              roughness={0.2}
            />
          </mesh>

          {[
            [0.43, 1.03, -0.125],
            [0.43, 0.75, -0.125],
            [0.19, 0.89, -0.125],
          ].map((pos, idx) => (
            <mesh
              key={idx}
              position={pos as [number, number, number]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.105, 0.105, 0.04, 24]} />
              <meshStandardMaterial
                color="#020617"
                metalness={0.95}
                roughness={0.12}
              />
            </mesh>
          ))}
        </group>
      </Float>

      <mesh ref={ringOneRef} position={[0, 0, -0.6]}>
        <torusGeometry args={[2.15, 0.014, 16, 100]} />
        <meshStandardMaterial
          color={theme.primaryHex}
          emissive={theme.primaryHex}
          emissiveIntensity={1.4}
          transparent
          opacity={0.55}
        />
      </mesh>

      <mesh ref={ringTwoRef} position={[0, 0, -0.8]}>
        <torusGeometry args={[2.65, 0.01, 16, 100]} />
        <meshStandardMaterial
          color={theme.secondaryHex}
          emissive={theme.secondaryHex}
          emissiveIntensity={1.1}
          transparent
          opacity={0.35}
        />
      </mesh>
    </group>
  );
}

function CustomHeroModel({
  modelUrl,
  progressRef,
  pointerRef,
  scrollRotationSpeed,
  theme,
}: {
  modelUrl: string;
  progressRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  scrollRotationSpeed: number;
  theme: (typeof THEME_CONFIG)[HeroBackgroundTheme];
}) {
  const { scene } = useGLTF(modelUrl);
  const groupRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);

  const normalizedScale = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    return 2.6 / maxDim;
  }, [scene]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const scroll = progressRef.current;

    if (groupRef.current) {
      const targetRotY =
        -0.35 + scroll * Math.PI * scrollRotationSpeed + pointerRef.current.x * 0.22;
      const targetRotX = 0.08 - scroll * 0.22 + pointerRef.current.y * 0.12;
      const targetY = Math.sin(t * 1.1) * 0.08 - scroll * 0.3;

      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotY,
        Math.min(1, delta * 5)
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetRotX,
        Math.min(1, delta * 5)
      );
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        targetY,
        Math.min(1, delta * 5)
      );
    }

    if (haloRef.current) {
      haloRef.current.rotation.z = t * 0.2 + scroll * 1.4;
      haloRef.current.rotation.x = 1.15 + scroll * 0.35;
    }
  });

  return (
    <group position={[1.45, 0, 0]}>
      <Float speed={1.5} rotationIntensity={0.16} floatIntensity={0.32}>
        <group ref={groupRef} scale={normalizedScale}>
          <primitive object={scene} />
        </group>
      </Float>
      <mesh ref={haloRef} position={[0, 0, -0.7]}>
        <torusGeometry args={[2.25, 0.012, 16, 100]} />
        <meshStandardMaterial
          color={theme.primaryHex}
          emissive={theme.primaryHex}
          emissiveIntensity={1.35}
          transparent
          opacity={0.48}
        />
      </mesh>
    </group>
  );
}

function AnimatedBackgroundField({
  progressRef,
  theme,
}: {
  progressRef: React.MutableRefObject<number>;
  theme: (typeof THEME_CONFIG)[HeroBackgroundTheme];
}) {
  const fieldRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!fieldRef.current) return;
    const scroll = progressRef.current;
    fieldRef.current.rotation.y = state.clock.elapsedTime * 0.03 + scroll * 0.45;
    fieldRef.current.position.y = THREE.MathUtils.lerp(
      fieldRef.current.position.y,
      scroll * 0.8,
      Math.min(1, delta * 3)
    );
  });

  return (
    <group ref={fieldRef}>
      <Sparkles
        count={85}
        scale={[14, 8, 6]}
        size={2.2}
        speed={0.35}
        opacity={0.55}
        color={theme.primaryHex}
      />
      <Sparkles
        count={45}
        scale={[12, 7, 5]}
        size={1.6}
        speed={0.25}
        opacity={0.4}
        color={theme.secondaryHex}
      />
    </group>
  );
}

class SceneErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

export function ScrollShowcase3D({
  heroRef,
  heroVisualMode = "PROCEDURAL_3D",
  backgroundTheme = "AURORA_BLUE",
  enableParticles = true,
  scrollRotationSpeed = 1.45,
  modelUrl,
  imageUrl,
}: ScrollShowcaseProps) {
  const { progressRef, pointerRef } = useScrollProgress(heroRef);
  const theme = THEME_CONFIG[backgroundTheme] ?? THEME_CONFIG.AURORA_BLUE;

  const showCanvas =
    enableParticles ||
    heroVisualMode === "PROCEDURAL_3D" ||
    (heroVisualMode === "CUSTOM_MODEL_3D" && Boolean(modelUrl));

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <div className={`absolute inset-0 ${theme.gradientClass}`} />
      {/* Subtle architectural perspective grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_70%_45%,black_25%,transparent_75%)]" />

      {heroVisualMode === "IMAGE" && imageUrl && (
        <div className="absolute inset-y-0 right-0 w-full lg:w-1/2 opacity-40 sm:opacity-65 lg:opacity-85">
          <Image
            src={imageUrl}
            alt="Storefront hero visual"
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover object-center"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/60 to-transparent" />
        </div>
      )}

      {showCanvas && (
        <SceneErrorBoundary>
          <Canvas
            dpr={[1, 1.75]}
            camera={{ position: [0, 0, 6.2], fov: 42 }}
            gl={{
              alpha: true,
              antialias: true,
              powerPreference: "high-performance",
            }}
            className="h-full w-full opacity-55 sm:opacity-80 lg:opacity-95"
          >
            <ambientLight intensity={0.85} />
            <directionalLight
              position={[5, 6, 5]}
              intensity={2.4}
              color="#ffffff"
            />
            <directionalLight
              position={[-5, 3, -4]}
              intensity={1.1}
              color={theme.secondaryHex}
            />
            <pointLight
              position={[-4, -2, 3]}
              intensity={1.9}
              color={theme.primaryHex}
            />
            <pointLight
              position={[3, 2, -2]}
              intensity={1.5}
              color={theme.secondaryHex}
            />

            {enableParticles && (
              <AnimatedBackgroundField progressRef={progressRef} theme={theme} />
            )}

            <Suspense fallback={null}>
              {heroVisualMode === "CUSTOM_MODEL_3D" && modelUrl ? (
                <CustomHeroModel
                  modelUrl={modelUrl}
                  progressRef={progressRef}
                  pointerRef={pointerRef}
                  scrollRotationSpeed={scrollRotationSpeed}
                  theme={theme}
                />
              ) : heroVisualMode === "PROCEDURAL_3D" ? (
                <ProceduralFlagshipPhone
                  progressRef={progressRef}
                  pointerRef={pointerRef}
                  scrollRotationSpeed={scrollRotationSpeed}
                  theme={theme}
                />
              ) : null}
            </Suspense>
          </Canvas>
        </SceneErrorBoundary>
      )}
    </div>
  );
}
