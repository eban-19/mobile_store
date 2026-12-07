"use client";

import React, { Component, Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Stage, useGLTF, Html } from "@react-three/drei";
import { Box, RotateCw } from "lucide-react";

function LoadedModel({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

class ModelErrorBoundary extends Component<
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
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-sm text-slate-500">
          <Box className="h-8 w-8 text-slate-400" />
          <p>Unable to load 3D model preview on this device.</p>
        </div>
      );
    }

    return this.props.children;
  }
}

export function ProductModelViewer({
  modelUrl,
  productName,
  compact = false,
}: {
  modelUrl: string;
  productName: string;
  compact?: boolean;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_35%,_#ffffff_0%,_#f1f5f9_55%,_#e2e8f0_100%)]">
      <div
        className="pointer-events-none absolute inset-x-8 bottom-3 h-6 rounded-full bg-slate-900/10 blur-md"
        aria-hidden="true"
      />
      <ModelErrorBoundary>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, 0.5, 3], fov: 45 }}
          aria-label={`3D model of ${productName}`}
        >
          <Suspense
            fallback={
              <Html center>
                <div className="rounded-xl border border-slate-200/80 bg-white/95 px-4 py-2 text-xs font-medium text-slate-700 shadow-sm backdrop-blur-xs">
                  Loading 3D model...
                </div>
              </Html>
            }
          >
            <Stage environment="city" intensity={0.75}>
              <LoadedModel url={modelUrl} />
            </Stage>
            <OrbitControls
              enablePan={false}
              enableZoom={!compact}
              enableDamping
              dampingFactor={0.08}
              autoRotate
              autoRotateSpeed={compact ? 1.8 : 1.2}
            />
          </Suspense>
        </Canvas>
      </ModelErrorBoundary>

      {!compact && (
        <div className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/85 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs backdrop-blur-md">
          <RotateCw className="h-3.5 w-3.5 text-blue-600" />
          Drag to rotate • Pinch/Scroll to zoom
        </div>
      )}
    </div>
  );
}
