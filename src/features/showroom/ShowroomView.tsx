import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeftRight,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Cpu,
  Flame,
  Fuel,
  Globe,
  Hand,
  Info,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Skull,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  FuelType,
  GarageCar,
  ManufacturerGroup,
  RealModSpec,
  VehicleModel,
  VisualModsConfig,
} from '../../core/types';
import { GROUP_LABELS } from '../../core/vehicleRules';
import { CATALOG, CATALOG_BY_ID } from '../../data/catalog';
import { resolveVehicle3DAsset } from '../../data/chassisModels';
import { ENGINES_BY_ID } from '../../data/engines';
import { getRecommendedModsForVehicle } from '../../core/modAdvisor';
import {
  computeLiveVehicleTelemetry,
  fetchVehicleLiveWiki,
  type LiveWikiSummary,
} from '../../services/vehicleWikiApi';
import { fetchVehicleRecalls } from '../../services/nhtsaApi';
import { SketchfabViewer3D } from '../../components/three/SketchfabViewer3D';
import { RealGlbCarModel } from '../../components/three/RealGlbCarModel';
import { ItalyCostWidget } from '../../components/ItalyCostWidget';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';

interface ShowroomViewProps {
  activeVehicleId: string | null;
  paintHex: string;
  visualMods: VisualModsConfig;
  onApplyVehicle: (
    vehicleId: string,
    paintHex?: string,
    visualPatch?: Partial<VisualModsConfig>,
    preferredMode?: 'sketchfab' | 'user_photo',
  ) => void;
  onSaveToGarage: (vehicle: VehicleModel, paintHex: string) => GarageCar | null;
  isAuthenticated: boolean;
  onRequireAuth: (reason: string, afterAuth: () => void) => void;
  onOpenWikiEngine: (engineId: string, vehicleId?: string) => void;
  onOpenEuroGuide: (euroId: VehicleModel['euroClass']) => void;
  onOpenSimulator: (vehicleId: string) => void;
  onOpenCompareVs: (vehicleId: string) => void;
}

export function ShowroomView({
  activeVehicleId,
  paintHex,
  visualMods,
  onApplyVehicle,
  onSaveToGarage,
  isAuthenticated,
  onRequireAuth,
  onOpenWikiEngine,
  onOpenEuroGuide,
  onOpenSimulator,
  onOpenCompareVs,
}: ShowroomViewProps) {
  const effectiveVehicle =
    (activeVehicleId ? CATALOG_BY_ID[activeVehicleId] : null) ??
    CATALOG_BY_ID['vw-golf-5-r32'] ??
    CATALOG[0];

  const activeEngine = ENGINES_BY_ID[effectiveVehicle.engineId];
  const asset3D = resolveVehicle3DAsset(effectiveVehicle);

  const [groupFilter, setGroupFilter] = useState<'ALL' | ManufacturerGroup>('ALL');
  const [selectedBrand, setSelectedBrand] = useState<string>(effectiveVehicle.brand);
  const [selectedFuel, setSelectedFuel] = useState<'ALL' | FuelType>('ALL');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(effectiveVehicle.id);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [focus3dMode, setFocus3dMode] = useState(false);
  const [cameraResetNonce, setCameraResetNonce] = useState(0);
  const [glbTouchUnlocked, setGlbTouchUnlocked] = useState(false);

  const [liveWiki, setLiveWiki] = useState<LiveWikiSummary | null>(null);
  const [wikiLoading, setWikiLoading] = useState(false);
  const [liveRecallsCount, setLiveRecallsCount] = useState<number>(0);

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  useEffect(() => {
    setSelectedBrand(effectiveVehicle.brand);
    setSelectedVehicleId(effectiveVehicle.id);
  }, [effectiveVehicle.id, effectiveVehicle.brand]);

  useEffect(() => {
    let active = true;
    setWikiLoading(true);
    setLiveWiki(null);

    Promise.all([
      fetchVehicleLiveWiki(effectiveVehicle),
      fetchVehicleRecalls(
        effectiveVehicle.nhtsaMake,
        effectiveVehicle.nhtsaModel,
        effectiveVehicle.nhtsaYear,
        activeEngine?.euRecalls ?? [],
        effectiveVehicle.soldInUsa,
      ),
    ]).then(([wikiRes, recallRes]) => {
      if (!active) return;
      setLiveWiki(wikiRes);
      setLiveRecallsCount(recallRes.items.length);
      setWikiLoading(false);
    });

    return () => {
      active = false;
    };
  }, [effectiveVehicle, activeEngine]);

  const availableBrands = useMemo(() => {
    const filtered =
      groupFilter === 'ALL' ? CATALOG : CATALOG.filter((c) => c.group === groupFilter);
    return Array.from(new Set(filtered.map((c) => c.brand))).sort((a, b) => a.localeCompare(b));
  }, [groupFilter]);

  const availableFuelsForBrand = useMemo(() => {
    const brandCars = CATALOG.filter((c) => c.brand === selectedBrand);
    const set = new Set<FuelType>();
    for (const car of brandCars) {
      const eng = ENGINES_BY_ID[car.engineId];
      if (eng) set.add(eng.fuelType);
    }
    return Array.from(set);
  }, [selectedBrand]);

  const modelsForBrandAndFuel = useMemo(() => {
    return CATALOG.filter((c) => {
      if (c.brand !== selectedBrand) return false;
      if (selectedFuel === 'ALL') return true;
      return ENGINES_BY_ID[c.engineId]?.fuelType === selectedFuel;
    });
  }, [selectedBrand, selectedFuel]);

  const liveTelemetry = useMemo(() => {
    if (!activeEngine) return null;
    return computeLiveVehicleTelemetry(effectiveVehicle, activeEngine, visualMods, [] as RealModSpec[]);
  }, [effectiveVehicle, activeEngine, visualMods]);

  const topRecommendedMod = useMemo(() => {
    if (!activeEngine) return null;
    return getRecommendedModsForVehicle(effectiveVehicle, activeEngine)[0] ?? null;
  }, [effectiveVehicle, activeEngine]);

  const applyImmediate = (nextId: string) => {
    const chosen = CATALOG_BY_ID[nextId];
    if (!chosen) return;
    setSelectedVehicleId(chosen.id);
    onApplyVehicle(chosen.id, chosen.defaultColor, undefined, 'sketchfab');
  };

  const handleGroupChange = (nextGroup: 'ALL' | ManufacturerGroup) => {
    setGroupFilter(nextGroup);
    const pool = nextGroup === 'ALL' ? CATALOG : CATALOG.filter((c) => c.group === nextGroup);
    if (pool.length > 0) {
      setSelectedBrand(pool[0].brand);
      setSelectedFuel('ALL');
      applyImmediate(pool[0].id);
    }
  };

  const handleBrandChange = (brand: string) => {
    setSelectedBrand(brand);
    setSelectedFuel('ALL');
    const first = CATALOG.find((c) => c.brand === brand);
    if (first) applyImmediate(first.id);
  };

  const handleFuelChange = (fuel: 'ALL' | FuelType) => {
    setSelectedFuel(fuel);
    const matches = CATALOG.filter(
      (c) =>
        c.brand === selectedBrand &&
        (fuel === 'ALL' || ENGINES_BY_ID[c.engineId]?.fuelType === fuel),
    );
    if (matches.length > 0) {
      applyImmediate(matches[0].id);
    }
  };

  const handleSaveCurrent = () => {
    const saveNow = () => {
      onSaveToGarage(effectiveVehicle, paintHex);
      setSavedNotice(`${effectiveVehicle.brand} ${effectiveVehicle.model} salvata nel Garage!`);
      window.setTimeout(() => setSavedNotice(null), 3200);
    };
    if (!isAuthenticated) {
      onRequireAuth(
        `Accedi o registrati per salvare ${effectiveVehicle.brand} ${effectiveVehicle.model} nel tuo Garage personale con Cloud Sync.`,
        saveNow,
      );
      return;
    }
    saveNow();
  };

  return (
    <section className="studio-grid min-h-screen w-full bg-[#060609] px-4 pb-14 pt-32 sm:px-6 sm:pt-36">
      <div className="mx-auto max-w-7xl space-y-4">
        {/* Intestazione + selettore mobile */}
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <span
              data-showroom-kicker="true"
              className="font-mono-tech block text-[11px] uppercase tracking-[0.2em] text-cyan-400"
            >
              Showroom 3D · {CATALOG.length} Configurazioni · Telaio {effectiveVehicle.chassisId}
            </span>
            <h1 className="font-display mt-0.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {effectiveVehicle.brand} {effectiveVehicle.model}
            </h1>
          </div>
          <button
            type="button"
            data-tour="showroom-filters-mobile"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            aria-expanded={mobileFiltersOpen}
            className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-3.5 py-2 text-xs font-bold text-cyan-200 transition hover:bg-cyan-500/20 md:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>{mobileFiltersOpen ? 'Chiudi Filtri' : 'Cambia Auto'}</span>
            {mobileFiltersOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Barra Filtri compatta (1 blocco snello su desktop per tenere 3D + KPI above-the-fold a 1366x768) */}
        <div
          data-tour="showroom-filters"
          className={`glass-hud rounded-2xl p-3 ${
            mobileFiltersOpen ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="mb-2 flex items-center justify-between gap-2 border-b border-white/10 pb-2">
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => handleGroupChange('ALL')}
                className={`font-mono-tech shrink-0 cursor-pointer rounded-lg px-2.5 py-1 text-[10px] uppercase tracking-wider transition ${
                  groupFilter === 'ALL'
                    ? 'bg-cyan-400 font-bold text-black'
                    : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                Tutti ({CATALOG.length})
              </button>
              {(Object.keys(GROUP_LABELS) as ManufacturerGroup[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleGroupChange(g)}
                  className={`font-mono-tech shrink-0 cursor-pointer rounded-lg px-2.5 py-1 text-[10px] uppercase tracking-wider transition ${
                    groupFilter === g
                      ? 'bg-cyan-400 font-bold text-black'
                      : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {GROUP_LABELS[g].label}
                </button>
              ))}
            </div>
            <span className="font-mono-tech hidden shrink-0 text-[10px] uppercase tracking-widest text-cyan-300/90 md:inline">
              {asset3D.kind === 'glb'
                ? 'GLB LOCALE'
                : asset3D.kind === 'sketchfab'
                  ? '3D VERIFICATO'
                  : 'STUDIO FOTO HD'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 md:grid-cols-12">
            <div className="md:col-span-4">
              <select
                aria-label="Seleziona Brand"
                value={selectedBrand}
                onChange={(e) => handleBrandChange(e.target.value)}
                className="w-full cursor-pointer rounded-xl border border-white/10 bg-[#0d0d12] px-3 py-2 text-base text-white focus:border-cyan-400 focus:outline-none sm:text-xs"
              >
                {availableBrands.map((b) => (
                  <option key={b} value={b}>
                    Brand: {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Seleziona Alimentazione"
                value={selectedFuel}
                onChange={(e) => handleFuelChange(e.target.value as 'ALL' | FuelType)}
                className="w-full cursor-pointer rounded-xl border border-cyan-400/30 bg-[#0d0d12] px-3 py-2 text-base text-white focus:border-cyan-400 focus:outline-none sm:text-xs"
              >
                <option value="ALL">
                  Alimentazione: Tutte ({CATALOG.filter((c) => c.brand === selectedBrand).length})
                </option>
                {availableFuelsForBrand.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-5">
              <select
                aria-label="Seleziona Modello"
                value={selectedVehicleId}
                onChange={(e) => {
                  applyImmediate(e.target.value);
                  setMobileFiltersOpen(false);
                }}
                className="w-full cursor-pointer rounded-xl border border-white/10 bg-[#0d0d12] px-3 py-2 text-base text-white focus:border-cyan-400 focus:outline-none sm:text-xs"
              >
                {modelsForBrandAndFuel.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.model} · {m.powerHp} CV ({m.years})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* HERO BILANCIATO ABOVE-THE-FOLD (1366x768): 3D Stage (sx 7 col) + KPI & Azioni essenziali (dx 5 col) */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
          <div data-tour="showroom-viewer" className={`space-y-3 ${focus3dMode ? 'lg:col-span-12' : 'lg:col-span-7'}`}>
            <div
              className={`glass-hud relative w-full overflow-hidden rounded-3xl transition-all duration-300 ${
                focus3dMode
                  ? 'h-[360px] sm:h-[460px] lg:h-[560px]'
                  : 'h-[280px] sm:h-[340px] lg:h-[395px]'
              }`}
            >
              {asset3D.kind === 'glb' ? (
                <div key={`glb-${cameraResetNonce}`} className="relative h-full w-full">
                  <Canvas
                    shadows={!isMobile}
                    dpr={isMobile ? [1, 1.25] : [1, 2]}
                    camera={{ position: [4.2, 1.75, 4.4], fov: 38 }}
                  >
                    <color attach="background" args={['#060609']} />
                    <ambientLight intensity={0.45} />
                    <spotLight position={[5, 7, 5]} intensity={85} castShadow={!isMobile} />
                    <Environment resolution={128}>
                      <Lightformer
                        form="rect"
                        intensity={2.6}
                        position={[0, 5, 0]}
                        rotation={[Math.PI / 2, 0, 0]}
                        scale={[10, 3, 1]}
                      />
                    </Environment>
                    <RealGlbCarModel
                      paintHex={paintHex}
                      visualMods={visualMods}
                      brand={effectiveVehicle.brand}
                    />
                    <ContactShadows position={[0, 0.01, 0]} opacity={0.78} scale={8} blur={2} />
                    <OrbitControls
                      enablePan={false}
                      autoRotate
                      autoRotateSpeed={0.6}
                      minDistance={3.2}
                      maxDistance={9}
                    />
                  </Canvas>

                  {!glbTouchUnlocked && (
                    <div className="absolute inset-0 z-10 flex items-end justify-start p-3 md:hidden touch-pan-y">
                      <button
                        type="button"
                        onClick={() => setGlbTouchUnlocked(true)}
                        className="font-mono-tech flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-black/80 px-3 py-2 text-[11px] font-semibold text-cyan-200 backdrop-blur-md"
                      >
                        <Hand className="h-3.5 w-3.5 text-cyan-400" />
                        Ruota 3D
                      </button>
                    </div>
                  )}

                  {glbTouchUnlocked && (
                    <div className="absolute left-3 top-3 z-20 md:hidden">
                      <button
                        type="button"
                        onClick={() => setGlbTouchUnlocked(false)}
                        className="font-mono-tech flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/50 bg-black/85 px-3 py-2 text-[11px] font-semibold text-amber-200 backdrop-blur-md"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        Blocca 3D (scorri pagina)
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <SketchfabViewer3D
                  key={`sf-${effectiveVehicle.chassisId}-${cameraResetNonce}`}
                  vehicle={effectiveVehicle}
                  paintHex={effectiveVehicle.defaultColor}
                  paintAppliedNonce={0}
                  visualMods={visualMods}
                  liveWiki={liveWiki}
                  onOpenSimulator={onOpenSimulator}
                />
              )}
            </div>

            {/* Dock Orizzontale pulita: solo controlli con effetto reale e immediato */}
            <div className="flex justify-center">
              <div className="glass-hud inline-flex w-full flex-wrap items-center justify-center gap-2 rounded-2xl px-3 py-2 sm:w-auto">
                <button
                  type="button"
                  onClick={() => setCameraResetNonce((n) => n + 1)}
                  className="font-mono-tech flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-zinc-200 transition hover:border-cyan-400/50 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Camera
                </button>

                <button
                  type="button"
                  aria-pressed={focus3dMode}
                  onClick={() => setFocus3dMode((v) => !v)}
                  className={`font-mono-tech flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-[11px] font-bold transition ${
                    focus3dMode
                      ? 'border-cyan-400 bg-cyan-400 text-black'
                      : 'border-cyan-400/35 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20'
                  }`}
                >
                  {focus3dMode ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" />
                      Mostra Schede
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" />
                      Focus 3D
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* COLONNA DESTRA ABOVE-THE-FOLD: KPI ESSENZIALI + AZIONI RAPIDE */}
          {!focus3dMode && activeEngine && liveTelemetry && (
            <motion.div
              key={effectiveVehicle.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-hud flex flex-col justify-between gap-3 rounded-3xl p-4 sm:p-5 lg:col-span-5"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono-tech rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] uppercase text-zinc-300">
                    {effectiveVehicle.generation} · {effectiveVehicle.years}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenEuroGuide(effectiveVehicle.euroClass)}
                    className="font-mono-tech flex cursor-pointer items-center gap-1 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] text-cyan-200 hover:bg-cyan-500/20"
                  >
                    <Info className="h-3 w-3" />
                    {effectiveVehicle.euroClass.replace('_', ' ')}
                  </button>
                  <span
                    className={`font-mono-tech inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      activeEngine.verdictTier === 'hall_of_fame'
                        ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : activeEngine.verdictTier === 'hall_of_shame'
                          ? 'border border-rose-500/40 bg-rose-500/15 text-rose-300'
                          : 'border border-amber-500/40 bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {activeEngine.verdictTier === 'hall_of_fame' ? (
                      <Award className="h-3 w-3" />
                    ) : activeEngine.verdictTier === 'hall_of_shame' ? (
                      <Skull className="h-3 w-3" />
                    ) : (
                      <ShieldCheck className="h-3 w-3" />
                    )}
                    Affidabilità {activeEngine.reliabilityScore}/100
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-lg font-bold leading-tight text-white sm:text-xl">
                    {activeEngine.code} · {activeEngine.fuelType}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                    {effectiveVehicle.highlightNote}
                  </p>
                </div>

                {/* 4 KPI Essenziali visibili above-the-fold */}
                <div data-tour="showroom-kpi" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-xl border border-white/10 bg-black/55 p-2 text-center">
                    <p className="font-mono-tech text-[9px] uppercase text-zinc-400">Potenza</p>
                    <p className="font-mono-tech text-sm font-bold text-white">
                      {liveTelemetry.liveHp} <span className="text-[10px] text-zinc-400">CV</span>
                    </p>
                    {liveTelemetry.hpDelta > 0 && (
                      <p className="font-mono-tech text-[9px] text-emerald-400">
                        +{liveTelemetry.hpDelta} mod
                      </p>
                    )}
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/55 p-2 text-center">
                    <p className="font-mono-tech text-[9px] uppercase text-zinc-400">Coppia</p>
                    <p className="font-mono-tech text-sm font-bold text-white">
                      {liveTelemetry.liveNm} <span className="text-[10px] text-zinc-400">Nm</span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/55 p-2 text-center">
                    <p className="font-mono-tech text-[9px] uppercase text-zinc-400">0–100</p>
                    <p className="font-mono-tech text-sm font-bold text-cyan-300">
                      {liveTelemetry.live0To100}s
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/55 p-2 text-center">
                    <p className="font-mono-tech text-[9px] uppercase text-zinc-400">Affidabilità</p>
                    <p className="font-mono-tech text-sm font-bold text-emerald-300">
                      {activeEngine.reliabilityScore}/100
                    </p>
                  </div>
                </div>

                {/* Anteprima compatta Costo Reale Italia */}
                <ItalyCostWidget vehicle={effectiveVehicle} engine={activeEngine} compact />
              </div>

              {/* Azioni primarie above-the-fold: Salva nel Garage + Confronta VS + Motore 3D / Wiki */}
              <div data-tour="showroom-actions" className="space-y-2 border-t border-white/10 pt-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleSaveCurrent}
                    className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-black transition hover:bg-zinc-200"
                  >
                    {savedNotice ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-600" />
                        Salvata!
                      </>
                    ) : (
                      <>
                        {isAuthenticated ? (
                          <Plus className="h-4 w-4" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 text-zinc-700" />
                        )}
                        Salva nel Garage
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenCompareVs(effectiveVehicle.id)}
                    className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-3 py-2 text-xs font-bold text-black transition hover:brightness-110"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    Confronta VS
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenWikiEngine(activeEngine.id, effectiveVehicle.id)}
                    className="flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    <Flame className="h-3.5 w-3.5 text-amber-400" />
                    Wiki Motore
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSimulator(effectiveVehicle.id)}
                    className="flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
                  >
                    <Cpu className="h-3.5 w-3.5" />
                    Motore 3D
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* APPROFONDIMENTI SOTTO LA PIEGA: Wiki Live + Mod Consigliata + Costo Reale Italia completo */}
        {!focus3dMode && activeEngine && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="glass-hud space-y-3 rounded-2xl p-4 sm:p-5 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-tech flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-cyan-300">
                  <Globe className="h-3.5 w-3.5" />
                  Wiki Live & Bollettini Sicurezza
                </span>
                {effectiveVehicle.soldInUsa ? (
                  <span className="font-mono-tech inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/10 px-2.5 py-0.5 text-[10px] text-amber-300">
                    <ShieldAlert className="h-3 w-3" />
                    {liveRecallsCount} Richiami (EU + NHTSA USA)
                  </span>
                ) : (
                  <span className="font-mono-tech inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] text-zinc-300">
                    <ShieldAlert className="h-3 w-3 text-cyan-300" />
                    {liveRecallsCount > 0
                      ? `${liveRecallsCount} Bollettini EU (NHTSA USA N/A)`
                      : 'Modello EU · NHTSA USA N/A'}
                  </span>
                )}
              </div>

              {wikiLoading ? (
                <div className="flex items-center gap-2 py-3 text-xs text-zinc-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                  Recupero scheda Wikipedia ({effectiveVehicle.wikiSlug})...
                </div>
              ) : (
                liveWiki && (
                  <div className="rounded-xl border border-white/10 bg-black/50 p-3">
                    <span className="text-xs font-bold text-white">{liveWiki.title}</span>
                    <p className="mt-1.5 line-clamp-5 text-xs leading-relaxed text-zinc-300">
                      {liveWiki.extract}
                    </p>
                  </div>
                )
              )}

              {topRecommendedMod && (
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs">
                  <p className="font-mono-tech text-[10px] uppercase text-emerald-300">
                    Mod consigliata ({topRecommendedMod.mod.estimatedCostEur})
                  </p>
                  <p className="mt-0.5 font-semibold text-white">{topRecommendedMod.mod.name}</p>
                  <p className="mt-0.5 text-[11px] text-zinc-300">
                    {topRecommendedMod.tailoredReason}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                <Fuel className="h-3.5 w-3.5 text-cyan-400" />
                {activeEngine.engineCodes.slice(0, 5).map((c) => (
                  <span
                    key={c.code}
                    className={`font-mono-tech rounded-md px-2 py-0.5 text-[10px] ${
                      c.status === 'recommended'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : c.status === 'avoid'
                          ? 'bg-rose-500/15 text-rose-300'
                          : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {c.code}
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <ItalyCostWidget vehicle={effectiveVehicle} engine={activeEngine} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
