import type {
  EngineWiki,
  RealModSpec,
  VehicleModel,
  VisualModsConfig,
} from '../core/types';
import { idbCacheGet, idbCacheSet } from './localCacheDb';

export interface LiveWikiSummary {
  title: string;
  description: string;
  extract: string;
  pageUrl: string;
  thumbnailUrl?: string;
  source: 'IT_WIKI' | 'EN_WIKI' | 'FALLBACK';
}

export interface NhtsaComplaintGroup {
  component: string;
  count: number;
  sampleSummary: string;
}

export interface NhtsaComplaintsReport {
  totalCount: number;
  topComponents: NhtsaComplaintGroup[];
  liveLoaded: boolean;
  marketScope?: 'US_AND_EU' | 'EU_ONLY';
}

export interface LiveVehicleTelemetry {
  baseHp: number;
  baseNm: number;
  liveHp: number;
  liveNm: number;
  hpDelta: number;
  nmDelta: number;
  base0To100: number;
  live0To100: number;
  topSpeedKmh: number;
  estimatedWeightKg: number;
  powerToWeightKgPerHp: number;
  activeModsSummary: string[];
}

const WIKI_CACHE_PREFIX = 'carfix_wiki_live_v3_';
const COMPLAINTS_CACHE_PREFIX = 'carfix_nhtsa_cmp_v2_';
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface WikiRestResponse {
  title?: string;
  description?: string;
  extract?: string;
  content_urls?: {
    desktop?: { page?: string };
  };
  thumbnail?: {
    source?: string;
  };
}

export function cleanWikiExtract(text: string): string {
  return text
    .replace(/\r/g, '')
    .replace(/^={2,}\s*(.*?)\s*={2,}$/gm, '$1:')
    .replace(/={2,}/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function queryFullWikiExtract(
  lang: 'it' | 'en',
  exactTitle: string,
): Promise<{ extract?: string; thumbnail?: string } | null> {
  try {
    const url = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages&exchars=1600&explaintext=1&pithumbsize=640&titles=${encodeURIComponent(exactTitle)}&format=json&origin=*`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      query?: {
        pages?: Record<string, { extract?: string; thumbnail?: { source?: string } }>;
      };
    };
    const page = data.query?.pages ? Object.values(data.query.pages)[0] : null;
    if (!page?.extract) return null;
    return { extract: cleanWikiExtract(page.extract), thumbnail: page.thumbnail?.source };
  } catch {
    return null;
  }
}

async function queryExactWikiSlug(lang: 'it' | 'en', exactSlug: string): Promise<LiveWikiSummary | null> {
  try {
    const encodedSlug = encodeURIComponent(exactSlug.replace(/\s+/g, '_'));
    const directUrl = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodedSlug}`;
    const res = await fetch(directUrl, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return null;
    const data = (await res.json()) as WikiRestResponse;
    if (!data.extract || data.extract.length <= 30) return null;
    const resolvedTitle = data.title ?? exactSlug.replace(/_/g, ' ');
    const deep = await queryFullWikiExtract(lang, resolvedTitle);
    return {
      title: resolvedTitle,
      description: data.description ?? `Scheda enciclopedica ${lang.toUpperCase()}`,
      extract:
        deep?.extract && deep.extract.length > data.extract.length
          ? deep.extract
          : cleanWikiExtract(data.extract),
      pageUrl:
        data.content_urls?.desktop?.page ??
        `https://${lang}.wikipedia.org/wiki/${encodedSlug}`,
      thumbnailUrl: deep?.thumbnail ?? data.thumbnail?.source,
      source: lang === 'it' ? 'IT_WIKI' : 'EN_WIKI',
    };
  } catch {
    return null;
  }
}

async function queryWikiSummary(lang: 'it' | 'en', titleOrQuery: string): Promise<LiveWikiSummary | null> {
  const exact = await queryExactWikiSlug(lang, titleOrQuery);
  if (exact) return exact;

  try {
    const searchUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(titleOrQuery)}&srlimit=1&format=json&origin=*`;
    const sRes = await fetch(searchUrl, { signal: AbortSignal.timeout(4500) });
    if (!sRes.ok) return null;
    const sData = (await sRes.json()) as {
      query?: { search?: Array<{ title?: string }> };
    };
    const hitTitle = sData.query?.search?.[0]?.title;
    if (!hitTitle) return null;
    return await queryExactWikiSlug(lang, hitTitle);
  } catch {
    return null;
  }
}

export async function fetchWikiLiveSearch(query: string): Promise<LiveWikiSummary | null> {
  const q = query.trim();
  if (q.length < 2) return null;
  const itHit = await queryWikiSummary('it', q);
  if (itHit) return itHit;
  return await queryWikiSummary('en', q);
}

const ENGINE_WIKI_CACHE_PREFIX = 'carfix_engine_sym_wiki_v1_';

/**
 * Risolve la scheda enciclopedica dell'auto simbolica dichiarata sul singolo motore
 * (`engine.symbolicVehicleTitle` -> `engine.symbolicVehicleFallbackTitle`).
 * Non effettua MAI fallback su auto di altri marchi/motori (es. nessuna Golf IV su motori non-VAG):
 * se nessun titolo coerente restituisce risultati, ritorna `null` così il box viene nascosto.
 */
export async function fetchEngineSymbolicWiki(engine: EngineWiki): Promise<LiveWikiSummary | null> {
  const primary = engine.symbolicVehicleTitle.trim();
  if (!primary) return null;

  const secondary = engine.symbolicVehicleFallbackTitle?.trim() || '';
  const cacheKey = `${ENGINE_WIKI_CACHE_PREFIX}${engine.id}_${primary.toLowerCase().replace(/\s+/g, '_')}`;

  const cached = await idbCacheGet<LiveWikiSummary>(cacheKey);
  if (cached) return cached;

  const candidates = [primary, ...(secondary && secondary !== primary ? [secondary] : [])];

  // 1. Titolo esatto su Wikipedia IT per primario e secondario
  for (const title of candidates) {
    const itExact = await queryExactWikiSlug('it', title);
    if (itExact) {
      await idbCacheSet(cacheKey, itExact, CACHE_TTL_MS);
      return itExact;
    }
  }

  // 2. Ricerca controllata su Wikipedia IT per primario/secondario, poi EN esatto
  for (const title of candidates) {
    const itSearch = await queryWikiSummary('it', title);
    if (itSearch) {
      await idbCacheSet(cacheKey, itSearch, CACHE_TTL_MS);
      return itSearch;
    }
    const enExact = await queryExactWikiSlug('en', title);
    if (enExact) {
      await idbCacheSet(cacheKey, enExact, CACHE_TTL_MS);
      return enExact;
    }
  }

  return null;
}

/**
 * Usa lo slug esplicito `vehicle.wikiSlug` (es. Volkswagen_Golf_V) evitando
 * query fuzzy che possono agganciare la generazione sbagliata (es. Golf IV).
 */
export async function fetchVehicleLiveWiki(vehicle: VehicleModel): Promise<LiveWikiSummary> {
  const explicitSlug = vehicle.wikiSlug;
  const cacheKey = `${WIKI_CACHE_PREFIX}${explicitSlug.toLowerCase()}`;

  const cached = await idbCacheGet<LiveWikiSummary>(cacheKey);
  if (cached) return cached;

  // 1. Prova slug esatto su Wikipedia IT
  const itExact = await queryExactWikiSlug('it', explicitSlug);
  if (itExact) {
    await idbCacheSet(cacheKey, itExact, CACHE_TTL_MS);
    return itExact;
  }

  // 2. Prova slug esatto su Wikipedia EN (es. Volkswagen_Golf_Mk5 / modello internazionale)
  const enExact = await queryExactWikiSlug('en', explicitSlug);
  if (enExact) {
    await idbCacheSet(cacheKey, enExact, CACHE_TTL_MS);
    return enExact;
  }

  // 3. Fallback controllato con ricerca su slug esplicito leggibile
  const readableQuery = explicitSlug.replace(/_/g, ' ');
  const fallbackHit = (await queryWikiSummary('it', readableQuery)) ?? (await queryWikiSummary('en', readableQuery));
  if (fallbackHit) {
    await idbCacheSet(cacheKey, fallbackHit, CACHE_TTL_MS);
    return fallbackHit;
  }

  return {
    title: `${vehicle.brand} ${vehicle.model}`,
    description: `${vehicle.generation} · ${vehicle.years}`,
    extract: vehicle.highlightNote,
    pageUrl: `https://it.wikipedia.org/wiki/${encodeURIComponent(explicitSlug)}`,
    source: 'FALLBACK',
  };
}

export async function fetchNhtsaOwnerComplaints(
  make: string,
  model: string,
  year: number,
  soldInUsa = true,
): Promise<NhtsaComplaintsReport> {
  if (!soldInUsa) {
    return { totalCount: 0, topComponents: [], liveLoaded: false, marketScope: 'EU_ONLY' };
  }

  const cacheKey = `${COMPLAINTS_CACHE_PREFIX}${make.toUpperCase()}_${model.toUpperCase()}_${year}`;
  const cached = await idbCacheGet<NhtsaComplaintsReport>(cacheKey);
  if (cached) return cached;

  try {
    const url = `https://api.nhtsa.gov/complaints/complaintsByVehicle?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}&modelYear=${encodeURIComponent(String(year))}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5500) });
    if (!res.ok) return { totalCount: 0, topComponents: [], liveLoaded: false, marketScope: 'US_AND_EU' };

    const data = (await res.json()) as {
      count?: number;
      results?: Array<{ components?: string; summary?: string }>;
    };
    const grouped = new Map<string, { count: number; sampleSummary: string }>();
    for (const item of data.results ?? []) {
      const comp = (item.components || 'ALTRO').split(',')[0].trim();
      const prev = grouped.get(comp);
      if (prev) {
        prev.count++;
      } else {
        grouped.set(comp, {
          count: 1,
          sampleSummary: (item.summary || '').slice(0, 220),
        });
      }
    }

    const topComponents: NhtsaComplaintGroup[] = Array.from(grouped.entries())
      .map(([component, info]) => ({
        component,
        count: info.count,
        sampleSummary: info.sampleSummary,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const report: NhtsaComplaintsReport = {
      totalCount: data.count ?? (data.results?.length ?? 0),
      topComponents,
      liveLoaded: true,
      marketScope: 'US_AND_EU',
    };

    await idbCacheSet(cacheKey, report, 24 * 60 * 60 * 1000);
    return report;
  } catch {
    return { totalCount: 0, topComponents: [], liveLoaded: false, marketScope: 'US_AND_EU' };
  }
}

function estimateBaseWeightKg(vehicle: VehicleModel): number {
  const lower = vehicle.model.toLowerCase();
  if (lower.includes('r32')) return 1540;
  switch (vehicle.bodyArchetype) {
    case 'hatchback':
      return vehicle.brand === 'Fiat' && lower.includes('panda') ? 1050 : 1360;
    case 'sedan':
      return 1540;
    case 'wagon':
      return 1610;
    case 'coupe':
      return 1460;
    case 'suv':
      return 1840;
    case 'muscle':
      return 1760;
    case 'jdm':
      return lower.includes('mx-5') ? 1070 : 1420;
    default:
      return 1420;
  }
}

export function computeLiveVehicleTelemetry(
  vehicle: VehicleModel,
  engine: EngineWiki,
  visualMods: VisualModsConfig,
  installedModSpecs: RealModSpec[] = [],
): LiveVehicleTelemetry {
  const baseWeight = estimateBaseWeightKg(vehicle);
  const isOemR32 = vehicle.model.toLowerCase().includes('r32') || vehicle.id.endsWith('-r32');

  let hpDelta = 0;
  let nmDelta = 0;
  let zeroHundredModDelta = 0;
  let weightDelta = 0;
  const activeModsSummary: string[] = [];

  for (const mod of installedModSpecs) {
    const avgHp = Math.round((mod.hpGainMin + mod.hpGainMax) / 2);
    const avgNm = Math.round((mod.nmGainMin + mod.nmGainMax) / 2);
    hpDelta += avgHp;
    nmDelta += avgNm;
    zeroHundredModDelta += mod.zeroToHundredDeltaSec;
    if (mod.id === 'cerchi-forgiati') weightDelta -= 16;
    activeModsSummary.push(mod.name.split('(')[0].trim());
  }

  // Non conteggiare lo scarico centrale R32 come "+mod" su un'auto che esce già R32 di serie
  if (visualMods.exhaustStyle === 'r32_center' && !isOemR32) {
    hpDelta += engine.fuelType === 'Benzina' ? 3 : 2;
    nmDelta += 4;
    activeModsSummary.push('Scarico R32 Centrale');
  } else if (visualMods.exhaustStyle === 'quad') {
    hpDelta += engine.fuelType === 'Elettrico' ? 0 : 12;
    nmDelta += engine.fuelType === 'Elettrico' ? 0 : 18;
    zeroHundredModDelta -= 0.15;
    activeModsSummary.push('Scarico Quad / Downpipe');
  }

  if (visualMods.lowered) {
    zeroHundredModDelta -= 0.12;
    activeModsSummary.push('Assetto Coilover -35mm');
  }
  if (visualMods.bremboCalipers) {
    activeModsSummary.push('Pinze Brembo Racing');
  }
  if (visualMods.rimFinish === 'gold' || visualMods.rimStyle === 'oz_ultraleggera') {
    weightDelta -= 12;
    zeroHundredModDelta -= 0.1;
  }
  if (visualMods.spoiler) {
    activeModsSummary.push('Spoiler Clubsport');
  }

  const liveHp = vehicle.powerHp + hpDelta;
  const liveNm = vehicle.torqueNm + nmDelta;
  const estimatedWeightKg = Math.max(890, baseWeight + weightDelta);

  const rawBase0100 =
    typeof vehicle.zeroToHundredSec === 'number'
      ? vehicle.zeroToHundredSec
      : Math.max(2.9, Math.min(14.5, (baseWeight / Math.max(55, vehicle.powerHp)) * 0.88 + 1.45));
  const base0To100 = Number(rawBase0100.toFixed(1));

  const hpFactor = vehicle.powerHp / Math.max(vehicle.powerHp, liveHp);
  const live0To100 = Number(
    Math.max(2.1, Math.min(base0To100, rawBase0100 * Math.pow(hpFactor, 0.85) + zeroHundredModDelta)).toFixed(1),
  );

  const topSpeedKmh = Math.round(Math.min(340, 145 + Math.pow(liveHp, 0.62) * 3.8));
  const powerToWeightKgPerHp = Number((estimatedWeightKg / Math.max(1, liveHp)).toFixed(2));

  return {
    baseHp: vehicle.powerHp,
    baseNm: vehicle.torqueNm,
    liveHp,
    liveNm,
    hpDelta,
    nmDelta,
    base0To100,
    live0To100,
    topSpeedKmh,
    estimatedWeightKg,
    powerToWeightKgPerHp,
    activeModsSummary: Array.from(new Set(activeModsSummary)),
  };
}
