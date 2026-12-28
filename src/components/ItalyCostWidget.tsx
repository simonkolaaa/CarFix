import { useMemo, useState } from 'react';
import { Calculator, Fuel, Receipt, ShieldAlert, Wrench } from 'lucide-react';
import type { EngineWiki, VehicleModel } from '../core/types';
import {
  calculateItalyRealCost,
  inferDefaultRegistrationYear,
} from '../core/italyCostCalculator';

interface ItalyCostWidgetProps {
  vehicle: VehicleModel;
  engine: EngineWiki;
  currentKm?: number;
  compact?: boolean;
}

export function ItalyCostWidget({
  vehicle,
  engine,
  currentKm = 115000,
  compact = false,
}: ItalyCostWidgetProps) {
  const defaultYear = useMemo(() => inferDefaultRegistrationYear(vehicle.years), [vehicle.years]);
  const [annualKm, setAnnualKm] = useState(15000);
  const [regYear, setRegYear] = useState(defaultYear);

  // Aggiorna anno di default quando cambia auto
  const effectiveYear = useMemo(() => {
    const minY = Math.max(1985, defaultYear - 8);
    const maxY = new Date().getFullYear();
    if (regYear < minY || regYear > maxY) return defaultYear;
    return regYear;
  }, [regYear, defaultYear]);

  const report = useMemo(
    () =>
      calculateItalyRealCost({
        vehicle,
        engine,
        currentKm,
        annualKm,
        registrationYear: effectiveYear,
      }),
    [vehicle, engine, currentKm, annualKm, effectiveYear],
  );

  if (compact) {
    return (
      <div className="rounded-xl border border-cyan-400/25 bg-black/50 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-tech flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-cyan-300">
            <Calculator className="h-3.5 w-3.5" />
            Costo Reale Italia ({annualKm.toLocaleString('it-IT')} km/anno)
          </span>
          <span className="font-mono-tech rounded-full bg-cyan-400/15 px-2 py-0.5 text-[11px] font-bold text-cyan-200">
            ~{report.monthlyEur} €/mese
          </span>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg border border-white/10 bg-white/5 p-1.5">
            <span className="font-mono-tech block text-[9px] uppercase text-zinc-400">
              Bollo ({report.powerKw} kW)
            </span>
            <span className="font-mono-tech text-xs font-bold text-white">
              {report.bolloEur} €
            </span>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-1.5">
            <span className="font-mono-tech block text-[9px] uppercase text-zinc-400">
              Superbollo
            </span>
            <span
              className={`font-mono-tech text-xs font-bold ${
                report.superbolloEur > 0 ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              {report.superbolloEur > 0 ? `${report.superbolloEur} €` : '0 €'}
            </span>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-1.5">
            <span className="font-mono-tech block text-[9px] uppercase text-zinc-400">
              Carburante
            </span>
            <span className="font-mono-tech text-xs font-bold text-white">
              {report.annualFuelEur.toLocaleString('it-IT')} €
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-hud space-y-4 rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="font-mono-tech flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-cyan-400">
            <Calculator className="h-3.5 w-3.5" />
            Calcolatore Costo Reale Italia
          </span>
          <h3 className="font-heading mt-0.5 text-base font-bold text-white sm:text-lg">
            Bollo, Superbollo, Carburante & Lavori Probabili
          </h3>
        </div>
        <div className="text-right">
          <span className="font-mono-tech block text-[10px] uppercase text-zinc-400">
            Stima totale annua
          </span>
          <span className="font-display text-xl font-bold text-cyan-300">
            {report.totalAnnualEur.toLocaleString('it-IT')} €/anno
          </span>
          <span className="font-mono-tech block text-[10px] text-zinc-400">
            (~{report.monthlyEur} €/mese)
          </span>
        </div>
      </div>

      {/* Controlli rapidi km/anno e anno immatricolazione */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="font-mono-tech mb-1 block text-[10px] uppercase text-zinc-400">
            Percorrenza annua (km/anno)
          </label>
          <select
            aria-label="Percorrenza annua km"
            value={annualKm}
            onChange={(e) => setAnnualKm(Number(e.target.value))}
            className="w-full rounded-xl border border-white/15 bg-[#0d0d12] px-3 py-2 text-base text-white focus:border-cyan-400 focus:outline-none sm:text-xs"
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
            Anno immatricolazione (riduzioni Superbollo 5/10/15/20 anni)
          </label>
          <input
            type="number"
            min={1985}
            max={new Date().getFullYear()}
            value={effectiveYear}
            onChange={(e) => setRegYear(Number(e.target.value) || defaultYear)}
            className="font-mono-tech w-full rounded-xl border border-white/15 bg-[#0d0d12] px-3 py-2 text-base text-white focus:border-cyan-400 focus:outline-none sm:text-xs"
          />
        </div>
      </div>

      {/* 4 KPI Costi */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-black/55 p-3">
          <span className="font-mono-tech flex items-center gap-1 text-[10px] uppercase text-zinc-400">
            <Receipt className="h-3 w-3 text-cyan-400" />
            Bollo ({report.powerKw} kW)
          </span>
          <p className="font-mono-tech mt-1 text-base font-bold text-white">
            {report.bolloEur.toLocaleString('it-IT')} €
          </p>
          <p className="mt-0.5 text-[10px] text-zinc-400">{report.bolloNote}</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/55 p-3">
          <span className="font-mono-tech flex items-center gap-1 text-[10px] uppercase text-zinc-400">
            <ShieldAlert className="h-3 w-3 text-amber-400" />
            Superbollo (&gt;185 kW)
          </span>
          <p
            className={`font-mono-tech mt-1 text-base font-bold ${
              report.superbolloEur > 0 ? 'text-amber-300' : 'text-emerald-300'
            }`}
          >
            {report.superbolloEur.toLocaleString('it-IT')} €
          </p>
          <p className="mt-0.5 text-[10px] text-zinc-400">{report.superbolloTierLabel}</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/55 p-3">
          <span className="font-mono-tech flex items-center gap-1 text-[10px] uppercase text-zinc-400">
            <Fuel className="h-3 w-3 text-emerald-400" />
            Carburante / Energia
          </span>
          <p className="font-mono-tech mt-1 text-base font-bold text-white">
            {report.annualFuelEur.toLocaleString('it-IT')} €
          </p>
          <p className="mt-0.5 text-[10px] text-zinc-400">{report.consumptionLabel}</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/55 p-3">
          <span className="font-mono-tech flex items-center gap-1 text-[10px] uppercase text-zinc-400">
            <Wrench className="h-3 w-3 text-rose-400" />
            Manutenzione / Anno
          </span>
          <p className="font-mono-tech mt-1 text-base font-bold text-white">
            {report.annualizedMaintenanceEur.toLocaleString('it-IT')} €
          </p>
          <p className="mt-0.5 text-[10px] text-zinc-400">
            Tagliandi + quota lavori a {currentKm.toLocaleString('it-IT')} km
          </p>
        </div>
      </div>

      {/* Lavori straordinari probabili in base ai km attuali */}
      {report.likelyWorks.length > 0 && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3">
          <p className="font-mono-tech text-[10px] font-bold uppercase text-amber-300">
            Lavori straordinari probabili intorno a {currentKm.toLocaleString('it-IT')} km (stima
            cumulata ~{report.extraordinaryTotalEur.toLocaleString('it-IT')} €)
          </p>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {report.likelyWorks.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/50 px-2.5 py-1.5 text-xs"
              >
                <span className="truncate text-zinc-200">{w.componentName}</span>
                <span className="font-mono-tech shrink-0 text-[11px] font-semibold text-amber-300">
                  {w.estimatedRangeEur}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
