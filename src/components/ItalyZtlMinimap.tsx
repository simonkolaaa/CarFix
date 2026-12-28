import { useMemo, useState } from 'react';
import { Info, MapPin } from 'lucide-react';
import type { EuroClass, FuelType } from '../core/types';
import {
  ITALY_CITIES,
  ITALY_REGIONS,
  evaluateItalyZtlStatus,
  getCitiesForRegion,
  getRegionMapStatus,
  mapEngineFuelToZtlFuel,
  type ItalyRegionId,
  type ZtlTrafficStatus,
} from '../data/italyZtlMap';

interface ItalyZtlMinimapProps {
  selectedEuro: EuroClass;
  selectedFuel: FuelType;
}

function getSvgFill(status: ZtlTrafficStatus, selected: boolean): string {
  if (status === 'banned') return selected ? '#f43f5e' : 'rgba(244, 63, 94, 0.58)';
  if (status === 'limited') return selected ? '#f59e0b' : 'rgba(245, 158, 11, 0.56)';
  return selected ? '#10b981' : 'rgba(16, 185, 129, 0.48)';
}

export function ItalyZtlMinimap({
  selectedEuro,
  selectedFuel,
}: ItalyZtlMinimapProps) {
  const fuel = mapEngineFuelToZtlFuel(selectedFuel);
  const [regionId, setRegionId] = useState<ItalyRegionId>('lombardia');
  const [cityId, setCityId] = useState<string>('milano');

  const regionCities = useMemo(() => getCitiesForRegion(regionId), [regionId]);

  const handleRegionChange = (nextRegion: ItalyRegionId) => {
    setRegionId(nextRegion);
    const nextCities = getCitiesForRegion(nextRegion);
    if (nextCities[0]) {
      setCityId(nextCities[0].id);
    }
  };

  const activeCity =
    regionCities.find((c) => c.id === cityId) ?? regionCities[0] ?? ITALY_CITIES[0];

  const verdict = useMemo(
    () => evaluateItalyZtlStatus(selectedEuro, fuel, regionId, activeCity.id),
    [selectedEuro, fuel, regionId, activeCity.id],
  );

  const regionColors = useMemo(() => {
    const map = {} as Record<ItalyRegionId, ZtlTrafficStatus>;
    for (const r of ITALY_REGIONS) {
      map[r.id] = getRegionMapStatus(selectedEuro, fuel, r.id);
    }
    return map;
  }, [selectedEuro, fuel]);

  const verdictStyle =
    verdict.status === 'banned'
      ? 'border-rose-500/45 bg-rose-500/12 text-rose-100'
      : verdict.status === 'limited'
        ? 'border-amber-400/45 bg-amber-500/12 text-amber-100'
        : 'border-emerald-400/45 bg-emerald-500/12 text-emerald-100';

  return (
    <div
      data-italy-ztl-minimap="true"
      data-ztl-active-fuel={selectedFuel}
      className="glass-hud rounded-3xl border border-cyan-400/20 p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="font-mono-tech flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-cyan-400">
            <MapPin className="h-3.5 w-3.5" />
            Minimappa Italia ZTL & Circolazione (SVG 100% Locale)
          </span>
          <h3 className="font-display mt-1 text-lg font-bold text-white sm:text-xl">
            {selectedEuro.replace('_', ' ')} · {selectedFuel} per Regione & Città
          </h3>
        </div>
        <span className="font-mono-tech rounded-full border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-bold uppercase text-cyan-200">
          Filtro: {selectedFuel}
        </span>
      </div>

      {/* Solo cascata Regione (20) -> Città (il filtro alimentazione è ora globale in cima alla pagina) */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="ztl-region-select"
            className="font-mono-tech mb-1 block text-[10px] uppercase tracking-wider text-zinc-400"
          >
            Regione (20)
          </label>
          <select
            id="ztl-region-select"
            aria-label="Seleziona Regione"
            value={regionId}
            onChange={(e) => handleRegionChange(e.target.value as ItalyRegionId)}
            className="w-full cursor-pointer rounded-xl border border-white/15 bg-[#0d0d12] px-3 py-2 text-base font-semibold text-white focus:border-cyan-400 focus:outline-none sm:text-xs"
          >
            {ITALY_REGIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="ztl-city-select"
            className="font-mono-tech mb-1 block text-[10px] uppercase tracking-wider text-zinc-400"
          >
            Città
          </label>
          <select
            id="ztl-city-select"
            aria-label="Seleziona Città"
            value={activeCity.id}
            onChange={(e) => setCityId(e.target.value)}
            className="w-full cursor-pointer rounded-xl border border-cyan-400/35 bg-[#0d0d12] px-3 py-2 text-base font-semibold text-white focus:border-cyan-400 focus:outline-none sm:text-xs"
          >
            {regionCities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mappa SVG Italia + Verdetto Semaforo affiancati */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
        <div className="relative flex flex-col items-center rounded-2xl border border-white/10 bg-[#07090f] p-3 md:col-span-5">
          <svg
            viewBox="0 0 360 440"
            role="img"
            aria-label={`Minimappa Italia ZTL per ${selectedEuro.replace('_', ' ')} ${selectedFuel}`}
            className="h-[250px] w-full max-w-[260px] select-none sm:h-[280px]"
          >
            {ITALY_REGIONS.map((r) => {
              const isSelected = r.id === regionId;
              const status = regionColors[r.id];
              return (
                <path
                  key={r.id}
                  d={r.svgPath}
                  data-region-id={r.id}
                  data-region-status={status}
                  onClick={() => handleRegionChange(r.id)}
                  fill={getSvgFill(status, isSelected)}
                  stroke={isSelected ? '#ffffff' : '#0b0e16'}
                  strokeWidth={isSelected ? 2.4 : 1.1}
                  className="cursor-pointer transition-opacity hover:opacity-95"
                >
                  <title>{`${r.name} — ${status === 'banned' ? 'Bandita' : status === 'limited' ? 'Limitata / PM10' : 'Libera'}`}</title>
                </path>
              );
            })}

            <g className="pointer-events-none">
              <circle cx={activeCity.x} cy={activeCity.y} r="8" fill="rgba(34,211,238,0.28)" />
              <circle
                cx={activeCity.x}
                cy={activeCity.y}
                r="4"
                fill="#ffffff"
                stroke="#06b6d4"
                strokeWidth="2"
              />
            </g>
          </svg>

          <div className="mt-2 flex flex-wrap justify-center gap-2 text-[10px] text-zinc-300">
            <span className="font-mono-tech inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              Libera
            </span>
            <span className="font-mono-tech inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              Limitata / PM10
            </span>
            <span className="font-mono-tech inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              Bandita
            </span>
          </div>
          <p className="font-mono-tech mt-1 text-center text-[9px] text-zinc-500">
            Clicca una regione sulla mappa per ispezionarla
          </p>
        </div>

        <div className="space-y-3 md:col-span-7">
          <div
            data-ztl-verdict-status={verdict.status}
            className={`rounded-2xl border p-4 ${verdictStyle}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-tech text-[10px] font-bold uppercase tracking-wider opacity-90">
                {verdict.cityName} · {verdict.regionName}
              </span>
              <span className="font-mono-tech rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-semibold">
                {verdict.zoneLabel}
              </span>
            </div>

            <div className="mt-2 flex items-center gap-2">
              <span className="text-lg leading-none" aria-hidden="true">
                {verdict.emoji}
              </span>
              <p className="font-display text-base font-bold sm:text-lg">
                {verdict.statusLabel}
              </p>
            </div>

            <p className="mt-2 text-xs leading-relaxed opacity-95 sm:text-sm">
              {verdict.summary}
            </p>

            <div className="mt-3 rounded-xl border border-white/10 bg-black/40 p-2.5 text-[11px] leading-relaxed text-zinc-200">
              <strong className="text-white">Deroghe & Fasce:</strong> {verdict.derogations}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {verdict.tags.map((tag) => (
                <span
                  key={tag}
                  className="font-mono-tech rounded-lg border border-white/15 bg-black/45 px-2 py-0.5 text-[10px] font-semibold"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <p className="flex items-start gap-1.5 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-[11px] leading-snug text-zinc-400">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
            <span>
              Quadro orientativo 2026: verifica sempre l’ordinanza attiva del tuo Comune.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
