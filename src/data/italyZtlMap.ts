import type { EuroClass, FuelType } from '../core/types';

export type ZtlFuelOption = 'diesel' | 'benzina' | 'gpl_metano' | 'ibrido' | 'elettrico';
export type ZtlTrafficStatus = 'free' | 'limited' | 'banned';

export type ItalyRegionId =
  | 'piemonte'
  | 'valle-daosta'
  | 'lombardia'
  | 'trentino-alto-adige'
  | 'veneto'
  | 'friuli-venezia-giulia'
  | 'liguria'
  | 'emilia-romagna'
  | 'toscana'
  | 'umbria'
  | 'marche'
  | 'lazio'
  | 'abruzzo'
  | 'molise'
  | 'campania'
  | 'puglia'
  | 'basilicata'
  | 'calabria'
  | 'sicilia'
  | 'sardegna';

export interface ItalyCityOption {
  id: string;
  name: string;
  regionId: ItalyRegionId;
  x: number;
  y: number;
  zoneLabel: string;
}

export interface ItalyRegionMeta {
  id: ItalyRegionId;
  name: string;
  macroArea: 'bacino_padano' | 'nord_alpino' | 'centro_ztl' | 'sud_isole';
  svgPath: string;
  labelX: number;
  labelY: number;
}

export interface ItalyZtlVerdict {
  status: ZtlTrafficStatus;
  emoji: '🟢' | '🟡' | '🔴';
  statusLabel: string;
  cityName: string;
  regionName: string;
  zoneLabel: string;
  summary: string;
  derogations: string;
  tags: string[];
}

export function mapEngineFuelToZtlFuel(fuelType?: FuelType | null): ZtlFuelOption {
  if (fuelType === 'Diesel') return 'diesel';
  if (fuelType === 'GPL/Metano') return 'gpl_metano';
  if (fuelType === 'Ibrido') return 'ibrido';
  if (fuelType === 'Elettrico') return 'elettrico';
  return 'benzina';
}

/**
 * Tutte le 20 regioni italiane in geometria SVG 100% locale (viewBox 0 0 360 440, zero API/tile esterne).
 */
export const ITALY_REGIONS: ItalyRegionMeta[] = [
  {
    id: 'valle-daosta',
    name: "Valle d'Aosta",
    macroArea: 'nord_alpino',
    svgPath: 'M 42 58 L 66 54 L 72 68 L 54 74 L 40 68 Z',
    labelX: 56,
    labelY: 64,
  },
  {
    id: 'piemonte',
    name: 'Piemonte',
    macroArea: 'bacino_padano',
    svgPath: 'M 40 68 L 54 74 L 72 68 L 86 58 L 94 74 L 92 104 L 78 118 L 58 122 L 42 106 L 34 86 Z',
    labelX: 66,
    labelY: 94,
  },
  {
    id: 'liguria',
    name: 'Liguria',
    macroArea: 'centro_ztl',
    svgPath: 'M 54 122 L 78 118 L 106 116 L 122 128 L 114 138 L 88 128 L 60 134 Z',
    labelX: 88,
    labelY: 126,
  },
  {
    id: 'lombardia',
    name: 'Lombardia',
    macroArea: 'bacino_padano',
    svgPath: 'M 86 58 L 110 42 L 136 46 L 148 64 L 152 96 L 138 106 L 106 108 L 92 104 L 94 74 Z',
    labelX: 120,
    labelY: 78,
  },
  {
    id: 'trentino-alto-adige',
    name: 'Trentino-Alto Adige',
    macroArea: 'nord_alpino',
    svgPath: 'M 136 46 L 154 24 L 184 26 L 194 48 L 176 68 L 152 68 L 148 64 Z',
    labelX: 166,
    labelY: 48,
  },
  {
    id: 'veneto',
    name: 'Veneto',
    macroArea: 'bacino_padano',
    svgPath: 'M 152 68 L 176 68 L 194 48 L 210 62 L 210 92 L 194 108 L 166 110 L 152 96 Z',
    labelX: 182,
    labelY: 86,
  },
  {
    id: 'friuli-venezia-giulia',
    name: 'Friuli-Venezia Giulia',
    macroArea: 'nord_alpino',
    svgPath: 'M 194 48 L 222 44 L 236 66 L 234 86 L 216 92 L 210 92 L 210 62 Z',
    labelX: 218,
    labelY: 68,
  },
  {
    id: 'emilia-romagna',
    name: 'Emilia-Romagna',
    macroArea: 'bacino_padano',
    svgPath: 'M 92 104 L 106 108 L 138 106 L 166 110 L 194 108 L 204 128 L 192 146 L 158 140 L 122 128 L 106 116 Z',
    labelX: 152,
    labelY: 124,
  },
  {
    id: 'toscana',
    name: 'Toscana',
    macroArea: 'centro_ztl',
    svgPath: 'M 114 138 L 122 128 L 158 140 L 176 154 L 172 184 L 156 200 L 136 196 L 124 170 Z',
    labelX: 146,
    labelY: 168,
  },
  {
    id: 'marche',
    name: 'Marche',
    macroArea: 'sud_isole',
    svgPath: 'M 176 154 L 192 146 L 204 146 L 218 172 L 212 194 L 192 192 L 184 170 Z',
    labelX: 198,
    labelY: 170,
  },
  {
    id: 'umbria',
    name: 'Umbria',
    macroArea: 'sud_isole',
    svgPath: 'M 176 154 L 184 170 L 192 192 L 184 206 L 168 202 L 172 184 Z',
    labelX: 178,
    labelY: 184,
  },
  {
    id: 'lazio',
    name: 'Lazio',
    macroArea: 'centro_ztl',
    svgPath: 'M 156 200 L 168 202 L 184 206 L 202 214 L 208 242 L 188 250 L 164 234 L 152 214 Z',
    labelX: 178,
    labelY: 226,
  },
  {
    id: 'abruzzo',
    name: 'Abruzzo',
    macroArea: 'sud_isole',
    svgPath: 'M 192 192 L 212 194 L 234 210 L 230 232 L 208 232 L 202 214 L 184 206 Z',
    labelX: 212,
    labelY: 214,
  },
  {
    id: 'molise',
    name: 'Molise',
    macroArea: 'sud_isole',
    svgPath: 'M 208 232 L 230 232 L 246 244 L 236 256 L 216 250 L 208 242 Z',
    labelX: 226,
    labelY: 244,
  },
  {
    id: 'campania',
    name: 'Campania',
    macroArea: 'centro_ztl',
    svgPath: 'M 208 242 L 216 250 L 236 256 L 250 274 L 246 294 L 226 290 L 206 270 L 198 254 Z',
    labelX: 224,
    labelY: 270,
  },
  {
    id: 'puglia',
    name: 'Puglia',
    macroArea: 'sud_isole',
    svgPath: 'M 246 244 L 274 248 L 288 264 L 314 282 L 332 308 L 320 322 L 296 300 L 272 286 L 250 274 L 236 256 Z',
    labelX: 284,
    labelY: 278,
  },
  {
    id: 'basilicata',
    name: 'Basilicata',
    macroArea: 'sud_isole',
    svgPath: 'M 250 274 L 272 286 L 280 304 L 266 314 L 248 308 L 246 294 Z',
    labelX: 262,
    labelY: 296,
  },
  {
    id: 'calabria',
    name: 'Calabria',
    macroArea: 'sud_isole',
    svgPath: 'M 248 308 L 266 314 L 280 326 L 278 352 L 262 384 L 246 382 L 252 350 L 244 328 Z',
    labelX: 262,
    labelY: 348,
  },
  {
    id: 'sicilia',
    name: 'Sicilia',
    macroArea: 'sud_isole',
    svgPath: 'M 156 384 L 204 380 L 238 380 L 234 404 L 218 424 L 182 414 L 154 398 Z',
    labelX: 196,
    labelY: 400,
  },
  {
    id: 'sardegna',
    name: 'Sardegna',
    macroArea: 'sud_isole',
    svgPath: 'M 54 258 L 82 252 L 94 276 L 92 318 L 78 346 L 56 344 L 48 312 L 48 278 Z',
    labelX: 70,
    labelY: 300,
  },
];

export const ITALY_REGIONS_BY_ID: Record<ItalyRegionId, ItalyRegionMeta> = Object.fromEntries(
  ITALY_REGIONS.map((r) => [r.id, r]),
) as Record<ItalyRegionId, ItalyRegionMeta>;

export const ITALY_CITIES: ItalyCityOption[] = [
  // Lombardia
  { id: 'milano', name: 'Milano', regionId: 'lombardia', x: 112, y: 84, zoneLabel: 'Area B & Area C' },
  { id: 'bergamo', name: 'Bergamo', regionId: 'lombardia', x: 126, y: 78, zoneLabel: 'Fascia 1 · Bacino Padano' },
  { id: 'brescia', name: 'Brescia', regionId: 'lombardia', x: 140, y: 82, zoneLabel: 'Fascia 1 · Bacino Padano' },
  // Piemonte
  { id: 'torino', name: 'Torino', regionId: 'piemonte', x: 58, y: 92, zoneLabel: 'Agglomerato Torino · Bacino Padano' },
  { id: 'alessandria', name: 'Alessandria', regionId: 'piemonte', x: 80, y: 108, zoneLabel: 'Comune Pianura Piemonte' },
  // Valle d'Aosta
  { id: 'aosta', name: 'Aosta', regionId: 'valle-daosta', x: 56, y: 64, zoneLabel: 'ZTL Centro Storico' },
  // Trentino-Alto Adige
  { id: 'trento', name: 'Trento', regionId: 'trentino-alto-adige', x: 164, y: 58, zoneLabel: 'ZTL Urbana Trento' },
  { id: 'bolzano', name: 'Bolzano', regionId: 'trentino-alto-adige', x: 168, y: 42, zoneLabel: 'Zona Traffico Ambientale Bolzano' },
  // Veneto
  { id: 'venezia', name: 'Venezia', regionId: 'veneto', x: 196, y: 92, zoneLabel: 'Agglomerato Venezia/Mestre · Bacino Padano' },
  { id: 'padova', name: 'Padova', regionId: 'veneto', x: 184, y: 94, zoneLabel: 'Agglomerato Padova · Bacino Padano' },
  { id: 'verona', name: 'Verona', regionId: 'veneto', x: 164, y: 94, zoneLabel: 'Agglomerato Verona · Bacino Padano' },
  // Friuli-Venezia Giulia
  { id: 'trieste', name: 'Trieste', regionId: 'friuli-venezia-giulia', x: 230, y: 80, zoneLabel: 'ZTL Centro Trieste' },
  { id: 'udine', name: 'Udine', regionId: 'friuli-venezia-giulia', x: 218, y: 66, zoneLabel: 'ZTL Urbana Udine' },
  // Liguria
  { id: 'genova', name: 'Genova', regionId: 'liguria', x: 88, y: 124, zoneLabel: 'Area 1 Ambientale Genova' },
  // Emilia-Romagna
  { id: 'bologna', name: 'Bologna', regionId: 'emilia-romagna', x: 158, y: 124, zoneLabel: 'PAIR 2030 · Bacino Padano' },
  { id: 'modena', name: 'Modena', regionId: 'emilia-romagna', x: 144, y: 120, zoneLabel: 'PAIR 2030 · Bacino Padano' },
  { id: 'rimini', name: 'Rimini', regionId: 'emilia-romagna', x: 192, y: 138, zoneLabel: 'PAIR 2030 · Bacino Padano' },
  // Toscana
  { id: 'firenze', name: 'Firenze', regionId: 'toscana', x: 154, y: 158, zoneLabel: 'Scudo Verde & ZTL Firenze' },
  // Umbria
  { id: 'perugia', name: 'Perugia', regionId: 'umbria', x: 178, y: 182, zoneLabel: 'ZTL Centro & Emergenze PM10' },
  // Marche
  { id: 'ancona', name: 'Ancona', regionId: 'marche', x: 206, y: 164, zoneLabel: 'ZTL & Misure Stagionali' },
  // Lazio
  { id: 'roma', name: 'Roma', regionId: 'lazio', x: 176, y: 226, zoneLabel: 'Fascia Verde & ZTL Roma' },
  // Abruzzo
  { id: 'pescara', name: 'Pescara', regionId: 'abruzzo', x: 224, y: 212, zoneLabel: 'ZTL & Misure Anti-PM10' },
  { id: 'laquila', name: "L'Aquila", regionId: 'abruzzo', x: 204, y: 216, zoneLabel: 'ZTL Centro Storico' },
  // Molise
  { id: 'campobasso', name: 'Campobasso', regionId: 'molise', x: 226, y: 244, zoneLabel: 'ZTL Centro Storico' },
  // Campania
  { id: 'napoli', name: 'Napoli', regionId: 'campania', x: 220, y: 270, zoneLabel: 'Limitazioni Ambientali & ZTL Napoli' },
  // Puglia
  { id: 'bari', name: 'Bari', regionId: 'puglia', x: 282, y: 272, zoneLabel: 'ZTL Centro & Ordinanze Locali' },
  // Basilicata
  { id: 'potenza', name: 'Potenza', regionId: 'basilicata', x: 258, y: 294, zoneLabel: 'ZTL Centro Storico' },
  // Calabria
  { id: 'reggio-calabria', name: 'Reggio Calabria', regionId: 'calabria', x: 252, y: 378, zoneLabel: 'ZTL Centro Storico' },
  { id: 'catanzaro', name: 'Catanzaro', regionId: 'calabria', x: 268, y: 348, zoneLabel: 'ZTL Centro Storico' },
  // Sicilia
  { id: 'palermo', name: 'Palermo', regionId: 'sicilia', x: 174, y: 388, zoneLabel: 'ZTL Centrale Palermo' },
  { id: 'catania', name: 'Catania', regionId: 'sicilia', x: 224, y: 400, zoneLabel: 'ZTL & Misure Ambientali Catania' },
  // Sardegna
  { id: 'cagliari', name: 'Cagliari', regionId: 'sardegna', x: 74, y: 336, zoneLabel: 'ZTL Centro Storico Cagliari' },
];

export const ITALY_CITIES_BY_ID: Record<string, ItalyCityOption> = Object.fromEntries(
  ITALY_CITIES.map((c) => [c.id, c]),
);

export function getCitiesForRegion(regionId: ItalyRegionId): ItalyCityOption[] {
  return ITALY_CITIES.filter((c) => c.regionId === regionId);
}

const EURO_NUM: Record<EuroClass, number> = {
  EURO_0: 0,
  EURO_1: 1,
  EURO_2: 2,
  EURO_3: 3,
  EURO_4: 4,
  EURO_5: 5,
  EURO_6: 6,
  EURO_7: 7,
};

function makeVerdict(
  status: ZtlTrafficStatus,
  city: ItalyCityOption,
  summary: string,
  derogations: string,
  tags: string[],
): ItalyZtlVerdict {
  const region = ITALY_REGIONS_BY_ID[city.regionId];
  return {
    status,
    emoji: status === 'free' ? '🟢' : status === 'limited' ? '🟡' : '🔴',
    statusLabel:
      status === 'free'
        ? 'Circolazione libera'
        : status === 'limited'
          ? 'Limitata / Stagionale / Emergenza PM10'
          : 'Bandita',
    cityName: city.name,
    regionName: region.name,
    zoneLabel: city.zoneLabel,
    summary,
    derogations,
    tags,
  };
}

/**
 * Motore normativo deterministico 2026: valuta Euro (0-7) × Alimentazione × Regione/Città.
 * Distingue chiaramente Diesel vs Benzina vs GPL/Metano, Milano Area B attiva su Diesel Euro 5
 * e proroga nazionale Bacino Padano Diesel Euro 5 al 1° ottobre 2027 (DL 167/2026).
 */
export function evaluateItalyZtlStatus(
  euro: EuroClass,
  fuel: ZtlFuelOption,
  regionId: ItalyRegionId,
  cityId?: string,
): ItalyZtlVerdict {
  const regionCities = getCitiesForRegion(regionId);
  const city =
    (cityId && ITALY_CITIES_BY_ID[cityId]?.regionId === regionId
      ? ITALY_CITIES_BY_ID[cityId]
      : regionCities[0]) ?? ITALY_CITIES[0];
  const region = ITALY_REGIONS_BY_ID[city.regionId];
  const n = EURO_NUM[euro];

  // Elettrico 100% BEV -> accesso libero ovunque in Italia (Area B / Area C / Fascia Verde / Bacino Padano)
  if (fuel === 'elettrico') {
    return makeVerdict(
      'free',
      city,
      city.id === 'milano'
        ? 'Circolazione libera e gratuita nel 2026 in Area B e Area C Milano per tutti i veicoli 100% elettrici (BEV).'
        : `Circolazione libera nel 2026 a ${city.name} (${region.name}) per veicoli 100% elettrici (zero emissioni allo scarico).`,
      'Esenti da tutti i blocchi antismog PM10; verifica solo l’eventuale registrazione targa gratuita per i varchi ZTL del centro storico.',
      ['Zero Scarico', 'Esente PM10', n === 7 ? 'Euro 7 Freni & SoH' : 'Accesso Libero'],
    );
  }

  // Ibrido (Full / Mild / PHEV) -> accesso libero su Euro 4/5/6/7; eventuale controllo su vecchissime Euro <= 3
  if (fuel === 'ibrido') {
    if (n <= 2) {
      return makeVerdict(
        'limited',
        city,
        `Ibrido di primissima generazione Euro ${n}: verifica la classificazione ambientale locale a ${city.name}.`,
        'Controlla le deroghe regionali o certificato storico CRS.',
        ['Verifica Ordinanza', 'Storico CRS'],
      );
    }
    return makeVerdict(
      'free',
      city,
      city.id === 'milano'
        ? `Ibrido Euro ${n} circola liberamente in Area B Milano nel 2026 (in Area C esenzione o ticket in base alle emissioni CO₂ g/km).`
        : `Ibrido Euro ${n} circola liberamente a ${city.name} (${region.name}) nel 2026 senza blocchi PM10.`,
      'Restano validi solo i varchi ZTL centro storico riservati a residenti/autorizzati (molti Comuni prevedono agevolazioni sosta).',
      ['Ibrido Libero 2026', 'Esente PM10'],
    );
  }

  // Euro 7 e Euro 6 -> quasi sempre libera (note future su Milano Diesel Euro 6a/b/c)
  if (n >= 6) {
    if (city.id === 'milano' && fuel === 'diesel' && n === 6) {
      return makeVerdict(
        'free',
        city,
        'Nel 2026 i Diesel Euro 6 accedono liberamente in Area B Milano (attenzione: per Euro 6a/b/c lo stop programmato partirà dal 1° ottobre 2028; 6d-TEMP/6d oltre il 2030).',
        'Accesso Area B gratuito; per Area C resta il ticket giornaliero (salvo esenzioni).',
        ['Area B OK 2026', 'Stop 6a/b/c dal 2028'],
      );
    }
    return makeVerdict(
      'free',
      city,
      `Circolazione libera nel 2026 su tutto il territorio urbano di ${city.name} (${region.name}) per ${fuel === 'diesel' ? 'Diesel' : fuel === 'gpl_metano' ? 'GPL / Metano' : 'Benzina'} Euro ${n}.`,
      'Restano sempre validi i soli varchi ZTL del centro storico riservati a residenti e autorizzati.',
      ['Libera 2026', `Euro ${n}`],
    );
  }

  // ===================== 1. MILANO (AREA B / AREA C) =====================
  if (city.id === 'milano') {
    if (fuel === 'diesel') {
      if (n <= 5) {
        return makeVerdict(
          'banned',
          city,
          n === 5
            ? 'Bandita in Area B Milano (attiva lun–ven 7:30–19:30): il divieto comunale sui Diesel Euro 5 resta pienamente operativo anche nel 2026.'
            : `Bandita in Area B e Area C Milano (lun–ven 7:30–19:30) per tutti i Diesel Euro ${n}.`,
          'Possibili deroghe: scatola nera MoVe-In con tetto km annuo, pacchetto ingressi contingentati o veicolo storico CRS (≥ 40 anni libero / 20–39 anni con ingressi limitati).',
          ['Area B 7:30–19:30', 'Deroga MoVe-In', 'Storico CRS'],
        );
      }
    }
    if (fuel === 'benzina') {
      if (n <= 2) {
        return makeVerdict(
          'banned',
          city,
          `Bandita in Area B Milano (lun–ven 7:30–19:30) per Benzina Euro ${n}.`,
          'Deroga possibile con MoVe-In (km contingentati) o certificato storico CRS.',
          ['Area B 7:30–19:30', 'Deroga MoVe-In', 'Storico CRS'],
        );
      }
      if (n === 3) {
        return makeVerdict(
          'limited',
          city,
          'Benzina Euro 3 ancora ammessa in Area B nel 2026 ma soggetta a stretta in Area C e calendario divieti futuri.',
          'Verifica l’accesso in Area C (divieto attivo su Benzina Euro 2/3 a seconda del provvedimento) e giornate antismog.',
          ['Area B OK 2026', 'Attenzione Area C'],
        );
      }
      return makeVerdict(
        'free',
        city,
        `Benzina Euro ${n} circola liberamente in Area B Milano nel 2026 (ticket ordinario solo per Area C).`,
        'Nessuna limitazione antismog regionale nel 2026.',
        ['Area B Libera', 'Solo ticket Area C'],
      );
    }
    // GPL / Metano a Milano
    if (n === 0) {
      return makeVerdict(
        'banned',
        city,
        'Euro 0 bifuel/gas bandita in Area B Milano (lun–ven 7:30–19:30).',
        'Accesso consentito solo se veicolo storico CRS o con deroga specifica.',
        ['Area B 7:30–19:30', 'Storico CRS'],
      );
    }
    if (n <= 2) {
      return makeVerdict(
        'limited',
        city,
        `GPL / Metano Euro ${n} soggetta a verifica doppia alimentazione in Area B (esenti solo monofuel o con limiti locali).`,
        'Controlla la classificazione bifuel sul portale Area B del Comune di Milano.',
        ['Verifica Bifuel', 'Area B'],
      );
    }
    return makeVerdict(
      'free',
      city,
      `GPL / Metano Euro ${n} circola liberamente in Area B Milano nel 2026.`,
      'Per Area C verifica eventuali ticket/esenzioni per motori a gas.',
      ['Area B Libera', 'Gas Bifuel OK'],
    );
  }

  // ===================== 2. BACINO PADANO (Lombardia non-MI, Piemonte, Emilia-Romagna, Veneto) =====================
  if (region.macroArea === 'bacino_padano') {
    if (fuel === 'diesel') {
      if (n <= 4) {
        return makeVerdict(
          'banned',
          city,
          `Blocco strutturale feriale attivo a ${city.name} (${region.name}) per Diesel Euro ${n} (fascia tipica lun–ven 8:30–18:30, tutto l’anno o stagione invernale 1 ott – 31 mar).`,
          'Possibile adesione al sistema regionale MoVe-In (chilometraggio annuo limitato) oppure esenzione per auto d’interesse storico CRS.',
          ['Feriali 8:30–18:30', 'Deroga MoVe-In', 'Storico CRS'],
        );
      }
      // EURO 5 DIESEL nel Bacino Padano — Quadro 2026 DL 167/2026!
      return makeVerdict(
        'limited',
        city,
        `Proroga nazionale Bacino Padano per Diesel Euro 5 al 1° ottobre 2027 (DL 167/2026) con misure compensative regionali: a ${city.name} resta però attivo il blocco temporaneo durante le allerte emergenziali PM10 (semaforo arancione/rosso).`,
        'Fascia invernale 1 ott – 31 mar (8:30–18:30) solo in caso di superamento soglie PM10; disponibile adesione MoVe-In o storico CRS.',
        ['DL 167/2026 → 1 ott 2027', 'Stop Emergenza PM10', 'Deroga MoVe-In'],
      );
    }

    if (fuel === 'benzina') {
      if (n <= 1) {
        return makeVerdict(
          'banned',
          city,
          `Blocco permanente feriale a ${city.name} (${region.name}) per Benzina Euro ${n}.`,
          'Circolazione consentita solo con deroga MoVe-In o certificato storico CRS.',
          ['Feriali 8:30–18:30', 'Deroga MoVe-In', 'Storico CRS'],
        );
      }
      if (n === 2) {
        return makeVerdict(
          'limited',
          city,
          `Benzina Euro 2 soggetta a limitazioni stagionali invernali (1 ott – 31 mar, 8:30–18:30) o allerte PM10 nei comuni del Bacino Padano come ${city.name}.`,
          'Verifica deroga MoVe-In regionale o iscrizione storica CRS (≥ 20 anni).',
          ['Invernale 1 ott–31 mar', 'Emergenza PM10', 'Storico CRS'],
        );
      }
      return makeVerdict(
        'free',
        city,
        `Benzina Euro ${n} circola liberamente a ${city.name} nel 2026 (esente dai blocchi antismog del Bacino Padano).`,
        'Restano validi solo i varchi ZTL del centro storico.',
        ['Libera 2026', 'No blocchi PM10'],
      );
    }

    // GPL / Metano nel Bacino Padano
    if (n === 0) {
      return makeVerdict(
        'limited',
        city,
        `Euro 0 a GPL/Metano soggetta a limitazioni nei centri urbani principali come ${city.name} (salvo esenzioni locali).`,
        'Verifica eventuali deroghe storiche CRS o ordinanze comunali invernali.',
        ['Invernale / ZTL', 'Storico CRS'],
      );
    }
    return makeVerdict(
      'free',
      city,
      `GPL / Metano Euro ${n} esente dai blocchi antismog regionali a ${city.name} (${region.name}) nel 2026.`,
      'Accesso libero anche durante le allerte PM10 (salvo ZTL centro storico).',
      ['Esente PM10', 'GPL/Metano OK'],
    );
  }

  // ===================== 3. ROMA (FASCIA VERDE) =====================
  if (city.id === 'roma') {
    if (fuel === 'diesel') {
      if (n <= 3) {
        return makeVerdict(
          'banned',
          city,
          `Bandita permanentemente nella Fascia Verde di Roma (lun–sab) per Diesel Euro ${n}.`,
          'Accesso consentito solo per veicoli storici con CRS (ove previsto) o deroghe specifiche comunali.',
          ['Fascia Verde Roma', 'Divieto permanente', 'Storico CRS'],
        );
      }
      return makeVerdict(
        'limited',
        city,
        n === 4
          ? 'Diesel Euro 4 limitato a Roma (Fascia Verde / domeniche ecologiche ed emergenze PM10) con pacchetti deroghe e passaggio progressivo a Move-In Roma.'
          : 'Diesel Euro 5 soggetto a misure compensative 2026, domeniche ecologiche ed eventuali stop emergenziali PM10 nella Fascia Verde di Roma.',
        'Verifica sempre il calendario delle domeniche ecologiche e le deroghe Move-In di Roma Capitale.',
        ['Fascia Verde 2026', 'Domeniche Ecologiche', 'Deroga Move-In'],
      );
    }
    if (fuel === 'benzina') {
      if (n <= 2) {
        return makeVerdict(
          'banned',
          city,
          `Bandita nella Fascia Verde di Roma (lun–sab) per Benzina Euro ${n}.`,
          'Esenzioni solo per veicoli d’epoca/storici muniti di CRS registrato.',
          ['Fascia Verde Roma', 'Storico CRS'],
        );
      }
      if (n === 3) {
        return makeVerdict(
          'limited',
          city,
          'Benzina Euro 3 ammessa nei feriali ma soggetta a stop nelle domeniche ecologiche e nelle giornate di emergenza smog.',
          'Verifica il calendario domeniche ecologiche di Roma Capitale.',
          ['Domeniche Ecologiche', 'ZTL Centro'],
        );
      }
      return makeVerdict(
        'free',
        city,
        `Benzina Euro ${n} circola liberamente nella Fascia Verde di Roma nel 2026.`,
        'Restano validi i varchi ZTL del Centro Storico e le domeniche ecologiche totali.',
        ['Fascia Verde Libera', 'Solo ZTL Centro'],
      );
    }
    if (n === 0) {
      return makeVerdict(
        'limited',
        city,
        'Euro 0 bifuel/gas soggetta a restrizioni nella Fascia Verde di Roma.',
        'Verifica deroga storico CRS o alimentazione monofuel.',
        ['Fascia Verde', 'Storico CRS'],
      );
    }
    return makeVerdict(
      'free',
      city,
      `GPL / Metano Euro ${n} circola liberamente nella Fascia Verde di Roma nel 2026.`,
      'Solo i varchi ZTL centro storico restano riservati ai possessori di permesso.',
      ['Fascia Verde Libera', 'Gas OK'],
    );
  }

  // ===================== 4. FIRENZE / GENOVA / NAPOLI (GRANDI CENTRI ZTL AMBIENTALE) =====================
  if (city.id === 'firenze' || city.id === 'genova' || city.id === 'napoli') {
    if (fuel === 'diesel') {
      if (n <= 2 || (city.id === 'genova' && n === 3)) {
        return makeVerdict(
          'banned',
          city,
          `Bandita nelle fasce feriali a ${city.name} (${city.zoneLabel}) per Diesel Euro ${n}.`,
          'Possibili deroghe per auto storiche con CRS o fasce serali/festive secondo ordinanza comunale.',
          [city.zoneLabel, 'Feriali 7:00–19:00', 'Storico CRS'],
        );
      }
      if (n <= 4) {
        return makeVerdict(
          'limited',
          city,
          `Diesel Euro ${n} soggetto a limitazioni feriali/stagionali o emergenza PM10 a ${city.name} (${city.zoneLabel}).`,
          'Verifica fascia oraria invernale (tipicamente 8:30–18:30) ed eventuali deroghe residenti/CRS.',
          ['Stagionale / PM10', 'Verifica fascia oraria'],
        );
      }
      return makeVerdict(
        'free',
        city,
        `Diesel Euro 5 circola liberamente a ${city.name} nel 2026 (salvo eventuali picchi eccezionali PM10 o ZTL centro storico).`,
        'Nessun divieto strutturale attivo su Euro 5 nel 2026.',
        ['Libera 2026', 'Solo ZTL Centro'],
      );
    }

    if (fuel === 'benzina') {
      if (n <= 1) {
        return makeVerdict(
          'banned',
          city,
          `Benzina Euro ${n} bandita nelle fasce feriali della zona ambientale di ${city.name}.`,
          'Deroga possibile per veicoli storici certificati CRS.',
          [city.zoneLabel, 'Storico CRS'],
        );
      }
      if (n === 2) {
        return makeVerdict(
          'limited',
          city,
          `Benzina Euro 2 soggetta a limitazioni invernali o in giorni di allerta smog a ${city.name}.`,
          'Controlla fascia oraria feriale e calendario ordinanze comunali.',
          ['Limitata Inverno', 'Storico CRS'],
        );
      }
      return makeVerdict(
        'free',
        city,
        `Benzina Euro ${n} circola liberamente a ${city.name} nel 2026.`,
        'Accesso regolato solo nei varchi ZTL del centro storico.',
        ['Libera 2026'],
      );
    }

    return n === 0
      ? makeVerdict(
          'limited',
          city,
          `Euro 0 GPL/Metano soggetta a verifica nelle aree ambientali di ${city.name}.`,
          'Deroga per veicoli storici CRS.',
          ['Verifica ZTL', 'Storico CRS'],
        )
      : makeVerdict(
          'free',
          city,
          `GPL / Metano Euro ${n} circola liberamente a ${city.name} nel 2026.`,
          'Esente dai blocchi antismog (salvo ZTL centro storico).',
          ['Gas Libero 2026'],
        );
  }

  // ===================== 5. ALTRE REGIONI (ALPINE, CENTRO-SUD, ISOLE: Bari, Palermo, Catania, Cagliari, Trento, Bolzano, Trieste, ecc.) =====================
  if (fuel === 'diesel') {
    if (n <= 1) {
      return makeVerdict(
        'banned',
        city,
        `Diesel Euro ${n} bandito nelle aree centrali / ZTL ambientali di ${city.name} (${region.name}) nei giorni feriali.`,
        'Circolazione consentita di norma fuori dalle aree urbane centrali o con certificato storico CRS.',
        ['Stop Area Urbana', 'Storico CRS'],
      );
    }
    if (n <= 3 || (city.id === 'bolzano' && n === 4)) {
      return makeVerdict(
        'limited',
        city,
        `Diesel Euro ${n} soggetto a limitazioni orarie invernali o ordinanze anti-PM10 a ${city.name} (${region.name}).`,
        'Controlla le fasce feriali del Comune e le deroghe per residenti o veicoli storici CRS.',
        ['Stagionale / PM10', 'Storico CRS'],
      );
    }
    return makeVerdict(
      'free',
      city,
      `Diesel Euro ${n} circola liberamente a ${city.name} (${region.name}) nel 2026.`,
      'Restano attivi solo i normali varchi ZTL del centro storico.',
      ['Libera 2026', 'Solo ZTL Centro'],
    );
  }

  if (fuel === 'benzina') {
    if (n === 0) {
      return makeVerdict(
        'banned',
        city,
        `Benzina Euro 0 limitata/bandita nelle aree urbane centrali di ${city.name} (${region.name}).`,
        'Esenzione storica CRS (≥ 20/40 anni) ove prevista dall’ordinanza locale.',
        ['ZTL Ambientale', 'Storico CRS'],
      );
    }
    if (n === 1) {
      return makeVerdict(
        'limited',
        city,
        `Benzina Euro 1 soggetta a possibili limitazioni feriali o ZTL ambientale a ${city.name}.`,
        'Verifica eventuali deroghe comunali o storiche CRS.',
        ['Limitata Centro', 'Storico CRS'],
      );
    }
    return makeVerdict(
      'free',
      city,
      `Benzina Euro ${n} circola liberamente a ${city.name} (${region.name}) nel 2026.`,
      'Nessun blocco antismog strutturale attivo nel 2026.',
      ['Libera 2026'],
    );
  }

  // GPL / Metano resto d'Italia
  return n === 0
    ? makeVerdict(
        'limited',
        city,
        `Euro 0 a GPL/Metano soggetta a controllo ZTL centrale a ${city.name}.`,
        'Deroga storica CRS ove applicabile.',
        ['Solo ZTL Centro'],
      )
    : makeVerdict(
        'free',
        city,
        `GPL / Metano Euro ${n} circola liberamente a ${city.name} (${region.name}) nel 2026.`,
        'Esente dai blocchi antismog urbani.',
        ['Libera 2026', 'Gas OK'],
      );
}

/**
 * Calcola il colore semaforico di ciascuna delle 20 regioni sulla minimappa SVG
 * (usando il capoluogo / città più severa della regione per l'Euro e alimentazione correnti).
 */
export function getRegionMapStatus(
  euro: EuroClass,
  fuel: ZtlFuelOption,
  regionId: ItalyRegionId,
): ZtlTrafficStatus {
  const cities = getCitiesForRegion(regionId);
  let worst: ZtlTrafficStatus = 'free';
  for (const c of cities) {
    const res = evaluateItalyZtlStatus(euro, fuel, regionId, c.id);
    if (res.status === 'banned') return 'banned';
    if (res.status === 'limited') worst = 'limited';
  }
  return worst;
}
