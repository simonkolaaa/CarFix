import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  Activity,
  Box,
  Cpu,
  ExternalLink,
  Hand,
  Lock,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import type { EngineWiki, VehicleModel } from '../../core/types';
import {
  getPartSpecsForVehicle,
  type EnginePartId,
  type PowertrainLayout,
} from '../../data/simulatorScenarios';
import {
  buildEngineCadGlbPath,
  resolveEngineCadAsset,
  type EngineCadAssetResolution,
} from '../../data/engineCadAssets';
import { buildSketchfabEmbedUrl } from '../../services/sketchfabApi';
import { useConsentStore } from '../../state/useConsentStore';
import type { SimPartRuntimeState } from './EngineBay3D';

const DRACO_PATH = './draco/';

interface EngineCadViewerProps {
  vehicle?: VehicleModel;
  engine?: EngineWiki;
  powertrainLayout: PowertrainLayout;
  partStates: Record<EnginePartId, SimPartRuntimeState>;
  selectedPart: EnginePartId;
  exploded: boolean;
}

class CadErrorBoundary extends Component<
  { resetKey: string; fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/**
 * Carica un .glb Draco locale e applica il materiale CAD alluminio spazzolato
 * uniforme stile scansione laser industriale Artec 3D (metalness: 0.88, roughness: 0.24)
 * con rotazione naturale orizzontale.
 */
function CadAluminumModel({
  url,
  rotationEuler,
  zoomed,
  hasFault,
}: {
  url: string;
  rotationEuler: [number, number, number];
  zoomed: boolean;
  hasFault: boolean;
}) {
  const { scene } = useGLTF(url, DRACO_PATH);

  const cadScene = useMemo(() => {
    const clone = scene.clone(true);
    const cadMat = new THREE.MeshStandardMaterial({
      color: hasFault ? '#d4b8bc' : '#cfd6df',
      metalness: 0.88,
      roughness: 0.24,
      emissive: hasFault ? new THREE.Color('#3b0a14') : new THREE.Color('#07131c'),
      emissiveIntensity: hasFault ? 0.35 : 0.14,
    });

    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.geometry && !mesh.geometry.attributes.normal) {
          mesh.geometry.computeVertexNormals();
        }
        mesh.material = cadMat;
      }
    });
    return clone;
  }, [scene, hasFault]);

  return (
    <group rotation={rotationEuler} scale={zoomed ? 1.24 : 1.0}>
      <primitive object={cadScene} />
    </group>
  );
}

function CameraResetHelper({
  controlsRef,
  resetNonce,
}: {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  resetNonce: number;
}) {
  const { camera } = useThree();

  useEffect(() => {
    if (resetNonce === 0) return;
    camera.position.set(2.9, 1.85, 3.35);
    camera.lookAt(0, 0, 0);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  }, [camera, controlsRef, resetNonce]);

  return null;
}

function SketchfabCadFallback({
  asset,
  touchUnlocked,
  onToggleTouch,
}: {
  asset: EngineCadAssetResolution;
  touchUnlocked: boolean;
  onToggleTouch: (v: boolean) => void;
}) {
  const { consent, revocationNonce, setSketchfabRemembered } = useConsentStore();
  const [oneTimeUnlocked, setOneTimeUnlocked] = useState(false);
  const [rememberChoice, setRememberChoice] = useState(false);

  useEffect(() => {
    if (revocationNonce > 0) setOneTimeUnlocked(false);
  }, [revocationNonce]);

  // Se non esiste un UID Sketchfab verificato con esattamente questo frazionamento (es. L5 senza l5.glb)
  if (!asset.sketchfabUid) {
    return (
      <div
        data-cad-sketchfab-gate="local-only-slot"
        className="studio-grid flex h-full w-full items-center justify-center bg-[#0a0f18] p-4"
      >
        <div className="w-full max-w-sm rounded-2xl border border-cyan-400/25 bg-[#060910]/90 p-5 text-center shadow-2xl backdrop-blur-xl">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-500/10 text-cyan-300">
            <Cpu className="h-5 w-5" />
          </div>
          <p className="font-display mt-2.5 text-sm font-bold text-white">{asset.label}</p>
          <p className="font-mono-tech mt-1 text-[10px] uppercase tracking-wider text-cyan-300">
            Architettura {asset.layout} · Modello CAD Dedicato
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-zinc-300">
            Per garantire fedeltà meccanica (mai cilindri errati), inserisci la scansione Draco in{' '}
            <code className="text-cyan-300">public/models/engine-cad/{asset.localGlbFile}</code>.
          </p>
        </div>
      </div>
    );
  }

  const isConsented = consent.sketchfabRemembered || oneTimeUnlocked;

  if (!isConsented) {
    return (
      <div
        data-cad-sketchfab-gate="locked"
        className="studio-grid flex h-full w-full items-center justify-center bg-[#0a0f18] p-4"
      >
        <div className="w-full max-w-sm rounded-2xl border border-cyan-400/25 bg-[#060910]/90 p-4 text-center shadow-2xl backdrop-blur-xl">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1">
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" />
            <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-cyan-200">
              CAD 3D {asset.layout} · Fallback Sketchfab
            </span>
          </div>
          <p className="font-display mt-2.5 text-sm font-bold text-white">{asset.label}</p>
          <p className="font-mono-tech text-[10px] text-cyan-300/90">{asset.sketchfabLabel}</p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-300">
            Modello locale <code className="text-cyan-300">{asset.localGlbFile}</code> non ancora
            presente. Carica il CAD verificato su <strong>Sketchfab</strong> (trasmette l’IP a
            Sketchfab e può usare cookie di terze parti).
          </p>
          <button
            type="button"
            onClick={() => {
              if (rememberChoice) setSketchfabRemembered(true);
              else setOneTimeUnlocked(true);
            }}
            className="mt-3 flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-cyan-400 px-3 py-2 text-xs font-bold text-black transition hover:bg-cyan-300"
          >
            <Box className="h-4 w-4" />
            Carica modello CAD 3D (Sketchfab)
          </button>
          <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-[11px] text-zinc-300 select-none">
            <input
              type="checkbox"
              checked={rememberChoice}
              onChange={(e) => setRememberChoice(e.target.checked)}
              className="h-3.5 w-3.5 accent-cyan-400"
            />
            <span>Ricorda la mia scelta</span>
          </label>
        </div>
      </div>
    );
  }

  return (
    <div data-cad-sketchfab-gate="unlocked" className="relative h-full w-full bg-[#0a0f18]">
      <iframe
        key={asset.sketchfabUid}
        title={`CAD 3D ${asset.label}`}
        src={buildSketchfabEmbedUrl(asset.sketchfabUid)}
        className="absolute -top-12 left-0 h-[calc(100%+6rem)] w-full border-0 bg-[#0a0f18]"
        allow="autoplay; fullscreen; xr-spatial-tracking"
        allowFullScreen
      />
      {!touchUnlocked && (
        <div className="absolute inset-0 z-15 flex items-end justify-start p-3 md:hidden touch-pan-y">
          <button
            type="button"
            onClick={() => onToggleTouch(true)}
            className="font-mono-tech flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-black/85 px-3 py-1.5 text-[10px] font-semibold text-cyan-200 backdrop-blur-md"
          >
            <Hand className="h-3.5 w-3.5 text-cyan-400" />
            Ruota CAD 3D
          </button>
        </div>
      )}
      {touchUnlocked && (
        <div className="pointer-events-auto absolute left-3 top-14 z-25 md:hidden">
          <button
            type="button"
            onClick={() => onToggleTouch(false)}
            className="font-mono-tech flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/50 bg-black/85 px-2.5 py-1.5 text-[10px] font-semibold text-amber-200 backdrop-blur-md"
          >
            <Lock className="h-3.5 w-3.5" />
            Blocca CAD
          </button>
        </div>
      )}
    </div>
  );
}

export function EngineCadViewer({
  vehicle,
  engine,
  powertrainLayout,
  partStates,
  selectedPart,
  exploded,
}: EngineCadViewerProps) {
  const partSpecs = useMemo(
    () => getPartSpecsForVehicle(vehicle, engine, powertrainLayout),
    [vehicle, engine, powertrainLayout],
  );
  const activeSpec = partSpecs[selectedPart];
  const activeState = partStates[selectedPart];
  const hasFault = activeState.faulty || activeState.disconnected || activeState.removed;

  const asset = useMemo(
    () => resolveEngineCadAsset(selectedPart, powertrainLayout, vehicle, engine),
    [selectedPart, powertrainLayout, vehicle, engine],
  );

  const glbUrl = buildEngineCadGlbPath(asset.localGlbFile);
  const [autoRotate, setAutoRotate] = useState(true);
  const [resetNonce, setResetNonce] = useState(0);
  const [touchUnlocked, setTouchUnlocked] = useState(false);
  const [localGlbAvailable, setLocalGlbAvailable] = useState<boolean>(asset.hasBundledLocalGlb);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useEffect(() => {
    let active = true;
    if (asset.hasBundledLocalGlb) {
      setLocalGlbAvailable(true);
      return;
    }
    setLocalGlbAvailable(false);
    fetch(glbUrl, { method: 'HEAD' })
      .then((res) => {
        if (!active) return;
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        const isBinary = res.ok && !ct.includes('text/html');
        setLocalGlbAvailable(isBinary);
      })
      .catch(() => {
        if (active) setLocalGlbAvailable(false);
      });
    return () => {
      active = false;
    };
  }, [glbUrl, asset.hasBundledLocalGlb]);

  const liveVoltage = activeState.removed
    ? '0.0 V (smontato)'
    : activeState.disconnected
      ? '0.0 V (aperto)'
      : activeState.faulty
        ? activeSpec.faultVoltage
        : activeSpec.healthyVoltage;

  const liveOhms = activeState.removed
    ? '∞ Ω'
    : activeState.disconnected
      ? '∞ Ω'
      : activeState.faulty
        ? activeSpec.faultOhms
        : activeSpec.healthyOhms;

  const fallbackView = (
    <SketchfabCadFallback
      asset={asset}
      touchUnlocked={touchUnlocked}
      onToggleTouch={setTouchUnlocked}
    />
  );

  return (
    <div
      data-engine-cad-viewer="true"
      data-cad-part-id={selectedPart}
      data-cad-layout={asset.layout}
      data-cad-file={asset.localGlbFile}
      data-cad-source={localGlbAvailable ? 'local-glb' : 'sketchfab-fallback'}
      className="relative h-full w-full overflow-hidden bg-[#0a0f18]"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 38%, rgba(28, 40, 62, 0.72) 0%, #0a0f18 65%, #060910 100%)',
      }}
    >
      {/* Palco 3D CAD sempre su sfondo scuro studio #0a0f18 (Canvas trasparente) */}
      {localGlbAvailable ? (
        <CadErrorBoundary resetKey={glbUrl} fallback={fallbackView}>
          <div className="relative h-full w-full bg-transparent">
            <Canvas
              dpr={[1, 1.5]}
              camera={{ position: [2.9, 1.85, 3.35], fov: 36, near: 0.1, far: 60 }}
              gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
              style={{ background: 'transparent' }}
            >
              {/* Illuminazione studio industriale a 3 punti + rim light ciano */}
              <ambientLight intensity={0.48} color="#cbd5e1" />
              <hemisphereLight args={['#e2e8f0', '#0a0f18', 0.9]} />
              <directionalLight position={[5, 6, 5]} intensity={2.4} color="#f8fafc" />
              <directionalLight position={[-5, 2.5, 3]} intensity={1.15} color="#bae6fd" />
              <directionalLight position={[-2, 4, -6]} intensity={2.15} color="#38bdf8" />
              <pointLight position={[0, -3, 2]} intensity={0.75} color="#94a3b8" />

              <Suspense fallback={null}>
                <CadAluminumModel
                  url={glbUrl}
                  rotationEuler={asset.rotationEuler}
                  zoomed={exploded}
                  hasFault={hasFault}
                />
                <ContactShadows
                  position={[0, -1.25, 0]}
                  opacity={0.45}
                  scale={8}
                  blur={2.4}
                  far={3.5}
                />
              </Suspense>

              <OrbitControls
                ref={controlsRef}
                makeDefault
                enablePan={false}
                enableDamping
                dampingFactor={0.07}
                autoRotate={autoRotate}
                autoRotateSpeed={1.1}
                minDistance={1.6}
                maxDistance={6.8}
              />
              <CameraResetHelper controlsRef={controlsRef} resetNonce={resetNonce} />
            </Canvas>

            {/* Controlli discreti CAD (Auto-rotazione & Reset Camera) */}
            <div className="pointer-events-auto absolute right-3 top-14 z-20 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                aria-label="Attiva o ferma rotazione CAD"
                title={autoRotate ? 'Ferma rotazione' : 'Ruota CAD'}
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition ${
                  autoRotate
                    ? 'border-cyan-400/60 bg-cyan-400/20 text-cyan-200'
                    : 'border-white/15 bg-black/75 text-zinc-300 hover:text-white'
                }`}
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setResetNonce((n) => n + 1)}
                aria-label="Reset Camera CAD"
                title="Reset Camera CAD"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-black/75 text-zinc-300 transition hover:border-cyan-400/60 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            {!touchUnlocked && (
              <div className="absolute inset-0 z-15 flex items-end justify-start p-3 pb-14 md:hidden touch-pan-y">
                <button
                  type="button"
                  onClick={() => setTouchUnlocked(true)}
                  className="font-mono-tech flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-black/80 px-3 py-1.5 text-[10px] font-semibold text-cyan-200 backdrop-blur-md"
                >
                  <Hand className="h-3.5 w-3.5 text-cyan-400" />
                  Ruota CAD 3D
                </button>
              </div>
            )}
            {touchUnlocked && (
              <div className="pointer-events-auto absolute left-3 top-14 z-25 md:hidden">
                <button
                  type="button"
                  onClick={() => setTouchUnlocked(false)}
                  className="font-mono-tech flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/50 bg-black/85 px-2.5 py-1.5 text-[10px] font-semibold text-amber-200 backdrop-blur-md"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Blocca CAD
                </button>
              </div>
            )}
          </div>
        </CadErrorBoundary>
      ) : (
        fallbackView
      )}

      {/* Pillola discreta in basso: SOLO valori live Multimetro + micro-attribuzione Artec 3D */}
      <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-20 flex flex-wrap items-center justify-between gap-2">
        <div
          data-cad-multimeter-pill="true"
          className="pointer-events-auto inline-flex max-w-full flex-wrap items-center gap-2.5 rounded-full border border-white/15 bg-black/80 px-3 py-1.5 backdrop-blur-md"
        >
          <span className="font-mono-tech inline-flex items-center gap-1 text-[10px] font-bold">
            <Zap className="h-3 w-3 text-amber-300" />
            <span className={hasFault ? 'text-rose-300' : 'text-emerald-300'}>{liveVoltage}</span>
          </span>
          <span className="h-3 w-px bg-white/15" aria-hidden="true" />
          <span className="font-mono-tech inline-flex items-center gap-1 text-[10px] font-bold">
            <Activity className="h-3 w-3 text-cyan-300" />
            <span className={hasFault ? 'text-rose-300' : 'text-cyan-200'}>{liveOhms}</span>
          </span>
        </div>

        {asset.isArtecScan && (
          <a
            href={asset.artecSourceUrl ?? 'https://www.artec3d.com/3d-models'}
            target="_blank"
            rel="noreferrer"
            className="font-mono-tech pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/70 px-2.5 py-1 text-[9px] text-zinc-400 backdrop-blur-md transition hover:border-cyan-400/50 hover:text-cyan-200"
          >
            <span>3D Scan by Artec 3D (CC BY 4.0)</span>
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
        )}
      </div>
    </div>
  );
}
