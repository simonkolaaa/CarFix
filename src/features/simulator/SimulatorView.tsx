import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Box,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Layers,
  Play,
  Power,
  ScanLine,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  Unplug,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  ENGINE_PART_LIST,
  getPartSpecsForVehicle,
  getPowertrainLayoutFromFuel,
  getScenariosForVehicle,
  type EnginePartId,
  type PowertrainLayout,
  type SimulatorScenario,
} from '../../data/simulatorScenarios';
import { CATALOG, CATALOG_BY_ID } from '../../data/catalog';
import { ENGINES_BY_ID } from '../../data/engines';
import type { EngineWiki, VehicleModel } from '../../core/types';
import { EngineBay3D, type SimPartRuntimeState } from '../../components/three/EngineBay3D';
import { DynoChart } from '../../components/DynoChart';
import { VehiclePicker } from '../../components/VehiclePicker';

interface SimulatorViewProps {
  initialVehicleId?: string | null;
}

function buildInitialPartStates(
  scenario: SimulatorScenario,
): Record<EnginePartId, SimPartRuntimeState> {
  const result = {} as Record<EnginePartId, SimPartRuntimeState>;
  for (const part of ENGINE_PART_LIST) {
    result[part.id] = {
      faulty: Boolean(scenario.initialFaults[part.id]),
      disconnected: false,
      removed: false,
      upgraded: false,
    };
  }
  return result;
}

export function computeSimulatorTelemetry(
  baseHp: number,
  baseNm: number,
  layout: PowertrainLayout,
  partStates: Record<EnginePartId, SimPartRuntimeState>,
  ignitionOn: boolean,
  engineRunning: boolean,
  throttleRpm: number,
  activeScenario?: SimulatorScenario,
  vehicle?: VehicleModel,
  engine?: EngineWiki,
) {
  const specs = Object.values(getPartSpecsForVehicle(vehicle, engine, layout));
  const isAspirated = vehicle?.aspiration === 'aspirato';
  let hpBonus = 0;
  let nmBonus = 0;
  let boostBonus = 0;
  let iatBonus = 0;
  const activeDtcs: Array<{ partId: EnginePartId; code: string; reason: string }> = [];

  for (const spec of specs) {
    const st = partStates[spec.id];
    if (st.upgraded && !st.faulty && !st.disconnected && !st.removed) {
      hpBonus += spec.hpDelta;
      nmBonus += spec.nmDelta;
      boostBonus += spec.boostDeltaBar;
      iatBonus += spec.iatDeltaC;
    }
    if (st.faulty) {
      const isScenarioPart = Boolean(activeScenario?.initialFaults[spec.id]);
      activeDtcs.push({
        partId: spec.id,
        code: isScenarioPart && activeScenario?.dtcCode ? activeScenario.dtcCode : spec.faultDtc,
        reason: isScenarioPart && activeScenario ? activeScenario.title : spec.faultTitle,
      });
    } else if (st.disconnected || st.removed) {
      activeDtcs.push({
        partId: spec.id,
        code: spec.faultDtc,
        reason: `${spec.shortLabel}: connettore scollegato o componente smontato`,
      });
    }
  }

  const batteryDown =
    partStates.battery.faulty || partStates.battery.disconnected || partStates.battery.removed;
  const cannotRun =
    batteryDown ||
    partStates.timing.removed ||
    partStates.block.removed ||
    partStates.coils.disconnected ||
    partStates.coils.removed;

  const actualRunning = ignitionOn && engineRunning && !cannotRun;
  const rpm = actualRunning ? throttleRpm : 0;
  const loadRatio = actualRunning ? Math.max(0.15, (rpm - 850) / 5650) : 0;

  const peakHp = Math.max(
    40,
    Math.round((baseHp + hpBonus) * (partStates.turbo.faulty ? 0.68 : 1)),
  );
  const peakNm = Math.max(
    80,
    Math.round((baseNm + nmBonus) * (partStates.turbo.faulty ? 0.72 : 1)),
  );
  const currentBoost: number | null =
    isAspirated || layout === 'elettrico'
      ? null
      : actualRunning && !partStates.turbo.removed
        ? Number(((0.95 + boostBonus) * loadRatio - (partStates.turbo.faulty ? 0.4 : 0)).toFixed(2))
        : 0;
  const oilPressureBar =
    actualRunning && layout !== 'elettrico'
      ? partStates.timing.faulty
        ? 0.7
        : Number((1.9 + (rpm / 6500) * 3.1).toFixed(1))
      : 0;
  const iatCelsius = actualRunning ? Math.round(42 + loadRatio * 24 + iatBonus) : 22;
  const voltage = !ignitionOn
    ? 0
    : actualRunning
      ? layout === 'elettrico'
        ? 398
        : 14.3
      : partStates.battery.faulty
        ? 10.8
        : partStates.battery.upgraded
          ? 13.4
          : 12.6;

  return {
    actualRunning,
    cannotRun,
    rpm,
    peakHp,
    peakNm,
    currentBoost,
    oilPressureBar,
    iatCelsius,
    voltage,
    activeDtcs,
  };
}

export function SimulatorView({ initialVehicleId }: SimulatorViewProps) {
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    initialVehicleId && CATALOG_BY_ID[initialVehicleId] ? initialVehicleId : 'vw-golf-5-gti',
  );

  const selectedVehicle = CATALOG_BY_ID[selectedVehicleId] ?? CATALOG[0];
  const selectedEngine = ENGINES_BY_ID[selectedVehicle.engineId];

  const vehicleScenarios = useMemo(
    () => getScenariosForVehicle(selectedVehicle, selectedEngine),
    [selectedVehicle, selectedEngine],
  );

  const [scenarioId, setScenarioId] = useState<string>('free-dyno');

  const scenario =
    vehicleScenarios.find((s) => s.id === scenarioId) ?? vehicleScenarios[0];

  const powertrainLayout: PowertrainLayout = getPowertrainLayoutFromFuel(
    selectedEngine?.fuelType ?? 'Benzina',
  );
  const paintHex = selectedVehicle.defaultColor;
  const displayVehicleName = `${selectedVehicle.brand} ${selectedVehicle.model}`;
  const baseHp = selectedVehicle.powerHp;
  const baseNm = selectedVehicle.torqueNm;

  const partSpecsById = useMemo(
    () => getPartSpecsForVehicle(selectedVehicle, selectedEngine, powertrainLayout),
    [selectedVehicle, selectedEngine, powertrainLayout],
  );
  const partSpecList = useMemo(() => Object.values(partSpecsById), [partSpecsById]);

  const [partStates, setPartStates] = useState<Record<EnginePartId, SimPartRuntimeState>>(() =>
    buildInitialPartStates(vehicleScenarios[0]),
  );
  const [selectedPart, setSelectedPart] = useState<EnginePartId>('block');
  const [cameraMode, setCameraMode] = useState<'top_electude' | 'cad_3d'>('top_electude');
  const [exploded, setExploded] = useState(false);

  const [ignitionOn, setIgnitionOn] = useState(true);
  const [engineRunning, setEngineRunning] = useState(true);
  const [throttleRpm, setThrottleRpm] = useState(1100);
  const [benchTab, setBenchTab] = useState<'parts' | 'obd' | 'multimeter'>('parts');
  const [dtcClearedNotice, setDtcClearedNotice] = useState<string | null>(null);
  const [mobileSelectorsOpen, setMobileSelectorsOpen] = useState(false);

  // Sincronizza cambio auto proveniente dall'esterno (Showroom / Garage / VS)
  useEffect(() => {
    if (initialVehicleId && CATALOG_BY_ID[initialVehicleId]) {
      const nextCar = CATALOG_BY_ID[initialVehicleId];
      const nextEng = ENGINES_BY_ID[nextCar.engineId];
      const nextList = getScenariosForVehicle(nextCar, nextEng);
      setSelectedVehicleId(nextCar.id);
      setScenarioId(nextList[0].id);
      setPartStates(buildInitialPartStates(nextList[0]));
      setDtcClearedNotice(null);
    }
  }, [initialVehicleId]);

  const handleSelectVehicle = (nextVehicleId: string) => {
    const nextCar = CATALOG_BY_ID[nextVehicleId];
    if (!nextCar) return;
    const nextEng = ENGINES_BY_ID[nextCar.engineId];
    const nextList = getScenariosForVehicle(nextCar, nextEng);
    setSelectedVehicleId(nextCar.id);
    setScenarioId(nextList[0].id);
    setPartStates(buildInitialPartStates(nextList[0]));
    setThrottleRpm(1100);
    setIgnitionOn(true);
    setEngineRunning(true);
    setDtcClearedNotice(null);
  };

  const handleSelectScenario = (nextId: string) => {
    const next = vehicleScenarios.find((s) => s.id === nextId);
    if (!next) return;
    setScenarioId(next.id);
    setPartStates(buildInitialPartStates(next));
    setThrottleRpm(1100);
    setIgnitionOn(true);
    setEngineRunning(true);
    setDtcClearedNotice(null);
    const firstFault = (Object.keys(next.initialFaults) as EnginePartId[]).find(
      (k) => next.initialFaults[k],
    );
    setSelectedPart(firstFault ?? 'block');
  };

  const updatePart = (id: EnginePartId, patch: Partial<SimPartRuntimeState>) => {
    setPartStates((prev) => ({
      ...prev,
      [id]: { ...prev[id], ...patch },
    }));
  };

  const telemetry = useMemo(
    () =>
      computeSimulatorTelemetry(
        baseHp,
        baseNm,
        powertrainLayout,
        partStates,
        ignitionOn,
        engineRunning,
        throttleRpm,
        scenario,
        selectedVehicle,
        selectedEngine,
      ),
    [
      baseHp,
      baseNm,
      powertrainLayout,
      partStates,
      ignitionOn,
      engineRunning,
      throttleRpm,
      scenario,
      selectedVehicle,
      selectedEngine,
    ],
  );

  const activeSpec = partSpecsById[selectedPart];
  const activeRuntime = partStates[selectedPart];

  return (
    <section className="min-h-screen bg-[#07070a] px-4 pb-20 pt-28 sm:px-6 sm:pt-32">
      <div className="mx-auto max-w-7xl space-y-5">
        {/* Header pulito + Switch segmentato esplicito (Vista Vano Motore | Viewer 3D CAD) */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-cyan-400">
              CarFix Diagnostic Lab · Banco Motore
            </span>
            <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-white sm:text-4xl">
              Engine Bay Simulator
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-zinc-400">
              Scegli l’auto dal selettore ordinato e simula diagnosi coerenti con il suo motore tra
              Vista Vano Motore e Viewer 3D CAD in alluminio spazzolato stile scansione laser.
            </p>
          </div>

          {/* Switch segmentato esplicito a 2 modalità */}
          <div
            role="tablist"
            aria-label="Modalità visualizzazione Simulator"
            className="grid w-full grid-cols-2 gap-1 rounded-2xl border border-white/15 bg-zinc-950/90 p-1 lg:w-auto lg:min-w-[380px]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={cameraMode === 'top_electude'}
              onClick={() => setCameraMode('top_electude')}
              className={`font-mono-tech flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-bold transition ${
                cameraMode === 'top_electude'
                  ? 'bg-cyan-400 text-black shadow-md'
                  : 'text-zinc-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Camera className="h-3.5 w-3.5 shrink-0" />
              <span>Vista Vano Motore</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={cameraMode === 'cad_3d'}
              onClick={() => setCameraMode('cad_3d')}
              className={`font-mono-tech flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-bold transition ${
                cameraMode === 'cad_3d'
                  ? 'bg-cyan-400 text-black shadow-md'
                  : 'text-zinc-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Box className="h-3.5 w-3.5 shrink-0" />
              <span>Viewer 3D CAD</span>
            </button>
          </div>
        </div>

        {/* Toggle collassabile su mobile (< md) */}
        <button
          type="button"
          data-tour="sim-selectors-mobile"
          onClick={() => setMobileSelectorsOpen((v) => !v)}
          aria-expanded={mobileSelectorsOpen}
          className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-4 py-2.5 text-xs font-bold text-cyan-200 md:hidden"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4" />
            Scegli Auto & Diagnosi ({powertrainLayout.toUpperCase()})
          </span>
          {mobileSelectorsOpen ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>

        {/* FLUSSO CHIARO 2-STEP: (1) VehiclePicker ordinato -> (2) Diagnosi coerente con l'auto scelta */}
        <div
          className={`glass-hud space-y-4 rounded-2xl p-4 ${
            mobileSelectorsOpen ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
            <div data-tour="sim-vehicle-picker" className="lg:col-span-7">
              <VehiclePicker
                value={selectedVehicleId}
                onChange={handleSelectVehicle}
                showGroupFilter
                showQuickSearch
                idPrefix="sim"
              />
            </div>

            <div data-tour="sim-diagnosis" className="space-y-2 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="sim-diagnosis-select"
                  className="font-mono-tech flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-amber-300"
                >
                  <Stethoscope className="h-3.5 w-3.5" />
                  3 · Diagnosi / Guasto da simulare
                </label>
                <span className="font-mono-tech rounded-full border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-cyan-200">
                  {powertrainLayout.toUpperCase()}
                </span>
              </div>
              <select
                id="sim-diagnosis-select"
                aria-label="Diagnosi o guasto da simulare"
                value={scenario.id}
                onChange={(e) => {
                  handleSelectScenario(e.target.value);
                  setMobileSelectorsOpen(false);
                }}
                className="w-full cursor-pointer rounded-xl border border-amber-400/35 bg-[#0d0d12] px-3 py-2 text-base font-semibold text-white focus:border-amber-400 focus:outline-none sm:text-xs"
              >
                {vehicleScenarios.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.isWikiDedicated ? `★ [${sc.badge}] ` : ''}
                    {sc.title}
                  </option>
                ))}
              </select>
              <p className="font-mono-tech text-[10px] text-zinc-400">
                Mostra solo guasti compatibili con {selectedVehicle.brand} {selectedVehicle.model} (
                {selectedEngine?.fuelType ?? powertrainLayout}).
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* LEFT: VANO MOTORE / VIEWER 3D CAD + TELEMETRIA BANCO + DYNO */}
          <div className="space-y-3 lg:col-span-7">
            <div
              data-tour="sim-cad-stage"
              className={`glass-hud relative overflow-hidden rounded-3xl ${
                cameraMode === 'cad_3d'
                  ? 'h-[320px] sm:h-[380px] lg:h-[460px]'
                  : 'h-[280px] sm:h-[340px] lg:h-[460px]'
              }`}
            >
              <EngineBay3D
                vehicle={selectedVehicle}
                engine={selectedEngine}
                powertrainLayout={powertrainLayout}
                paintHex={paintHex}
                partStates={partStates}
                selectedPart={selectedPart}
                onSelectPart={setSelectedPart}
                exploded={exploded}
                cameraMode={cameraMode}
                multimeterActive={benchTab === 'multimeter'}
                rpm={telemetry.rpm}
                running={telemetry.actualRunning}
              />

              {/* Top Overlay Controlli */}
              <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-start justify-between gap-2">
                <div className="pointer-events-auto max-w-[60%] rounded-xl border border-white/15 bg-black/80 px-2.5 py-1.5 backdrop-blur-md sm:px-3 sm:py-2">
                  <p className="font-mono-tech truncate text-[9px] uppercase text-cyan-300 sm:text-[10px]">
                    {displayVehicleName}
                  </p>
                  <p className="truncate text-[11px] font-bold text-white sm:text-xs">
                    {activeSpec.shortLabel}
                  </p>
                </div>

                <div className="pointer-events-auto flex items-center gap-1.5">
                  {cameraMode === 'top_electude' && (
                    <button
                      type="button"
                      onClick={() => setCameraMode('cad_3d')}
                      className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-black/80 px-2.5 py-1.5 text-[11px] font-bold text-cyan-200 transition hover:bg-cyan-500/20 sm:px-3 sm:text-xs"
                    >
                      <Box className="h-3.5 w-3.5" />
                      <span>CAD 3D</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setExploded((v) => !v)}
                    className={`flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition sm:px-3 sm:text-xs ${
                      exploded
                        ? 'bg-cyan-400 text-black'
                        : 'border border-white/15 bg-black/80 text-white hover:bg-black'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>{exploded ? 'Intero' : 'Zoom'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Telemetria Banco sotto il canvas */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-xl border border-white/10 bg-zinc-950/90 p-2.5">
                <span className="font-mono-tech block text-[10px] uppercase text-zinc-400">
                  {powertrainLayout === 'elettrico' ? 'RPM Rotore' : 'Giri Motore'}
                </span>
                <p className="font-mono-tech mt-0.5 text-xs font-bold text-cyan-300">
                  {telemetry.rpm} rpm
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-zinc-950/90 p-2.5">
                <span className="font-mono-tech block text-[10px] uppercase text-zinc-400">Potenza</span>
                <p className="font-mono-tech mt-0.5 text-xs font-bold text-white">{telemetry.peakHp} CV</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-zinc-950/90 p-2.5">
                <span className="font-mono-tech block text-[10px] uppercase text-zinc-400">Coppia</span>
                <p className="font-mono-tech mt-0.5 text-xs font-bold text-white">{telemetry.peakNm} Nm</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-zinc-950/90 p-2.5">
                <span className="font-mono-tech block text-[10px] uppercase text-zinc-400">
                  {powertrainLayout === 'elettrico'
                    ? 'Inverter'
                    : selectedVehicle.aspiration === 'volumetrico'
                      ? 'Compressore'
                      : 'Boost'}
                </span>
                <p
                  data-sim-boost-value="true"
                  className="font-mono-tech mt-0.5 text-xs font-bold text-emerald-300"
                >
                  {powertrainLayout === 'elettrico'
                    ? `${telemetry.voltage} V`
                    : telemetry.currentBoost === null
                      ? 'Aspirato (N/A)'
                      : `${telemetry.currentBoost} bar`}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-zinc-950/90 p-2.5">
                <span className="font-mono-tech block text-[10px] uppercase text-zinc-400">
                  {powertrainLayout === 'elettrico' ? 'Bypass' : 'P. Olio'}
                </span>
                <p
                  className={`font-mono-tech mt-0.5 text-xs font-bold ${
                    telemetry.oilPressureBar < 1 && telemetry.actualRunning && powertrainLayout !== 'elettrico'
                      ? 'text-rose-400'
                      : 'text-white'
                  }`}
                >
                  {powertrainLayout === 'elettrico' ? 'OK' : `${telemetry.oilPressureBar} bar`}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-zinc-950/90 p-2.5">
                <span className="font-mono-tech block text-[10px] uppercase text-zinc-400">Temp / 12V</span>
                <p className="font-mono-tech mt-0.5 text-xs font-bold text-amber-300">
                  {telemetry.iatCelsius}°C · {powertrainLayout === 'elettrico' ? '12.6V' : `${telemetry.voltage}V`}
                </p>
              </div>
            </div>

            {/* Curva Dyno Banco Prova Stock vs Upgrade sincronizzata con gli RPM */}
            {selectedEngine && (
              <DynoChart
                vehicle={selectedVehicle}
                engine={selectedEngine}
                liveHp={telemetry.peakHp}
                liveNm={telemetry.peakNm}
                activeRpm={telemetry.actualRunning ? telemetry.rpm : undefined}
                title={`Curva Banco Prova — ${displayVehicleName}`}
              />
            )}
          </div>

          {/* RIGHT: BANK DIAGNOSTICA OFFICINA + STRUMENTI + UPGRADES */}
          <div className="space-y-4 lg:col-span-5">
            <div className="glass-hud rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tech text-[10px] uppercase tracking-wider text-amber-300">
                  {scenario.badge}
                </span>
                {telemetry.activeDtcs.length === 0 ? (
                  <span className="font-mono-tech flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    Sistema OK
                  </span>
                ) : (
                  <span className="font-mono-tech flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                    <AlertTriangle className="h-3 w-3" />
                    {telemetry.activeDtcs.length} Errori OBD
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-200">
                {scenario.customerComplaint}
              </p>
              <p className="mt-2 rounded-xl border border-cyan-500/20 bg-cyan-500/5 px-3 py-2 text-[11px] text-cyan-200">
                <strong>Suggerimento:</strong> {scenario.hint}
              </p>
            </div>

            {/* Quadro Accensione + Acceleratore (fluido, solo RPM/telemetria/Dyno/3D) */}
            <div data-tour="sim-throttle" className="glass-hud space-y-3 rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIgnitionOn((v) => !v)}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                      ignitionOn ? 'bg-amber-400 text-black' : 'bg-white/10 text-zinc-300'
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {ignitionOn ? 'Quadro ON' : 'Quadro OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEngineRunning((v) => !v)}
                    disabled={!ignitionOn}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                      telemetry.actualRunning
                        ? 'bg-emerald-400 text-black'
                        : 'bg-white/10 text-zinc-300'
                    }`}
                  >
                    <Play className="h-3.5 w-3.5" />
                    {telemetry.actualRunning ? 'Acceso' : 'Avvia'}
                  </button>
                </div>
                <span className="font-mono-tech text-xs text-zinc-300">
                  {telemetry.rpm} giri/min
                </span>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[10px]">
                  <span className="font-mono-tech uppercase text-zinc-400">
                    Pedale Acceleratore (Banco Prova)
                  </span>
                  <span className="font-mono-tech text-cyan-300">
                    {powertrainLayout === 'elettrico' ? '0 → 14.000 RPM' : '850 → 6.500 RPM'}
                  </span>
                </div>
                <input
                  type="range"
                  min={850}
                  max={6500}
                  step={50}
                  value={throttleRpm}
                  onChange={(e) => setThrottleRpm(Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </div>
            </div>

            {/* Tabs Diagnostica & Modding */}
            <div data-tour="sim-bench-tabs" className="glass-hud space-y-4 rounded-2xl p-4">
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-black/60 p-1">
                <button
                  type="button"
                  onClick={() => setBenchTab('parts')}
                  className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-center text-[11px] font-bold leading-tight sm:gap-1.5 sm:text-xs ${
                    benchTab === 'parts' ? 'bg-cyan-400 text-black' : 'text-zinc-300'
                  }`}
                >
                  <Wrench className="h-3.5 w-3.5 shrink-0" />
                  <span>Pezzo & Mods</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBenchTab('obd')}
                  className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-center text-[11px] font-bold leading-tight sm:gap-1.5 sm:text-xs ${
                    benchTab === 'obd' ? 'bg-cyan-400 text-black' : 'text-zinc-300'
                  }`}
                >
                  <ScanLine className="h-3.5 w-3.5 shrink-0" />
                  <span>OBD-II</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBenchTab('multimeter')}
                  className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-center text-[11px] font-bold leading-tight sm:gap-1.5 sm:text-xs ${
                    benchTab === 'multimeter' ? 'bg-cyan-400 text-black' : 'text-zinc-300'
                  }`}
                >
                  <Activity className="h-3.5 w-3.5 shrink-0" />
                  <span>Multimetro</span>
                </button>
              </div>

              {benchTab === 'parts' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {partSpecList.map((p, idx) => {
                      const st = partStates[p.id];
                      const bad = st.faulty || st.disconnected || st.removed;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedPart(p.id)}
                          className={`font-mono-tech cursor-pointer rounded-lg border px-2 py-1 text-[10px] transition ${
                            selectedPart === p.id
                              ? 'border-cyan-400 bg-cyan-400 font-bold text-black'
                              : bad
                                ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                                : st.upgraded
                                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                                  : 'border-white/10 bg-white/5 text-zinc-300'
                          }`}
                        >
                          {idx + 1}. {p.shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-xl border border-white/10 bg-black/50 p-3.5">
                    <span className="font-mono-tech text-[10px] uppercase text-cyan-300">
                      {activeSpec.system}
                    </span>
                    <h3 className="font-heading text-base font-bold text-white">
                      {activeSpec.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                      {activeSpec.description}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {activeRuntime.faulty && (
                        <button
                          type="button"
                          onClick={() => updatePart(selectedPart, { faulty: false })}
                          className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-400 px-3 py-2 text-xs font-bold text-black hover:bg-emerald-300"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {activeSpec.oemRepairAction}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          updatePart(selectedPart, {
                            disconnected: !activeRuntime.disconnected,
                          })
                        }
                        className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                          activeRuntime.disconnected
                            ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                            : 'border-white/15 bg-white/5 text-zinc-200'
                        }`}
                      >
                        <Unplug className="h-3.5 w-3.5" />
                        {activeRuntime.disconnected ? 'Ricollega Spinotto' : 'Scollega Spinotto'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updatePart(selectedPart, { removed: !activeRuntime.removed })
                        }
                        className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                          activeRuntime.removed
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-white/15 bg-white/5 text-zinc-200'
                        }`}
                      >
                        <Layers className="h-3.5 w-3.5" />
                        {activeRuntime.removed ? 'Rimonta Pezzo' : 'Smonta Pezzo'}
                      </button>
                    </div>

                    <div className="mt-3 border-t border-white/10 pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          updatePart(selectedPart, {
                            upgraded: !activeRuntime.upgraded,
                            faulty: false,
                          })
                        }
                        className={`flex w-full cursor-pointer items-center justify-between rounded-xl border p-3 text-left transition ${
                          activeRuntime.upgraded
                            ? 'border-emerald-400 bg-emerald-500/15'
                            : 'border-cyan-400/35 bg-cyan-500/10 hover:bg-cyan-500/20'
                        }`}
                      >
                        <div>
                          <p className="font-mono-tech flex items-center gap-1 text-[10px] font-bold uppercase text-cyan-300">
                            <Sparkles className="h-3 w-3" />
                            {activeRuntime.upgraded ? 'Upgrade Montato' : 'Monta Upgrade'}
                          </p>
                          <p className="text-xs font-bold text-white">{activeSpec.upgradeName}</p>
                        </div>
                        <span className="font-mono-tech rounded-lg bg-black/60 px-2 py-1 text-[10px] font-bold text-emerald-300">
                          +{activeSpec.hpDelta} CV / +{activeSpec.nmDelta} Nm
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {benchTab === 'obd' && (
                <div className="space-y-2.5">
                  {telemetry.activeDtcs.length === 0 ? (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
                      Nessun errore DTC in centralina!
                    </div>
                  ) : (
                    telemetry.activeDtcs.map((d) => (
                      <button
                        key={`${d.partId}-${d.code}`}
                        type="button"
                        onClick={() => {
                          setSelectedPart(d.partId);
                          setBenchTab('parts');
                        }}
                        className="flex w-full cursor-pointer items-start justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-left"
                      >
                        <div>
                          <span className="font-mono-tech text-xs font-bold text-rose-300">
                            {d.code}
                          </span>
                          <p className="text-xs text-zinc-200">{d.reason}</p>
                        </div>
                        <span className="font-mono-tech text-[10px] text-cyan-300">Vai →</span>
                      </button>
                    ))
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setDtcClearedNotice(
                        telemetry.activeDtcs.length > 0
                          ? 'Ripara o ricollega prima il guasto fisico!'
                          : 'Memoria DTC azzerata!',
                      )
                    }
                    className="w-full cursor-pointer rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-semibold text-zinc-200"
                  >
                    Cancella Errori OBD
                  </button>
                  {dtcClearedNotice && (
                    <p className="font-mono-tech text-center text-[11px] text-cyan-300">
                      {dtcClearedNotice}
                    </p>
                  )}
                </div>
              )}

              {benchTab === 'multimeter' && (
                <div className="space-y-3 rounded-xl border border-amber-400/35 bg-zinc-950 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech flex items-center gap-1.5 text-[10px] uppercase text-amber-300">
                      <Zap className="h-3.5 w-3.5" />
                      Multimetro + Puntali su {activeSpec.shortLabel}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-emerald-500/30 bg-black p-3">
                      <span className="font-mono-tech text-[9px] uppercase text-zinc-400">
                        Tensione (V DC)
                      </span>
                      <p className="font-mono-tech mt-1 text-sm font-bold text-emerald-300">
                        {!ignitionOn
                          ? '0.00 V'
                          : activeRuntime.disconnected || activeRuntime.removed
                            ? '0.00 V (Aperto)'
                            : activeRuntime.faulty
                              ? activeSpec.faultVoltage
                              : activeSpec.healthyVoltage}
                      </p>
                    </div>
                    <div className="rounded-xl border border-cyan-500/30 bg-black p-3">
                      <span className="font-mono-tech text-[9px] uppercase text-zinc-400">
                        Resistenza (Ω)
                      </span>
                      <p className="font-mono-tech mt-1 text-sm font-bold text-cyan-300">
                        {activeRuntime.disconnected || activeRuntime.removed
                          ? '∞ Ω (Circuito aperto)'
                          : activeRuntime.faulty
                            ? activeSpec.faultOhms
                            : activeSpec.healthyOhms}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
