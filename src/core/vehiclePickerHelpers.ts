import type { ManufacturerGroup, VehicleModel } from './types';
import { CATALOG } from '../data/catalog';
import { ENGINES_BY_ID } from '../data/engines';

export interface GroupedBrandModels {
  seriesLabel: string;
  vehicles: VehicleModel[];
}

export function extractStartYear(years: string): number {
  const match = years.match(/\d{4}/);
  return match ? Number(match[0]) : 2000;
}

export function extractSeriesLabel(vehicle: VehicleModel): string {
  const clean = vehicle.model.replace(/\(.*?\)/g, '').trim();
  const tokens = clean.split(/\s+/);
  const first = tokens[0] ?? clean;
  if (first.toLowerCase() === 'serie' && tokens[1]) return `Serie ${tokens[1]}`;
  if (first.toLowerCase() === 'classe' && tokens[1]) return `Classe ${tokens[1]}`;
  if (first.toLowerCase() === 'model' && tokens[1]) return `Model ${tokens[1]}`;
  if (first.toLowerCase() === 'grande' && tokens[1]) return `Grande ${tokens[1]}`;
  if (first.toLowerCase() === 'gr' && tokens[1]) return `GR ${tokens[1]}`;
  return first;
}

/**
 * Restituisce i brand ordinati alfabeticamente, opzionalmente filtrati per gruppo costruttore.
 */
export function getSortedBrands(
  groupFilter: 'ALL' | ManufacturerGroup = 'ALL',
  vehicles: VehicleModel[] = CATALOG,
): string[] {
  const pool =
    groupFilter === 'ALL' ? vehicles : vehicles.filter((v) => v.group === groupFilter);
  return Array.from(new Set(pool.map((v) => v.brand))).sort((a, b) =>
    a.localeCompare(b, 'it', { sensitivity: 'base' }),
  );
}

/**
 * Restituisce i modelli di un brand raggruppati per famiglia/serie e ordinati per anno e potenza.
 */
export function getGroupedModelsForBrand(
  brand: string,
  vehicles: VehicleModel[] = CATALOG,
): GroupedBrandModels[] {
  const brandCars = vehicles.filter((v) => v.brand === brand);
  const groups = new Map<string, VehicleModel[]>();

  for (const car of brandCars) {
    const series = extractSeriesLabel(car);
    const list = groups.get(series) ?? [];
    list.push(car);
    groups.set(series, list);
  }

  return Array.from(groups.entries())
    .sort(([a], [b]) => a.localeCompare(b, 'it', { sensitivity: 'base' }))
    .map(([seriesLabel, list]) => ({
      seriesLabel,
      vehicles: [...list].sort((a, b) => {
        const yearDiff = extractStartYear(a.years) - extractStartYear(b.years);
        if (yearDiff !== 0) return yearDiff;
        return a.powerHp - b.powerHp;
      }),
    }));
}

/**
 * Ricerca rapida opzionale per brand, modello, generazione, anno o codice motore.
 */
export function searchCatalogVehicles(
  query: string,
  vehicles: VehicleModel[] = CATALOG,
  limit = 12,
): VehicleModel[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];

  return vehicles
    .filter((v) => {
      const eng = ENGINES_BY_ID[v.engineId];
      const hay = `${v.brand} ${v.model} ${v.generation} ${v.years} ${eng?.code ?? ''} ${eng?.fuelType ?? ''}`.toLowerCase();
      return hay.includes(q);
    })
    .sort((a, b) => {
      const aBrand = a.brand.localeCompare(b.brand, 'it');
      if (aBrand !== 0) return aBrand;
      return extractStartYear(a.years) - extractStartYear(b.years);
    })
    .slice(0, limit);
}
