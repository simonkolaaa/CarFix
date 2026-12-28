import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Car,
  Cpu,
  Fuel,
  Leaf,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { EuroClass, FuelType } from '../../core/types';
import { EURO_STANDARDS_GUIDE } from '../../data/euroStandards';
import {
  FUEL_POLLUTION_PROFILES,
  GLOBAL_EURO_FUELS,
  getEuroStandardForFuel,
} from '../../data/euroFuelProfiles';
import { ENGINES_BY_ID } from '../../data/engines';
import { ItalyZtlMinimap } from '../../components/ItalyZtlMinimap';

interface EuroGuideViewProps {
  focusedEuro?: EuroClass | null;
  activeVehicleFuel?: FuelType | null;
  activeVehicleLabel?: string | null;
  onOpenEngineWiki: (engineId: string) => void;
}

export function EuroGuideView({
  focusedEuro,
  activeVehicleFuel,
  activeVehicleLabel,
  onOpenEngineWiki,
}: EuroGuideViewProps) {
  const [selectedFuel, setSelectedFuel] = useState<FuelType>(
    activeVehicleFuel ?? 'Diesel',
  );
  const [selectedEuro, setSelectedEuro] = useState<EuroClass>(focusedEuro ?? 'EURO_5');

  useEffect(() => {
    if (focusedEuro) setSelectedEuro(focusedEuro);
  }, [focusedEuro]);

  useEffect(() => {
    if (activeVehicleFuel) setSelectedFuel(activeVehicleFuel);
  }, [activeVehicleFuel]);

  const current =
    EURO_STANDARDS_GUIDE.find((e) => e.id === selectedEuro) ?? EURO_STANDARDS_GUIDE[0];

  const fuelProfile = FUEL_POLLUTION_PROFILES[selectedFuel];
  const fuelSnapshot = useMemo(
    () => getEuroStandardForFuel(current.id, selectedFuel),
    [current.id, selectedFuel],
  );

  return (
    <section className="studio-grid min-h-screen bg-[#08080b] px-4 pb-16 pt-28 sm:px-6 sm:pt-32">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-cyan-400">
            Guida Tecnica & ZTL Italia 2026
          </span>
          <h1 className="font-display hero-title-clamp mt-1 font-bold text-white">
            Da Euro 0 a Euro 7: cos’è cambiato davvero
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-zinc-400">
            Scegli prima l’alimentazione in cima per confrontare limiti reali (NOx, CO, PM/PN),
            dispositivi antinquinamento e blocchi ZTL 2026 su tutta la pagina e sulla minimappa Italia.
          </p>
        </div>

        {/* 1. FILTRO ALIMENTAZIONE GLOBALE IN CIMA (primo controllo prima di Euro 0 -> 7) */}
        <div
          data-euro-global-fuel-bar="true"
          className="glass-hud space-y-4 rounded-3xl border border-cyan-400/25 p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-tech flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              <Fuel className="h-3.5 w-3.5" />
              1 · Filtra per Alimentazione (aggiorna schede Euro 0→7 e Minimappa ZTL)
            </span>
            {activeVehicleLabel && (
              <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] text-cyan-200">
                <Car className="h-3 w-3 shrink-0" />
                Auto attiva: {activeVehicleLabel}
              </span>
            )}
          </div>

          <div
            role="radiogroup"
            aria-label="Seleziona alimentazione globale Euro 0-7"
            className="grid grid-cols-2 gap-1.5 sm:grid-cols-5"
          >
            {GLOBAL_EURO_FUELS.map((fuel) => {
              const active = selectedFuel === fuel;
              const label = fuel === 'GPL/Metano' ? 'GPL / Metano' : fuel;
              return (
                <button
                  key={fuel}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedFuel(fuel)}
                  className={`font-mono-tech min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    active
                      ? 'border-cyan-400 bg-cyan-400 text-black shadow-lg shadow-cyan-500/20'
                      : 'border-white/10 bg-black/60 text-zinc-300 hover:border-white/30 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Scheda compatta "Profilo Inquinamento — [Alimentazione scelta]" */}
          <div
            data-fuel-pollution-profile="true"
            className="grid grid-cols-1 gap-4 rounded-2xl border border-white/10 bg-black/55 p-4 lg:grid-cols-12"
          >
            <div className="space-y-3 lg:col-span-6">
              <div>
                <p className="font-mono-tech text-[10px] uppercase tracking-wider text-emerald-300">
                  Profilo Inquinamento — {fuelProfile.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                  {fuelProfile.shortNote}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[
                  { label: 'NOx (Ossidi di Azoto)', val: fuelProfile.noxScore, detail: fuelProfile.noxDetail, color: 'bg-amber-400' },
                  { label: 'Particolato (PM / PN)', val: fuelProfile.pmScore, detail: fuelProfile.pmDetail, color: 'bg-emerald-400' },
                  { label: 'Monossido (CO)', val: fuelProfile.coScore, detail: fuelProfile.coDetail, color: 'bg-sky-400' },
                  { label: 'CO₂ allo scarico', val: fuelProfile.co2Score, detail: fuelProfile.co2Detail, color: 'bg-rose-400' },
                ].map((bar) => (
                  <div key={bar.label} className="rounded-xl border border-white/10 bg-zinc-950/80 p-2.5">
                    <div className="flex items-center justify-between gap-1 text-[11px]">
                      <span className="font-semibold text-zinc-200">{bar.label}</span>
                      <span className="font-mono-tech text-[10px] text-zinc-400">{bar.val}/100</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${bar.color}`}
                        style={{ width: `${Math.max(bar.val, bar.val > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                    <p className="font-mono-tech mt-1 truncate text-[9px] text-zinc-400">
                      {bar.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-3 lg:col-span-6">
              <div>
                <p className="font-mono-tech text-[10px] uppercase tracking-wider text-cyan-300">
                  Dispositivi Antinquinamento Chiave
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {fuelProfile.antiPollutionDevices.map((dev) => (
                    <span
                      key={dev}
                      className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-zinc-100"
                    >
                      {dev}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-rose-500/25 bg-rose-500/8 p-3">
                <p className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-rose-300">
                  Impatto ZTL Italia ({fuelProfile.label})
                </p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-200">
                  {fuelProfile.ztlSummary}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Interactive Step Bar Euro 0 -> Euro 7 */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 snap-x snap-mandatory sm:grid sm:grid-cols-4 sm:overflow-visible sm:pb-0 lg:grid-cols-8">
          {EURO_STANDARDS_GUIDE.map((step) => {
            const active = step.id === current.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setSelectedEuro(step.id)}
                className={`min-h-[56px] min-w-[92px] shrink-0 snap-start cursor-pointer rounded-2xl border p-3 text-left transition sm:min-w-0 ${
                  active
                    ? 'border-cyan-400 bg-cyan-400 text-black shadow-lg shadow-cyan-500/20'
                    : 'border-white/10 bg-zinc-950/80 text-zinc-300 hover:border-white/30 hover:text-white'
                }`}
              >
                <span className="font-mono-tech block text-[10px] font-semibold opacity-75">
                  {step.yearIntroduced}
                </span>
                <span className="font-display mt-0.5 block text-sm font-bold sm:text-base">
                  {step.label.split(' ')[0]} {step.label.split(' ')[1]}
                </span>
              </button>
            );
          })}
        </div>

        {/* 3. Main Bento Card — aggiornata dinamicamente per Alimentazione scelta */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Overview & Fuel-specific Emission Limits */}
          <div className="glass-hud rounded-3xl p-5 sm:p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-tech rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-300">
                Introdotta nel {current.yearIntroduced} · {fuelProfile.label}
              </span>
              <span className="font-mono-tech text-xs text-zinc-400">
                Limiti reali per {selectedFuel}
              </span>
            </div>

            <h2 className="font-display mt-3 text-2xl font-bold text-white sm:text-4xl">
              {current.label}
            </h2>
            <p className="mt-1 text-sm font-medium italic text-cyan-200 sm:text-base">
              “{current.ironicTagline}”
            </p>
            <p className="mt-3 text-sm leading-relaxed text-zinc-300">
              {fuelSnapshot.technicalNote}
            </p>

            {/* Limiti Numerici + Barre dinamiche per alimentazione */}
            <div
              data-euro-fuel-limits="true"
              className="mt-5 space-y-3 rounded-2xl border border-white/10 bg-black/50 p-4"
            >
              <p className="font-mono-tech flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-zinc-400">
                <Leaf className="h-3.5 w-3.5 text-emerald-400" />
                Limiti {current.label.split(' ')[0]} {current.label.split(' ')[1]} — {fuelProfile.label}
              </p>
              {[
                {
                  label: 'Monossido di Carbonio (CO)',
                  val: fuelSnapshot.coIndex,
                  limitText: fuelSnapshot.coLimitLabel,
                  color: 'bg-sky-400',
                },
                {
                  label: 'Ossidi di Azoto (NOx)',
                  val: fuelSnapshot.noxIndex,
                  limitText: fuelSnapshot.noxLimitLabel,
                  color: 'bg-amber-400',
                },
                {
                  label: 'Particolato Fine (PM / PN)',
                  val: fuelSnapshot.pmIndex,
                  limitText: fuelSnapshot.pmLimitLabel,
                  color: 'bg-emerald-400',
                },
              ].map((bar) => (
                <div key={bar.label}>
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-1 text-xs text-zinc-300">
                    <span>{bar.label}</span>
                    <span className="font-mono-tech font-semibold text-white">
                      {bar.limitText}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${bar.color}`}
                      style={{ width: `${bar.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Hardware specifico per l'alimentazione scelta */}
            <div className="mt-5">
              <h3 className="font-mono-tech mb-2 flex items-center gap-1.5 text-xs uppercase tracking-wider text-zinc-400">
                <Cpu className="h-3.5 w-3.5 text-cyan-400" />
                Componenti chiave ({fuelProfile.label})
              </h3>
              <div className="flex flex-wrap gap-2">
                {fuelSnapshot.hardwareForFuel.map((hw) => (
                  <span
                    key={hw}
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-100"
                  >
                    {hw}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Reliability Impact, Buying Advice & Linked Engines */}
          <div className="space-y-4 lg:col-span-5">
            <div className="glass-hud rounded-2xl border-amber-500/25 p-5">
              <h3 className="font-heading flex items-center gap-2 text-sm font-bold text-amber-300">
                <AlertTriangle className="h-4 w-4" />
                Effetti collaterali sull’affidabilità
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                {current.reliabilitySideEffects}
              </p>
            </div>

            <div className="glass-hud rounded-2xl border-emerald-500/25 p-5">
              <h3 className="font-heading flex items-center gap-2 text-sm font-bold text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                Consiglio d’acquisto CarFix
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                {current.buyingAdvice}
              </p>
            </div>

            <div className="glass-hud rounded-2xl p-5">
              <h3 className="font-mono-tech text-xs uppercase tracking-wider text-zinc-400">
                Motori simbolo di questa era nella Wiki
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {current.exampleEngineIds.map((id) => {
                  const eng = ENGINES_BY_ID[id];
                  if (!eng) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onOpenEngineWiki(id)}
                      className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
                    >
                      {eng.code}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* 4. Sezione ZTL Italia: Box Normativo dinamico + Minimappa SVG collegata al filtro globale */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          <div className="glass-hud rounded-3xl border border-rose-500/25 p-5 sm:p-6 lg:col-span-4">
            <h3 className="font-heading flex items-center gap-2 text-base font-bold text-rose-300">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              ZTL, Area B & Blocchi del traffico in Italia
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-300">
              {fuelSnapshot.ztlStatusNote}
            </p>
            <div className="mt-4 space-y-2 rounded-2xl border border-white/10 bg-black/50 p-3.5 text-xs text-zinc-300">
              <p className="font-mono-tech text-[10px] uppercase tracking-wider text-cyan-300">
                Punti chiave 2026
              </p>
              <ul className="space-y-1.5 leading-relaxed">
                <li>
                  • <strong className="text-white">Milano Area B:</strong> divieto attivo sui{' '}
                  <span className="text-rose-300">Diesel fino a Euro 5</span> e Benzina fino a Euro 2.
                </li>
                <li>
                  • <strong className="text-white">Bacino Padano:</strong> blocco strutturale Diesel
                  Euro 5 prorogato al{' '}
                  <span className="text-amber-300">1° ottobre 2027 (DL 167/2026)</span>, ma restano
                  gli stop in emergenza PM10.
                </li>
                <li>
                  • <strong className="text-white">Benzina vs Diesel:</strong> a parità di classe
                  Euro, Benzina, GPL/Metano, Ibrido ed Elettrico godono di limiti molto più
                  permissivi.
                </li>
              </ul>
            </div>
          </div>

          <div className="lg:col-span-8">
            <ItalyZtlMinimap selectedEuro={current.id} selectedFuel={selectedFuel} />
          </div>
        </div>
      </div>
    </section>
  );
}
