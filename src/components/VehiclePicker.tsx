import { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { ManufacturerGroup } from '../core/types';
import { GROUP_LABELS } from '../core/vehicleRules';
import { CATALOG, CATALOG_BY_ID } from '../data/catalog';
import { ENGINES_BY_ID } from '../data/engines';
import {
  getGroupedModelsForBrand,
  getSortedBrands,
  searchCatalogVehicles,
} from '../core/vehiclePickerHelpers';

interface VehiclePickerProps {
  value: string;
  onChange: (vehicleId: string) => void;
  labelPrefix?: string;
  accent?: 'cyan' | 'amber';
  showGroupFilter?: boolean;
  showQuickSearch?: boolean;
  idPrefix?: string;
}

export function VehiclePicker({
  value,
  onChange,
  labelPrefix,
  accent = 'cyan',
  showGroupFilter = false,
  showQuickSearch = true,
  idPrefix = 'vp',
}: VehiclePickerProps) {
  const currentVehicle = CATALOG_BY_ID[value] ?? CATALOG[0];
  const [groupFilter, setGroupFilter] = useState<'ALL' | ManufacturerGroup>('ALL');
  const [selectedBrand, setSelectedBrand] = useState<string>(currentVehicle.brand);
  const [quickQuery, setQuickQuery] = useState('');

  useEffect(() => {
    if (currentVehicle.brand !== selectedBrand) {
      setSelectedBrand(currentVehicle.brand);
    }
  }, [currentVehicle.brand]);

  const brands = useMemo(() => getSortedBrands(groupFilter), [groupFilter]);
  const groupedModels = useMemo(
    () => getGroupedModelsForBrand(selectedBrand),
    [selectedBrand],
  );
  const quickHits = useMemo(() => searchCatalogVehicles(quickQuery), [quickQuery]);

  const borderAccent =
    accent === 'amber'
      ? 'border-amber-400/35 focus:border-amber-400'
      : 'border-cyan-400/30 focus:border-cyan-400';
  const labelAccent = accent === 'amber' ? 'text-amber-300' : 'text-cyan-300';

  const handleGroupChange = (nextGroup: 'ALL' | ManufacturerGroup) => {
    setGroupFilter(nextGroup);
    const nextBrands = getSortedBrands(nextGroup);
    if (nextBrands.length > 0 && !nextBrands.includes(selectedBrand)) {
      const firstBrand = nextBrands[0];
      setSelectedBrand(firstBrand);
      const firstGroup = getGroupedModelsForBrand(firstBrand)[0];
      if (firstGroup?.vehicles[0]) {
        onChange(firstGroup.vehicles[0].id);
      }
    }
  };

  const handleBrandChange = (nextBrand: string) => {
    setSelectedBrand(nextBrand);
    const firstGroup = getGroupedModelsForBrand(nextBrand)[0];
    if (firstGroup?.vehicles[0]) {
      onChange(firstGroup.vehicles[0].id);
    }
  };

  const handleQuickPick = (vehicleId: string) => {
    const picked = CATALOG_BY_ID[vehicleId];
    if (!picked) return;
    setGroupFilter('ALL');
    setSelectedBrand(picked.brand);
    onChange(picked.id);
    setQuickQuery('');
  };

  return (
    <div className="space-y-2">
      {showGroupFilter && (
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => handleGroupChange('ALL')}
            className={`font-mono-tech shrink-0 cursor-pointer rounded-lg px-2 py-1 text-[10px] uppercase tracking-wider transition ${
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
              className={`font-mono-tech shrink-0 cursor-pointer rounded-lg px-2 py-1 text-[10px] uppercase tracking-wider transition ${
                groupFilter === g
                  ? 'bg-cyan-400 font-bold text-black'
                  : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              {GROUP_LABELS[g].badge}
            </button>
          ))}
        </div>
      )}

      {showQuickSearch && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            aria-label={`${labelPrefix ? `${labelPrefix} — ` : ''}Ricerca rapida veicolo`}
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Ricerca rapida (es. Golf 5, Giulia, 208, Tesla)..."
            className="w-full rounded-xl border border-white/10 bg-[#0d0d12] py-2 pl-8 pr-8 text-base text-white placeholder:text-zinc-500 focus:border-cyan-400 focus:outline-none sm:text-xs"
          />
          {quickQuery && (
            <button
              type="button"
              aria-label="Pulisci ricerca"
              onClick={() => setQuickQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-zinc-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          {quickHits.length > 0 && (
            <div className="absolute inset-x-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-xl border border-white/15 bg-[#0c0c12] p-1 shadow-2xl">
              {quickHits.map((car) => {
                const fuel = ENGINES_BY_ID[car.engineId]?.fuelType ?? '';
                return (
                  <button
                    key={car.id}
                    type="button"
                    onClick={() => handleQuickPick(car.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-zinc-200 hover:bg-cyan-500/15 hover:text-white"
                  >
                    <span className="truncate font-semibold">
                      {car.brand} {car.model}
                    </span>
                    <span className="font-mono-tech shrink-0 text-[10px] text-cyan-300">
                      {fuel} · {car.powerHp} CV
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
        <div className="sm:col-span-5">
          <label
            htmlFor={`${idPrefix}-brand`}
            className={`font-mono-tech mb-1 block text-[10px] uppercase tracking-wider ${labelAccent}`}
          >
            {labelPrefix ? `${labelPrefix} · ` : ''}1 · Brand
          </label>
          <select
            id={`${idPrefix}-brand`}
            aria-label={`${labelPrefix ? `${labelPrefix} ` : ''}Brand`}
            value={selectedBrand}
            onChange={(e) => handleBrandChange(e.target.value)}
            className={`w-full cursor-pointer rounded-xl border bg-[#0d0d12] px-3 py-2 text-base font-semibold text-white focus:outline-none sm:text-xs ${borderAccent}`}
          >
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-7">
          <label
            htmlFor={`${idPrefix}-model`}
            className="font-mono-tech mb-1 block text-[10px] uppercase tracking-wider text-zinc-400"
          >
            2 · Modello & Motore
          </label>
          <select
            id={`${idPrefix}-model`}
            aria-label={`${labelPrefix ? `${labelPrefix} ` : ''}Modello e Motore`}
            value={currentVehicle.id}
            onChange={(e) => onChange(e.target.value)}
            className={`w-full cursor-pointer rounded-xl border bg-[#0d0d12] px-3 py-2 text-base font-semibold text-white focus:outline-none sm:text-xs ${borderAccent}`}
          >
            {groupedModels.map((grp) => (
              <optgroup key={grp.seriesLabel} label={grp.seriesLabel}>
                {grp.vehicles.map((car) => {
                  const fuel = ENGINES_BY_ID[car.engineId]?.fuelType ?? '';
                  return (
                    <option key={car.id} value={car.id}>
                      {car.model} · [{fuel}] · {car.powerHp} CV ({car.years})
                    </option>
                  );
                })}
              </optgroup>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
