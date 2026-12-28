import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  Cpu,
  Eye,
  Flame,
  Gauge,
  Receipt,
  Scale,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { CATALOG, CATALOG_BY_ID } from '../../data/catalog';
import { ENGINES_BY_ID } from '../../data/engines';
import { compareVehicles } from '../../core/vehicleCompare';
import { ItalyCostWidget } from '../../components/ItalyCostWidget';
import { VehiclePicker } from '../../components/VehiclePicker';

interface CompareVsViewProps {
  initialVehicleAId?: string | null;
  onOpenInShowroom: (vehicleId: string) => void;
  onOpenWikiEngine: (engineId: string, vehicleId?: string) => void;
  onOpenSimulator: (vehicleId: string) => void;
}

export function CompareVsView({
  initialVehicleAId,
  onOpenInShowroom,
  onOpenWikiEngine,
  onOpenSimulator,
}: CompareVsViewProps) {
  const [vehicleAId, setVehicleAId] = useState<string>(initialVehicleAId || 'vw-golf-5-r32');
  const [vehicleBId, setVehicleBId] = useState<string>('alfa-giulia-20t');
  const [annualKm, setAnnualKm] = useState<number>(15000);
  const [currentKm, setCurrentKm] = useState<number>(110000);

  useEffect(() => {
    if (initialVehicleAId && CATALOG_BY_ID[initialVehicleAId]) {
      setVehicleAId(initialVehicleAId);
      if (initialVehicleAId === vehicleBId) {
        setVehicleBId(initialVehicleAId === 'alfa-giulia-20t' ? 'vw-golf-5-tdi-bkc' : 'alfa-giulia-20t');
      }
    }
  }, [initialVehicleAId]);

  const carA = CATALOG_BY_ID[vehicleAId] ?? CATALOG[0];
  const carB = CATALOG_BY_ID[vehicleBId] ?? CATALOG[1];
  const engA = ENGINES_BY_ID[carA.engineId];
  const engB = ENGINES_BY_ID[carB.engineId];

  const comparison = useMemo(
    () => compareVehicles(carA, engA, carB, engB, { annualKm, currentKm }),
    [carA, engA, carB, engB, annualKm, currentKm],
  );

  const badgeClass = (winner: 'A' | 'B' | 'TIE', side: 'A' | 'B') =>
    winner === side
      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
      : 'border-white/10 bg-black/50 text-zinc-200';

  return (
    <section className="studio-grid min-h-screen bg-[#08080b] px-4 pb-16 pt-28 sm:px-6 sm:pt-32">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-cyan-400">
              Confronto Testa-a-Testa · Prestazioni, Affidabilità & Costo Reale Italia
            </span>
            <h1 className="font-display hero-title-clamp mt-1 font-bold text-white">
              Modalità VS — Confronta 2 Auto
            </h1>
            <p className="mt-1 max-w-3xl text-sm text-zinc-400">
              Metti a confronto due configurazioni su affidabilità 0–100, scatto, rapporto
              peso/potenza, ZTL, manutenzioni critiche e costo annuo reale in Italia (Bollo,
              Superbollo e Carburante).
            </p>
          </div>
        </div>

        {/* Selettori ordinati Auto A vs Auto B (VehiclePicker 2-step) + km */}
        <div data-tour="vs-pickers" className="glass-hud rounded-2xl p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-5">
              <VehiclePicker
                value={carA.id}
                onChange={setVehicleAId}
                labelPrefix="Sfida A"
                accent="cyan"
                showQuickSearch
                idPrefix="vs-a"
              />
            </div>

            <div className="flex justify-center lg:col-span-2 lg:pb-1">
              <button
                type="button"
                aria-label="Inverti auto A e B"
                onClick={() => {
                  setVehicleAId(carB.id);
                  setVehicleBId(carA.id);
                }}
                className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-bold text-cyan-300 hover:bg-white/10"
              >
                <ArrowLeftRight className="h-4 w-4" />
                <span>VS</span>
              </button>
            </div>

            <div className="lg:col-span-5">
              <VehiclePicker
                value={carB.id}
                onChange={setVehicleBId}
                labelPrefix="Sfida B"
                accent="amber"
                showQuickSearch
                idPrefix="vs-b"
              />
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-white/10 pt-3 sm:grid-cols-2">
            <div>
              <label className="font-mono-tech mb-1 block text-[10px] uppercase text-zinc-400">
                Percorrenza annua per confronto costi
              </label>
              <select
                aria-label="Percorrenza annua confronto"
                value={annualKm}
                onChange={(e) => setAnnualKm(Number(e.target.value))}
                className="w-full rounded-xl border border-white/10 bg-[#0d0d12] px-3 py-2 text-base text-white sm:text-xs"
              >
                {[5000, 10000, 15000, 20000, 25000, 30000].map((k) => (
                  <option key={k} value={k}>
                    {k.toLocaleString('it-IT')} km / anno
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-mono-tech mb-1 block text-[10px] uppercase text-zinc-400">
                Chilometraggio usato di riferimento
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={currentKm}
                onChange={(e) => setCurrentKm(Math.max(0, Number(e.target.value) || 0))}
                className="font-mono-tech w-full rounded-xl border border-white/10 bg-[#0d0d12] px-3 py-2 text-base text-white sm:text-xs"
              />
            </div>
          </div>
        </div>

        {/* Banner Verdetto Finale */}
        <div data-tour="vs-verdict" className="glass-hud rounded-3xl border-cyan-400/35 bg-gradient-to-r from-cyan-500/12 via-black/70 to-amber-500/12 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cyan-400 text-black">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-cyan-300">
                  Verdetto Finale CarFix
                </span>
                <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                  {comparison.verdictHeadline}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                  {comparison.verdictDetail}
                </p>
              </div>
            </div>
            <div className="font-mono-tech flex items-center gap-2 rounded-2xl border border-white/15 bg-black/60 px-4 py-2 text-lg font-bold">
              <span className="text-cyan-300">{comparison.scoreA}</span>
              <span className="text-zinc-500">:</span>
              <span className="text-amber-300">{comparison.scoreB}</span>
            </div>
          </div>
        </div>

        {/* Griglia Comparativa Testa-a-Testa */}
        <div data-tour="vs-scores" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[
            { key: 'A' as const, side: comparison.sideA, accent: 'text-cyan-300' },
            { key: 'B' as const, side: comparison.sideB, accent: 'text-amber-300' },
          ].map(({ key, side, accent }) => (
            <div key={key} className="glass-hud space-y-4 rounded-3xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className={`font-mono-tech text-[10px] uppercase tracking-wider ${accent}`}>
                    Sfida {key} · {side.vehicle.generation} ({side.vehicle.years})
                  </span>
                  <h3 className="font-display mt-0.5 text-xl font-bold text-white">
                    {side.vehicle.brand} {side.vehicle.model}
                  </h3>
                  <p className="font-mono-tech text-xs text-zinc-400">
                    {side.engine.code} · {side.engine.fuelType}
                  </p>
                </div>
                <span className="font-mono-tech rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-white">
                  {side.vehicle.euroClass.replace('_', ' ')}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <div className={`rounded-xl border p-3 ${badgeClass(comparison.winners.reliability, key)}`}>
                  <span className="font-mono-tech flex items-center gap-1 text-[9px] uppercase opacity-80">
                    <Award className="h-3 w-3" />
                    Affidabilità
                  </span>
                  <p className="font-mono-tech mt-1 text-base font-bold">
                    {side.engine.reliabilityScore}/100
                  </p>
                </div>
                <div className={`rounded-xl border p-3 ${badgeClass(comparison.winners.performance, key)}`}>
                  <span className="font-mono-tech flex items-center gap-1 text-[9px] uppercase opacity-80">
                    <Gauge className="h-3 w-3" />
                    0–100 / CV
                  </span>
                  <p className="font-mono-tech mt-1 text-base font-bold">
                    {side.live0To100}s · {side.vehicle.powerHp} CV
                  </p>
                </div>
                <div className={`rounded-xl border p-3 ${badgeClass(comparison.winners.powerToWeight, key)}`}>
                  <span className="font-mono-tech flex items-center gap-1 text-[9px] uppercase opacity-80">
                    <Scale className="h-3 w-3" />
                    Peso / Potenza
                  </span>
                  <p className="font-mono-tech mt-1 text-base font-bold">
                    {side.powerToWeight} kg/CV
                  </p>
                </div>
                <div className={`rounded-xl border p-3 ${badgeClass(comparison.winners.euroZtl, key)}`}>
                  <span className="font-mono-tech flex items-center gap-1 text-[9px] uppercase opacity-80">
                    <ShieldCheck className="h-3 w-3" />
                    Classe Euro
                  </span>
                  <p className="font-mono-tech mt-1 text-base font-bold">
                    {side.vehicle.euroClass.replace('_', ' ')}
                  </p>
                </div>
                <div className={`rounded-xl border p-3 sm:col-span-2 ${badgeClass(comparison.winners.annualCost, key)}`}>
                  <span className="font-mono-tech flex items-center gap-1 text-[9px] uppercase opacity-80">
                    <Receipt className="h-3 w-3" />
                    Costo Reale Italia ({annualKm.toLocaleString('it-IT')} km/a)
                  </span>
                  <p className="font-mono-tech mt-1 text-base font-bold">
                    {side.cost.totalAnnualEur.toLocaleString('it-IT')} €/anno (~{side.cost.monthlyEur} €/mese)
                  </p>
                </div>
              </div>

              <ItalyCostWidget
                vehicle={side.vehicle}
                engine={side.engine}
                currentKm={currentKm}
                compact
              />

              <div className="rounded-xl border border-white/10 bg-black/45 p-3 text-xs">
                <p className="font-mono-tech text-[10px] uppercase text-zinc-400">
                  ZTL Italia & Manutenzioni Critiche ({side.criticalMilestonesCount})
                </p>
                <p className="mt-1 text-zinc-300">{side.ztlItalyStatus}</p>
                <ul className="mt-2 space-y-1 text-[11px] text-zinc-400">
                  {side.topMilestones.map((m) => (
                    <li key={m}>• {m}</li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onOpenInShowroom(side.vehicle.id)}
                  className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1 rounded-xl bg-white px-2 py-2 text-[11px] font-bold text-black hover:bg-zinc-200"
                >
                  <Eye className="h-3.5 w-3.5" />
                  3D
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWikiEngine(side.engine.id, side.vehicle.id)}
                  className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2 py-2 text-[11px] font-semibold text-white hover:bg-white/10"
                >
                  <Flame className="h-3.5 w-3.5 text-amber-400" />
                  Wiki
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSimulator(side.vehicle.id)}
                  className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-2 py-2 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/20"
                >
                  <Cpu className="h-3.5 w-3.5" />
                  Motore
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
