import type { CuratedRecall, RecallItem } from '../core/types';
import { idbCacheGet, idbCacheSet } from './localCacheDb';

interface NhtsaRecallRaw {
  NHTSACampaignNumber?: string;
  ReportReceivedDate?: string;
  Component?: string;
  Summary?: string;
  Remedy?: string;
}

const CACHE_PREFIX = 'carfix_nhtsa_v2_';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export async function fetchVehicleRecalls(
  make: string,
  model: string,
  year: number,
  euCurated: CuratedRecall[] = [],
  soldInUsa = true,
): Promise<{ items: RecallItem[]; liveLoaded: boolean; marketScope: 'US_AND_EU' | 'EU_ONLY' }> {
  const curatedItems: RecallItem[] = euCurated.map((r) => ({
    id: r.id,
    source: 'EU_CURATED',
    date: r.date,
    component: r.component,
    summary: r.summary,
    remedy: r.remedy,
  }));

  // I modelli EU-only non vanno interrogati su NHTSA USA per evitare falsi "0 richiami"
  if (!soldInUsa) {
    return {
      items: curatedItems,
      liveLoaded: false,
      marketScope: 'EU_ONLY',
    };
  }

  const cacheKey = `${CACHE_PREFIX}${make.toUpperCase()}_${model.toUpperCase()}_${year}`;
  const cached = await idbCacheGet<RecallItem[]>(cacheKey);
  if (cached) {
    return {
      items: [...curatedItems, ...cached],
      liveLoaded: true,
      marketScope: 'US_AND_EU',
    };
  }

  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5500);
    const url = `https://api.nhtsa.gov/recalls/recallsByVehicle?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}&modelYear=${encodeURIComponent(String(year))}`;

    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timeout);

    if (!res.ok) {
      return { items: curatedItems, liveLoaded: false, marketScope: 'US_AND_EU' };
    }

    const data = (await res.json()) as { results?: NhtsaRecallRaw[] };
    const liveItems: RecallItem[] = (data.results ?? []).slice(0, 6).map((item, idx) => ({
      id: item.NHTSACampaignNumber ?? `nhtsa-${idx}`,
      source: 'NHTSA_LIVE',
      date: item.ReportReceivedDate ?? 'N/D',
      component: item.Component ?? 'Componente NHTSA',
      summary: item.Summary ?? 'Bollettino di sicurezza ufficiale registrato presso NHTSA.',
      remedy: item.Remedy ?? 'Verifica numero telaio (VIN) presso rete ufficiale.',
    }));

    await idbCacheSet(cacheKey, liveItems, CACHE_TTL_MS);

    return {
      items: [...curatedItems, ...liveItems],
      liveLoaded: true,
      marketScope: 'US_AND_EU',
    };
  } catch {
    return { items: curatedItems, liveLoaded: false, marketScope: 'US_AND_EU' };
  }
}
