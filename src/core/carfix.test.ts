import { describe, expect, it } from 'vitest';
import pkg from '../../package.json';
import {
  evaluateCategorizedMaintenance,
  evaluateMaintenanceAlerts,
} from './maintenanceEngine';
import { getRecommendedModsForVehicle } from './modAdvisor';
import { CHINESE_BRANDS_BLOCKLIST, isAllowedBrand } from './vehicleRules';
import {
  calculateBolloItalia,
  calculateItalyRealCost,
  calculateSuperbolloItalia,
} from './italyCostCalculator';
import { compareVehicles } from './vehicleCompare';
import { generateDynoCurve } from './dynoCurve';
import { getGarageAccessDecision, mergeGarageCars } from './garageSync';
import {
  getGroupedModelsForBrand,
  getSortedBrands,
  searchCatalogVehicles,
} from './vehiclePickerHelpers';
import { DEFAULT_VISUAL_MODS, type GarageCar } from './types';
import { CATALOG, CATALOG_BY_ID } from '../data/catalog';
import {
  CHASSIS_3D_REGISTRY,
  QUARANTINED_SKETCHFAB_UIDS,
  resolveVehicle3DAsset,
} from '../data/chassisModels';
import { ENGINES_BY_ID, ENGINES_WIKI } from '../data/engines';
import { getEngineDeepSpecs } from '../data/engineEncyclopedia';
import { EURO_STANDARDS_GUIDE } from '../data/euroStandards';
import { MODS_BY_ID, MODS_CATALOG } from '../data/modsCatalog';
import {
  ENGINE_PART_LIST,
  detectDiagnosticPowertrainClass,
  getPartSpecsForPowertrain,
  getPartSpecsForVehicle,
  getScenariosForVehicle,
} from '../data/simulatorScenarios';
import { computeSimulatorTelemetry } from '../features/simulator/SimulatorView';
import { CURATED_SKETCHFAB_MODELS, filterSketchfabCarResults } from '../services/sketchfabApi';
import { cleanWikiExtract, computeLiveVehicleTelemetry } from '../services/vehicleWikiApi';
import {
  CARFIX_USER_STATE_COLUMNS,
  buildCarfixUserStatePayload,
  parseCarfixUserStateRow,
} from '../services/supabaseCommunity';
import {
  BUNDLED_ENGINE_CAD_GLBS,
  buildEngineCadGlbPath,
  detectEngineCadArchitecture,
  resolveEngineCadAsset,
} from '../data/engineCadAssets';
import {
  FUEL_POLLUTION_PROFILES,
  GLOBAL_EURO_FUELS,
  getEuroStandardForFuel,
} from '../data/euroFuelProfiles';
import {
  ITALY_CITIES,
  ITALY_REGIONS,
  evaluateItalyZtlStatus,
  getCitiesForRegion,
  mapEngineFuelToZtlFuel,
} from '../data/italyZtlMap';

describe('CarFix Domain & Rules', () => {
  it('esclude tassativamente tutti i brand cinesi dal catalogo e dalla blocklist', () => {
    const blockedExamples = [
      'BYD',
      'MG',
      'Leapmotor',
      'DR',
      'Omoda',
      'Jaecoo',
      'Geely',
      'Chery',
      'NIO',
      'XPeng',
    ];
    for (const brand of blockedExamples) {
      expect(isAllowedBrand(brand)).toBe(false);
    }

    for (const car of CATALOG) {
      expect(isAllowedBrand(car.brand)).toBe(true);
      expect(CHINESE_BRANDS_BLOCKLIST.has(car.brand.toLowerCase())).toBe(false);
    }
  });

  it('include tutti i 9 brand VAG e tutti i 14 brand Stellantis (senza Leapmotor)', () => {
    const vagBrands = [
      'Volkswagen',
      'Audi',
      'SEAT',
      'CUPRA',
      'Škoda',
      'Porsche',
      'Lamborghini',
      'Bentley',
      'Bugatti',
    ];
    const stellantisBrands = [
      'Fiat',
      'Abarth',
      'Alfa Romeo',
      'Lancia',
      'Maserati',
      'Peugeot',
      'Citroën',
      'DS Automobiles',
      'Opel',
      'Vauxhall',
      'Jeep',
      'Dodge',
      'Chrysler',
      'RAM',
    ];

    const catalogBrands = new Set(CATALOG.map((c) => c.brand));
    for (const b of vagBrands) expect(catalogBrands.has(b)).toBe(true);
    for (const b of stellantisBrands) expect(catalogBrands.has(b)).toBe(true);
    expect(catalogBrands.has('Leapmotor')).toBe(false);
  });

  it('copre il 100% dei veicoli del catalogo tramite architettura chassisId (glb / sketchfab verificato / foto-fallback) senza UID in quarantena', () => {
    expect(CATALOG.length).toBeGreaterThanOrEqual(110);
    for (const car of CATALOG) {
      expect(car.chassisId.length).toBeGreaterThan(2);
      const asset = resolveVehicle3DAsset(car);
      expect(['glb', 'sketchfab', 'foto-fallback']).toContain(asset.kind);
      if (asset.sketchfabUid) {
        expect(QUARANTINED_SKETCHFAB_UIDS.has(asset.sketchfabUid)).toBe(false);
      }
    }

    // Nessun UID in quarantena nell'intero registro chassis
    for (const entry of Object.values(CHASSIS_3D_REGISTRY)) {
      if (entry.sketchfabUid) {
        expect(QUARANTINED_SKETCHFAB_UIDS.has(entry.sketchfabUid)).toBe(false);
      }
    }

    // Motorizzazioni della stessa generazione condividono un solo chassisId coerente
    expect(CATALOG_BY_ID['vw-golf-5-tdi-bkc'].chassisId).toBe('vw-golf-mk5');
    expect(CATALOG_BY_ID['vw-golf-5-r32'].chassisId).toBe('vw-golf-mk5');
    expect(CATALOG_BY_ID['vw-golf-4-tdi'].chassisId).toBe('vw-golf-mk4');
    expect(CATALOG_BY_ID['alfa-giulia-20t'].chassisId).toBe('alfa-giulia-952');
    expect(CATALOG_BY_ID['alfa-giulia-qf'].chassisId).toBe('alfa-giulia-952');

    // Priorità 1 GLB locale su Ferrari 458, Priorità 3 foto-fallback su Panda 319 (niente Panda 141!)
    expect(resolveVehicle3DAsset(CATALOG_BY_ID['ferrari-458-italia']).kind).toBe('glb');
    expect(resolveVehicle3DAsset(CATALOG_BY_ID['fiat-panda-12-gpl']).kind).toBe('foto-fallback');
    expect(resolveVehicle3DAsset(CATALOG_BY_ID['fiat-panda-hybrid']).kind).toBe('foto-fallback');

    // Modelli di generazioni diverse hanno modelli distinti
    expect(resolveVehicle3DAsset(CATALOG_BY_ID['vw-golf-6-16tdi']).sketchfabUid).not.toBe(
      resolveVehicle3DAsset(CATALOG_BY_ID['vw-golf-5-tdi-bkc']).sketchfabUid,
    );
    expect(resolveVehicle3DAsset(CATALOG_BY_ID['vw-id3-ev']).sketchfabUid).not.toBe(
      resolveVehicle3DAsset(CATALOG_BY_ID['vw-golf-8-gti']).sketchfabUid,
    );
  });

  it('collega ogni veicolo del catalogo a un motore valido nella Wiki e copre tutte le 5 alimentazioni', () => {
    const fuelTypes = new Set<string>();
    for (const car of CATALOG) {
      const eng = ENGINES_BY_ID[car.engineId];
      expect(eng, `Motore mancante ${car.engineId} per ${car.id}`).toBeDefined();
      fuelTypes.add(eng.fuelType);
    }

    expect(fuelTypes.has('Diesel')).toBe(true);
    expect(fuelTypes.has('Benzina')).toBe(true);
    expect(fuelTypes.has('Ibrido')).toBe(true);
    expect(fuelTypes.has('GPL/Metano')).toBe(true);
    expect(fuelTypes.has('Elettrico')).toBe(true);
  });

  it('fornisce scheda enciclopedica completa e 5 controlli pre-acquisto per ogni motore nella Wiki', () => {
    for (const eng of ENGINES_WIKI) {
      const deep = getEngineDeepSpecs(eng);
      expect(deep.distributionType.length).toBeGreaterThan(5);
      expect(deep.oilSpecAndCapacity.length).toBeGreaterThan(5);
      expect(deep.usedCarChecklist).toHaveLength(5);
      expect(deep.rivalsComparison.length).toBeGreaterThan(0);
    }
  });

  it('copre tutte le generazioni di VW Golf (4, 5, 6, 7, 7.5, 8/8.5) e i codici motore reali', () => {
    const ids = new Set(CATALOG.map((c) => c.id));
    for (const golfId of [
      'vw-golf-4-tdi',
      'vw-golf-4-r32',
      'vw-golf-5-tdi-bkc',
      'vw-golf-5-r32',
      'vw-golf-6-16tdi',
      'vw-golf-7-gti',
      'vw-golf-75-gti',
      'vw-golf-75-r',
      'vw-golf-8-gti',
      'vw-golf-8-gte',
    ]) {
      expect(ids.has(golfId)).toBe(true);
    }

    const allCodes = ENGINES_WIKI.flatMap((e) => e.engineCodes.map((c) => c.code));
    expect(ENGINES_WIKI.every((e) => e.engineCodes.length > 0)).toBe(true);
    for (const expected of ['BKC', 'BXE', 'BUB', 'BKD', 'CAYC', 'AGU', 'BAM', '939B1000', 'B47D20', 'M139']) {
      expect(allCodes.some((code) => code.includes(expected))).toBe(true);
    }
  });

  it('consiglia mod su misura e non propone scarico R32 Golf 5 su Tesla EV o Giulia', () => {
    expect(MODS_CATALOG.length).toBeGreaterThanOrEqual(10);
    const golf5 = CATALOG_BY_ID['vw-golf-5-tdi-bkc'];
    const tdi = ENGINES_BY_ID[golf5.engineId];
    const golfRecs = getRecommendedModsForVehicle(golf5, tdi);
    expect(golfRecs.some((r) => r.mod.id === 'scarico-r32-golf5')).toBe(true);

    const tesla = CATALOG_BY_ID['tesla-model3-perf'];
    const evEng = ENGINES_BY_ID[tesla.engineId];
    const evRecs = getRecommendedModsForVehicle(tesla, evEng);
    expect(evRecs.some((r) => r.mod.id === 'scarico-r32-golf5')).toBe(false);
    expect(evRecs.some((r) => r.mod.id === 'mappa-stage1-dsg')).toBe(false);

    const giulia = CATALOG_BY_ID['alfa-giulia-20t'];
    const giuliaEng = ENGINES_BY_ID[giulia.engineId];
    const giuliaRecs = getRecommendedModsForVehicle(giulia, giuliaEng);
    expect(giuliaRecs.some((r) => r.mod.id === 'scarico-r32-golf5')).toBe(false);
  });

  it('calcola in tempo reale CV, Nm e 0-100 km/h al variare delle mod applicate', () => {
    const gti = CATALOG_BY_ID['vw-golf-75-gti'];
    const ea888 = ENGINES_BY_ID[gti.engineId];
    const stock = computeLiveVehicleTelemetry(gti, ea888, DEFAULT_VISUAL_MODS, []);
    const tuned = computeLiveVehicleTelemetry(
      gti,
      ea888,
      { ...DEFAULT_VISUAL_MODS, exhaustStyle: 'quad', lowered: true },
      [MODS_BY_ID['mappa-stage1-dsg']],
    );

    expect(tuned.liveHp).toBeGreaterThan(stock.liveHp);
    expect(tuned.liveNm).toBeGreaterThan(stock.liveNm);
    expect(tuned.live0To100).toBeLessThan(stock.live0To100);
  });

  it('filtra correttamente pack/oggetti Sketchfab permettendo però auto SEAT', () => {
    const filtered = filterSketchfabCarResults([
      { uid: '1', name: '25 Low Poly Car Pack', likeCount: 100 },
      { uid: '2', name: 'Honda Civic EP3 Bucket Seat', likeCount: 50 },
      { uid: '3', name: '2022 SEAT Leon FR', likeCount: 80 },
    ]);
    expect(filtered).toHaveLength(1);
    expect(filtered[0].uid).toBe('3');
  });

  it('genera diagnosi Simulator 100% coerenti per Diesel Turbo, Benzina Turbo, Aspirato ed EV + difetti Wiki dedicati', () => {
    expect(ENGINE_PART_LIST).toHaveLength(8);
    const evSpecs = getPartSpecsForPowertrain('elettrico');
    const dieselSpecs = getPartSpecsForPowertrain('diesel');
    expect(evSpecs.turbo.name).toContain('Inverter');
    expect(dieselSpecs.coils.name).toContain('Iniettori');

    // Diesel Turbo + Difetto Wiki 1.9 TDI
    const golfTdi = CATALOG_BY_ID['vw-golf-5-tdi-bkc'];
    const tdiScenarios = getScenariosForVehicle(golfTdi, ENGINES_BY_ID[golfTdi.engineId]);
    expect(detectDiagnosticPowertrainClass(golfTdi, ENGINES_BY_ID[golfTdi.engineId])).toBe('diesel_turbo');
    expect(tdiScenarios[0].id).toBe('free-dyno');
    expect(tdiScenarios[1].isWikiDedicated).toBe(true);
    const tdiDtcs = tdiScenarios.map((s) => s.dtcCode);
    expect(tdiDtcs).toContain('P0234');
    expect(tdiDtcs).toContain('P0401');
    expect(tdiDtcs).toContain('P0302');
    expect(tdiDtcs).toContain('P0101');
    expect(tdiDtcs).not.toContain('P0A0D');

    // Benzina Turbo + Difetto Wiki 1.2 PureTech EB2
    const p208 = CATALOG_BY_ID['peugeot-208-puretech'];
    const ptScenarios = getScenariosForVehicle(p208, ENGINES_BY_ID[p208.engineId]);
    expect(detectDiagnosticPowertrainClass(p208, ENGINES_BY_ID[p208.engineId])).toBe('benzina_turbo');
    expect(ptScenarios[1].isWikiDedicated).toBe(true);
    expect(ptScenarios[1].dtcCode).toBe('P0524');
    const ptDtcs = ptScenarios.map((s) => s.dtcCode);
    expect(ptDtcs).toContain('P0300');
    expect(ptDtcs).toContain('P0299');
    expect(ptDtcs).toContain('P0171');
    expect(ptDtcs).not.toContain('P0401');

    // Benzina Aspirato (Golf V R32 VR6 — niente guasti turbo!)
    const r32 = CATALOG_BY_ID['vw-golf-5-r32'];
    const r32Scenarios = getScenariosForVehicle(r32, ENGINES_BY_ID[r32.engineId]);
    expect(detectDiagnosticPowertrainClass(r32, ENGINES_BY_ID[r32.engineId])).toBe('benzina_aspirato');
    const r32Dtcs = r32Scenarios.map((s) => s.dtcCode);
    expect(r32Dtcs).toContain('P0300');
    expect(r32Dtcs).toContain('P0505');
    expect(r32Dtcs).toContain('P0524');
    expect(r32Dtcs).toContain('P0562');
    expect(r32Dtcs).not.toContain('P0299');
    expect(r32Dtcs).not.toContain('P0234');

    // Elettrico (Tesla Model 3 — solo guasti EV/Ibrido)
    const tesla = CATALOG_BY_ID['tesla-model3-perf'];
    const evScenarios = getScenariosForVehicle(tesla, ENGINES_BY_ID[tesla.engineId]);
    expect(detectDiagnosticPowertrainClass(tesla, ENGINES_BY_ID[tesla.engineId])).toBe('ibrido_elettrico');
    const evDtcs = evScenarios.map((s) => s.dtcCode);
    expect(evDtcs).toEqual([undefined, 'P0A0D', 'P0562', 'P0A78', 'P0A3F']);

    // Nessun testo legacy né riferimento errato "dal menu qui sotto"
    for (const sc of [...tdiScenarios, ...ptScenarios, ...r32Scenarios, ...evScenarios]) {
      expect(sc.customerComplaint.toLowerCase()).not.toContain('dal menu qui sotto');
      expect(sc.badge.toLowerCase()).not.toContain('electude');
      expect(sc.badge.toLowerCase()).not.toContain('modsnation');
    }
  });

  it('ordina alfabeticamente i brand e raggruppa per serie/anno i modelli in VehiclePicker', () => {
    const brands = getSortedBrands();
    expect(brands[0]).toBe('Abarth');
    expect(brands.indexOf('Alfa Romeo')).toBeLessThan(brands.indexOf('Volkswagen'));

    const vwGroups = getGroupedModelsForBrand('Volkswagen');
    const golfGroup = vwGroups.find((g) => g.seriesLabel === 'Golf');
    expect(golfGroup).toBeDefined();
    expect(golfGroup!.vehicles.length).toBeGreaterThanOrEqual(10);
    // Verifica ordinamento cronologico crescente (Mk4 1998 prima di Mk8 2020)
    expect(golfGroup!.vehicles[0].id).toContain('vw-golf-4');
    expect(golfGroup!.vehicles[golfGroup!.vehicles.length - 1].id).toContain('vw-golf-8');

    const hits = searchCatalogVehicles('Giulia');
    expect(hits.some((h) => h.id === 'alfa-giulia-20t')).toBe(true);
  });

  it('valuta le 7 categorie di manutenzione in base a carburante, cambio e storico tagliandi', () => {
    const golf5 = CATALOG_BY_ID['vw-golf-5-tdi-bkc'];
    const tdi = ENGINES_BY_ID[golf5.engineId];
    const dsgReport = evaluateCategorizedMaintenance(125000, golf5, tdi, 'DSG / Doppia Frizione', []);
    expect(dsgReport.categories).toHaveLength(7);
    expect(dsgReport.allTasks.some((t) => t.task.id === 'dsg-at-gearbox-oil')).toBe(true);

    const evCar = CATALOG_BY_ID['tesla-model3-perf'];
    const evEng = ENGINES_BY_ID[evCar.engineId];
    const evReport = evaluateCategorizedMaintenance(45000, evCar, evEng, 'Elettrico Direct', []);
    expect(evReport.allTasks.some((t) => t.task.id === 'oil-filter-service')).toBe(false);
    expect(evReport.allTasks.some((t) => t.task.id === 'ev-hv-soh-check')).toBe(true);
  });

  it('calcola scadenza e km residui dal chilometraggio reale di intervento (284.000 km attuali, cinghia fatta a 279.000 km su intervallo 120.000 -> prossimo 399.000, residui 115.000)', () => {
    const golf5 = CATALOG_BY_ID['vw-golf-5-tdi-bkc'];
    const tdi = ENGINES_BY_ID[golf5.engineId];

    const report = evaluateCategorizedMaintenance(284000, golf5, tdi, 'Manuale', [
      {
        id: 'log-belt-279k',
        taskId: 'eng-vag-19-tdi-tdi-120',
        taskTitle: 'Cinghia di distribuzione + Pompa acqua (+ Check Bronzine BXE)',
        completedAtKm: 279000,
        completedDate: '2026-03-10',
        costEur: 580,
      },
    ]);

    const beltStatus = report.allTasks.find((t) => t.task.id === 'eng-vag-19-tdi-tdi-120');
    expect(beltStatus).toBeDefined();
    expect(beltStatus!.task.intervalKm).toBe(120000);
    expect(beltStatus!.lastCompleted?.completedAtKm).toBe(279000);
    expect(beltStatus!.nextDueKm).toBe(399000);
    expect(beltStatus!.remainingKm).toBe(115000);
    expect(beltStatus!.status).toBe('ok');

    // Se l'intervento fosse stato eseguito molto prima (es. 150.000 km), risulta scaduto
    const overdueReport = evaluateCategorizedMaintenance(284000, golf5, tdi, 'Manuale', [
      {
        id: 'log-belt-150k',
        taskId: 'eng-vag-19-tdi-tdi-120',
        taskTitle: 'Cinghia di distribuzione + Pompa acqua (+ Check Bronzine BXE)',
        completedAtKm: 150000,
        completedDate: '2021-06-01',
        costEur: 520,
      },
    ]);
    const beltOverdue = overdueReport.allTasks.find((t) => t.task.id === 'eng-vag-19-tdi-tdi-120')!;
    expect(beltOverdue.nextDueKm).toBe(270000);
    expect(beltOverdue.remainingKm).toBe(-14000);
    expect(beltOverdue.status).toBe('overdue');
  });

  it('copre l’intera scala normativa da Euro 0 a Euro 7', () => {
    const ids = EURO_STANDARDS_GUIDE.map((e) => e.id);
    expect(ids).toEqual([
      'EURO_0',
      'EURO_1',
      'EURO_2',
      'EURO_3',
      'EURO_4',
      'EURO_5',
      'EURO_6',
      'EURO_7',
    ]);
  });

  it('genera alert predittivi corretti per chilometraggio su 1.9 TDI e 1.2 PureTech', () => {
    const tdi = ENGINES_BY_ID['vag-19-tdi'];
    const puretech = ENGINES_BY_ID['stellantis-12-puretech'];

    expect(evaluateMaintenanceAlerts(30000, tdi).status).toBe('ok');
    expect(evaluateMaintenanceAlerts(125000, tdi).status).toBe('critical');
    expect(evaluateMaintenanceAlerts(62000, puretech).status).toBe('critical');
  });

  it('include varianti codici potenza storici (TDI 90 CV, 1.3 MJT 75 CV) e nuove famiglie motori', () => {
    const tdi = ENGINES_BY_ID['vag-19-tdi'];
    expect(tdi.engineCodes.some((c) => c.powerHp.includes('90'))).toBe(true);
    expect(tdi.engineCodes.every((c) => Boolean(c.models))).toBe(true);

    const mjet = ENGINES_BY_ID['fiat-13-mjet'];
    expect(mjet.engineCodes.some((c) => c.powerHp.includes('75'))).toBe(true);
    expect(mjet.engineCodes.every((c) => Boolean(c.models))).toBe(true);

    for (const id of [
      'fiat-14-fire-starjet',
      'vag-14-tdi',
      'psa-20-hdi',
      'renault-k4m-f4r',
      'ford-tdci-duratorq',
      'honda-ivtec-idtec',
    ]) {
      expect(ENGINES_BY_ID[id]).toBeDefined();
    }
  });

  it('mappa esattamente architetture motore e componenti su EngineCadViewer (L4 -> inline-4.glb, V6 -> v6.glb, mai V6 su V8 o L4 su L3)', () => {
    const golf5 = CATALOG_BY_ID['vw-golf-5-tdi-bkc'];
    const r32 = CATALOG_BY_ID['vw-golf-5-r32'];
    const bentley = CATALOG_BY_ID['bentley-continental-gt'];
    const fiat500 = CATALOG_BY_ID['fiat-500-hybrid'];
    const subaru = CATALOG_BY_ID['subaru-impreza-sti'];
    const tesla = CATALOG_BY_ID['tesla-model3-perf'];

    // Tutte le 135 auto hanno engineLayout, cylinders e aspiration espliciti e validi
    for (const car of CATALOG) {
      expect(car.engineLayout).toBeTruthy();
      expect(car.aspiration).toBeTruthy();
      if (car.engineLayout === 'EV') {
        expect(car.cylinders).toBe(0);
        expect(car.aspiration).toBe('ev');
      } else {
        expect(car.cylinders).toBeGreaterThanOrEqual(3);
      }
    }

    expect(detectEngineCadArchitecture(golf5, ENGINES_BY_ID[golf5.engineId], 'diesel')).toBe('L4');
    expect(detectEngineCadArchitecture(r32, ENGINES_BY_ID[r32.engineId], 'benzina')).toBe('V6');
    expect(detectEngineCadArchitecture(bentley, ENGINES_BY_ID[bentley.engineId], 'benzina')).toBe('V8');
    expect(detectEngineCadArchitecture(fiat500, ENGINES_BY_ID[fiat500.engineId], 'ibrido')).toBe('L3');
    expect(detectEngineCadArchitecture(subaru, ENGINES_BY_ID[subaru.engineId], 'benzina')).toBe('Boxer4');
    expect(detectEngineCadArchitecture(tesla, ENGINES_BY_ID[tesla.engineId], 'elettrico')).toBe('EV');

    const i4 = resolveEngineCadAsset('block', 'diesel', golf5, ENGINES_BY_ID[golf5.engineId]);
    const v6 = resolveEngineCadAsset('block', 'benzina', r32, ENGINES_BY_ID[r32.engineId]);
    const v8 = resolveEngineCadAsset('block', 'benzina', bentley, ENGINES_BY_ID[bentley.engineId]);
    const l3 = resolveEngineCadAsset('block', 'ibrido', fiat500, ENGINES_BY_ID[fiat500.engineId]);
    const ev = resolveEngineCadAsset('block', 'elettrico', tesla, ENGINES_BY_ID[tesla.engineId]);

    expect(i4.localGlbFile).toBe('inline-4.glb');
    expect(i4.hasBundledLocalGlb).toBe(true);
    // inline-4.glb ruotato orizzontale
    expect(i4.rotationEuler[2]).not.toBe(0);

    expect(v6.localGlbFile).toBe('v6.glb');
    expect(v6.hasBundledLocalGlb).toBe(true);

    // Mai V6 per un V8 e mai L4 per un L3 — tutti i layout usano .glb CAD automobilistici locali su sfondo scuro (zero motori moto / Sketchfab chiari)
    expect(v8.localGlbFile).toBe('v8.glb');
    expect(v8.hasBundledLocalGlb).toBe(true);
    expect(v8.sketchfabUid).toBeNull();

    expect(l3.localGlbFile).toBe('l3.glb');
    expect(l3.hasBundledLocalGlb).toBe(true);
    expect(l3.sketchfabUid).toBeNull();
    expect(l3.localGlbFile).not.toBe(i4.localGlbFile);

    expect(ev.localGlbFile).toBe('ev.glb');
    expect(ev.hasBundledLocalGlb).toBe(true);
    expect(ev.sketchfabUid).toBeNull();

    // Verifica 100% dei 18 file CAD locali bundled e zero UID motociclistico residuo
    expect(BUNDLED_ENGINE_CAD_GLBS.size).toBe(18);
    expect(BUNDLED_ENGINE_CAD_GLBS.has('l3.glb')).toBe(true);
    expect(BUNDLED_ENGINE_CAD_GLBS.has('v6.glb')).toBe(true);
    expect(BUNDLED_ENGINE_CAD_GLBS.has('v8.glb')).toBe(true);
    expect(BUNDLED_ENGINE_CAD_GLBS.has('ev.glb')).toBe(true);
    for (const car of CATALOG) {
      const eng = ENGINES_BY_ID[car.engineId];
      const pt = eng.fuelType === 'Diesel' ? 'diesel' : eng.fuelType === 'Elettrico' ? 'elettrico' : eng.fuelType === 'Ibrido' ? 'ibrido' : 'benzina';
      const resolved = resolveEngineCadAsset('block', pt, car, eng);
      expect(resolved.hasBundledLocalGlb).toBe(true);
      expect(resolved.sketchfabUid).not.toBe('ad2416e341cb4beca3f86b0b00e84749');
    }
    expect(buildEngineCadGlbPath('inline-4.glb')).toBe('./models/engine-cad/inline-4.glb');

    expect(cleanWikiExtract('Testo\n== Contesto ==\nAltro')).toBe('Testo Contesto: Altro');
  });

  it('genera componenti e telemetria meccanicamente fedeli (Fiat 500 1.0 FireFly L3 aspirato, Bentley V8, Tesla EV)', () => {
    const fiat500 = CATALOG_BY_ID['fiat-500-hybrid'];
    const firefly = ENGINES_BY_ID[fiat500.engineId];
    expect(fiat500.engineLayout).toBe('L3');
    expect(fiat500.cylinders).toBe(3);
    expect(fiat500.aspiration).toBe('aspirato');

    const f500Parts = getPartSpecsForVehicle(fiat500, firefly, 'ibrido');
    const f500AllText = Object.values(f500Parts)
      .map((p) => `${p.name} ${p.shortLabel} ${p.description}`)
      .join(' ');
    expect(f500Parts.block.name).toContain('3 Cilindri');
    expect(f500AllText.toLowerCase()).not.toContain('4 cilindri');
    expect(f500AllText.toLowerCase()).not.toContain('intercooler');
    expect(f500Parts.turbo.shortLabel).toContain('BSG');
    expect(f500Parts.intercooler.shortLabel).toContain('Litio');

    // Boost nullo (Aspirato N/A) su Fiat 500 1.0 FireFly
    const emptyState = Object.fromEntries(
      ENGINE_PART_LIST.map((p) => [p.id, { faulty: false, disconnected: false, removed: false, upgraded: false }]),
    ) as Parameters<typeof computeSimulatorTelemetry>[3];
    const f500Tel = computeSimulatorTelemetry(
      fiat500.powerHp,
      fiat500.torqueNm,
      'ibrido',
      emptyState,
      true,
      true,
      3000,
      undefined,
      fiat500,
      firefly,
    );
    expect(f500Tel.currentBoost).toBeNull();

    // Bentley Continental GT V8: V8 + Biturbo + zero testo "4 Cilindri"
    const bentley = CATALOG_BY_ID['bentley-continental-gt'];
    const bentleyParts = getPartSpecsForVehicle(bentley, ENGINES_BY_ID[bentley.engineId], 'benzina');
    expect(bentley.engineLayout).toBe('V8');
    expect(bentley.cylinders).toBe(8);
    expect(bentley.aspiration).toBe('biturbo');
    expect(bentleyParts.block.name).toContain('V8');
    expect(
      Object.values(bentleyParts)
        .map((p) => `${p.name} ${p.description}`)
        .join(' ')
        .toLowerCase(),
    ).not.toContain('4 cilindri');

    // Tesla Model 3: EV + 0 cilindri + solo componenti elettrici reali
    const tesla = CATALOG_BY_ID['tesla-model3-perf'];
    const teslaParts = getPartSpecsForVehicle(tesla, ENGINES_BY_ID[tesla.engineId], 'elettrico');
    expect(teslaParts.block.name).toContain('PMSM');
    expect(teslaParts.turbo.shortLabel).toBe('Inverter');
    expect(teslaParts.egr_downpipe.shortLabel).toContain('Pacco Batterie HV');
    expect(teslaParts.intake_maf.shortLabel).toContain('OBC');
    expect(teslaParts.coils.shortLabel).toBe('HVIL');
  });

  it('applica correttamente la protezione di Il Mio Garage per ospite vs utente autenticato', () => {
    const guest = getGarageAccessDecision(false);
    expect(guest.allowed).toBe(false);
    expect(guest.showLockBadgeInNavbar).toBe(true);
    expect(guest.requiresAuthModalOnSave).toBe(true);

    const logged = getGarageAccessDecision(true);
    expect(logged.allowed).toBe(true);
    expect(logged.showLockBadgeInNavbar).toBe(false);
    expect(logged.requiresAuthModalOnSave).toBe(false);
  });

  it('fornisce profili inquinamento e limiti dinamici Euro 0-7 per tutte e 5 le alimentazioni', () => {
    expect(GLOBAL_EURO_FUELS).toEqual(['Benzina', 'Diesel', 'GPL/Metano', 'Ibrido', 'Elettrico']);
    for (const fuel of GLOBAL_EURO_FUELS) {
      const prof = FUEL_POLLUTION_PROFILES[fuel];
      expect(prof.antiPollutionDevices.length).toBeGreaterThanOrEqual(3);
      expect(prof.ztlSummary.length).toBeGreaterThan(15);
      for (const std of EURO_STANDARDS_GUIDE) {
        const snap = getEuroStandardForFuel(std.id, fuel);
        expect(snap.coLimitLabel.length).toBeGreaterThan(2);
        expect(snap.noxLimitLabel.length).toBeGreaterThan(2);
        expect(snap.pmLimitLabel.length).toBeGreaterThan(2);
        expect(snap.hardwareForFuel.length).toBeGreaterThan(0);
      }
    }

    // Divario storico NOx Diesel vs Benzina su Euro 5 e regole EV su Euro 7
    const e5Diesel = getEuroStandardForFuel('EURO_5', 'Diesel');
    const e5Benzina = getEuroStandardForFuel('EURO_5', 'Benzina');
    expect(e5Diesel.noxIndex).toBeGreaterThan(e5Benzina.noxIndex);
    expect(e5Diesel.noxLimitLabel).toContain('180');
    expect(e5Benzina.noxLimitLabel).toContain('60');

    const e7Ev = getEuroStandardForFuel('EURO_7', 'Elettrico');
    expect(e7Ev.noxIndex).toBe(0);
    expect(e7Ev.coIndex).toBe(0);
    expect(e7Ev.technicalNote).toContain('SoH');
  });

  it('espande la Wiki Motori a 65 schede reali IT/EU senza ID duplicati e pulisce tutti i box Forum & Reddit', () => {
    expect(ENGINES_WIKI.length).toBe(65);
    const uniqueIds = new Set(ENGINES_WIKI.map((e) => e.id));
    expect(uniqueIds.size).toBe(ENGINES_WIKI.length);

    for (const expectedNewId of [
      'renault-13-tce',
      'fiat-14-multiair',
      'fiat-20-mjet',
      'vag-10-tsi',
      'vag-20-tdi-evo',
      'bmw-b48-20t',
      'bmw-b38-15t',
      'merc-om654-20d',
      'psa-16-thp-prince',
      'ford-15-ecoboost',
      'hyundai-kia-16-crdi',
      'hyundai-kia-10-tgdi',
      'toyota-15-hybrid-m15a',
      'alfa-busso-v6',
      'opel-14-turbo-a14net',
    ]) {
      expect(ENGINES_BY_ID[expectedNewId], `Nuovo motore Wiki mancante: ${expectedNewId}`).toBeDefined();
    }

    const forbiddenPrefixRe =
      /^(r\/|Forum |VWClub|Audi|BMWPassion|ClubAlfa|ClubGolf|Club Panda|GrandePunto|Abarthisti|GiuliaForums|Hellcat|Bimmerpost|Superturbo|DaciaClub|FerrariChat|Mustang6G|LS1Tech|K20a|SupraForums|Miata|NASIOC|EvolutionM|Golf7|MBWorld|AutoPareri|PoloClub|PassionePeugeot|RenaultSport|FordFocus|CivicInfo|R32OC|VWROC|MetanoAuto|SpeakEV|Rennlist)/i;

    for (const eng of ENGINES_WIKI) {
      expect(
        forbiddenPrefixRe.test(eng.forumConsensus),
        `Prefisso fonte residuo su ${eng.id}: ${eng.forumConsensus}`,
      ).toBe(false);
      expect(eng.forumConsensus.toLowerCase()).not.toContain('consenso forum');
      expect(eng.forumConsensus.toLowerCase()).not.toContain('ad ogni pieno');
      expect(eng.forumConsensus.toLowerCase()).not.toContain('dal tappo');
    }

    const puretech = ENGINES_BY_ID['stellantis-12-puretech'];
    expect(puretech.forumConsensus).toContain('FPW9.55535');
    expect(puretech.forumConsensus).toContain('dima');
    expect(puretech.forumConsensus).toContain('5–10.000 km');
    expect(puretech.ironicSummary.toLowerCase()).not.toContain('calibro');
  });

  it('valuta correttamente la matrice ZTL Italia 2026 su tutte le 20 regioni e le principali città', () => {
    expect(ITALY_REGIONS).toHaveLength(20);
    for (const r of ITALY_REGIONS) {
      expect(r.svgPath.length).toBeGreaterThan(10);
      expect(getCitiesForRegion(r.id).length).toBeGreaterThanOrEqual(1);
    }

    const cityNames = new Set(ITALY_CITIES.map((c) => c.name));
    for (const requiredCity of [
      'Milano',
      'Bergamo',
      'Brescia',
      'Torino',
      'Bologna',
      'Rimini',
      'Modena',
      'Venezia',
      'Padova',
      'Verona',
      'Genova',
      'Firenze',
      'Roma',
      'Napoli',
      'Bari',
      'Palermo',
      'Catania',
      'Cagliari',
    ]) {
      expect(cityNames.has(requiredCity), `Città mancante: ${requiredCity}`).toBe(true);
    }

    // Milano Area B attiva sui Diesel Euro 5, libera su Benzina & GPL/Metano Euro 5
    expect(evaluateItalyZtlStatus('EURO_5', 'diesel', 'lombardia', 'milano').status).toBe('banned');
    expect(evaluateItalyZtlStatus('EURO_5', 'benzina', 'lombardia', 'milano').status).toBe('free');
    expect(evaluateItalyZtlStatus('EURO_5', 'gpl_metano', 'lombardia', 'milano').status).toBe('free');

    // Bacino Padano Diesel Euro 5: proroga DL 167/2026 al 1° ottobre 2027 -> Limitata / Emergenza PM10
    const torinoE5d = evaluateItalyZtlStatus('EURO_5', 'diesel', 'piemonte', 'torino');
    expect(torinoE5d.status).toBe('limited');
    expect(torinoE5d.summary).toContain('DL 167/2026');
    expect(torinoE5d.summary).toContain('1° ottobre 2027');
    expect(evaluateItalyZtlStatus('EURO_5', 'diesel', 'emilia-romagna', 'bologna').status).toBe('limited');
    expect(evaluateItalyZtlStatus('EURO_5', 'diesel', 'veneto', 'verona').status).toBe('limited');
    expect(evaluateItalyZtlStatus('EURO_5', 'diesel', 'lombardia', 'bergamo').status).toBe('limited');

    // Diesel Euro 4 banditi nel Bacino Padano; Roma Fascia Verde bandita su Diesel Euro 3
    expect(evaluateItalyZtlStatus('EURO_4', 'diesel', 'piemonte', 'torino').status).toBe('banned');
    expect(evaluateItalyZtlStatus('EURO_3', 'diesel', 'lazio', 'roma').status).toBe('banned');

    // Sud/Isole Diesel Euro 5 libera; Euro 6/7 libera ovunque
    expect(evaluateItalyZtlStatus('EURO_5', 'diesel', 'puglia', 'bari').status).toBe('free');
    expect(evaluateItalyZtlStatus('EURO_5', 'diesel', 'sardegna', 'cagliari').status).toBe('free');
    expect(evaluateItalyZtlStatus('EURO_6', 'diesel', 'lombardia', 'milano').status).toBe('free');
    expect(evaluateItalyZtlStatus('EURO_7', 'benzina', 'lombardia', 'milano').status).toBe('free');

    // Mapping carburante da motore attivo (tutte e 5 le alimentazioni)
    expect(mapEngineFuelToZtlFuel('Diesel')).toBe('diesel');
    expect(mapEngineFuelToZtlFuel('GPL/Metano')).toBe('gpl_metano');
    expect(mapEngineFuelToZtlFuel('Benzina')).toBe('benzina');
    expect(mapEngineFuelToZtlFuel('Ibrido')).toBe('ibrido');
    expect(mapEngineFuelToZtlFuel('Elettrico')).toBe('elettrico');

    // EV & Ibrido libere in Area B Milano
    expect(evaluateItalyZtlStatus('EURO_6', 'elettrico', 'lombardia', 'milano').status).toBe('free');
    expect(evaluateItalyZtlStatus('EURO_6', 'ibrido', 'lombardia', 'milano').status).toBe('free');
  });

  it('conferma la rimozione definitiva di TensorFlow.js / COCO-SSD / Background Removal dalle dipendenze', () => {
    const deps = Object.keys(pkg.dependencies ?? {});
    expect(deps).not.toContain('@tensorflow/tfjs');
    expect(deps).not.toContain('@tensorflow-models/coco-ssd');
    expect(deps).not.toContain('@imgly/background-removal');
  });

  it('non-regressione Golf V R32: wikiSlug esatto Golf V, 0-100 realistico (6.2-6.5s), modello 3D Mk5 e zero mod OEM ridondanti', () => {
    const r32 = CATALOG_BY_ID['vw-golf-5-r32'];
    const vr6 = ENGINES_BY_ID[r32.engineId];

    expect(r32.wikiSlug).toBe('Volkswagen_Golf_V');
    expect(r32.soldInUsa).toBe(true);

    // Modello 3D Mk5 autentico (non il Golf IV R32 8171332b39be45e896a7fdf3c3e66354)
    expect(CURATED_SKETCHFAB_MODELS['vw-golf-5-r32'][0].uid).not.toBe(
      '8171332b39be45e896a7fdf3c3e66354',
    );
    expect(CURATED_SKETCHFAB_MODELS['vw-golf-5-r32'][0].uid).not.toBe(
      '57fa4f06ba3e4eb09572796a4d76f546',
    );

    // 0-100 stock realistico e nessun "+3 mod" finto su R32 stock
    const telemetry = computeLiveVehicleTelemetry(
      r32,
      vr6,
      { ...DEFAULT_VISUAL_MODS, exhaustStyle: 'r32_center' },
      [],
    );
    expect(telemetry.live0To100).toBeGreaterThanOrEqual(6.2);
    expect(telemetry.live0To100).toBeLessThanOrEqual(6.6);
    expect(telemetry.hpDelta).toBe(0);

    // Mod Advisor non deve consigliare Scarico Centrale R32 su una Golf V R32
    const recs = getRecommendedModsForVehicle(r32, vr6);
    expect(recs.some((r) => r.mod.id === 'scarico-r32-golf5')).toBe(false);
  });

  it('assegna wikiSlug esplicito e flag soldInUsa coerente su tutto il catalogo (EU-only esclusi da NHTSA USA)', () => {
    for (const car of CATALOG) {
      expect(car.wikiSlug.length).toBeGreaterThan(3);
      expect(typeof car.soldInUsa).toBe('boolean');
      expect(typeof car.zeroToHundredSec).toBe('number');
    }

    // Modelli EU-only mai venduti ufficialmente negli USA
    expect(CATALOG_BY_ID['vw-golf-5-tdi-bkc'].soldInUsa).toBe(false);
    expect(CATALOG_BY_ID['fiat-punto-13-mjet'].soldInUsa).toBe(false);
    expect(CATALOG_BY_ID['peugeot-208-puretech'].soldInUsa).toBe(false);
    expect(CATALOG_BY_ID['alfa-stelvio-22d'].soldInUsa).toBe(false);

    // Modelli venduti anche negli USA
    expect(CATALOG_BY_ID['vw-golf-5-r32'].soldInUsa).toBe(true);
    expect(CATALOG_BY_ID['ford-mustang-gt'].soldInUsa).toBe(true);
    expect(CATALOG_BY_ID['alfa-giulia-20t'].soldInUsa).toBe(true);
  });

  it('calcola correttamente Bollo Italia, Superbollo (>185 kW con riduzioni 60/30/15/0%) e Costo Reale', () => {
    // 100 kW Euro 6 = 258 €; 150 kW Euro 6 = 258 + 50*3.87 = 452 €
    expect(calculateBolloItalia(100, 'EURO_6', 'Benzina', 3).eur).toBe(258);
    expect(calculateBolloItalia(150, 'EURO_6', 'Benzina', 3).eur).toBe(452);
    // EV esente primi 5 anni, poi -75%
    expect(calculateBolloItalia(150, 'EURO_6', 'Elettrico', 2).eur).toBe(0);
    expect(calculateBolloItalia(150, 'EURO_6', 'Elettrico', 7).eur).toBe(113);

    // Superbollo su 285 kW (100 kW oltre soglia 185 kW -> 2000 € pieno)
    expect(calculateSuperbolloItalia(185, 2).eur).toBe(0);
    expect(calculateSuperbolloItalia(285, 2)).toMatchObject({ eur: 2000, payPct: 100 });
    expect(calculateSuperbolloItalia(285, 6)).toMatchObject({ eur: 1200, payPct: 60 });
    expect(calculateSuperbolloItalia(285, 11)).toMatchObject({ eur: 600, payPct: 30 });
    expect(calculateSuperbolloItalia(285, 16)).toMatchObject({ eur: 300, payPct: 15 });
    expect(calculateSuperbolloItalia(285, 21)).toMatchObject({ eur: 0, payPct: 0 });

    const giuliaQv = CATALOG_BY_ID['alfa-giulia-qf'];
    const cost = calculateItalyRealCost({
      vehicle: giuliaQv,
      engine: ENGINES_BY_ID[giuliaQv.engineId],
      currentKm: 90000,
      annualKm: 15000,
      registrationYear: 2024,
      referenceYear: 2026,
    });
    expect(cost.powerKw).toBe(375);
    expect(cost.superbolloEur).toBe(3800);
    expect(cost.totalAnnualEur).toBeGreaterThan(cost.bolloEur + cost.superbolloEur);
  });

  it('esegue il confronto testa-a-testa VS e genera curve Dyno Stock vs Mod coerenti', () => {
    const golf = CATALOG_BY_ID['vw-golf-5-tdi-bkc'];
    const giulia = CATALOG_BY_ID['alfa-giulia-20t'];
    const cmp = compareVehicles(
      golf,
      ENGINES_BY_ID[golf.engineId],
      giulia,
      ENGINES_BY_ID[giulia.engineId],
    );
    expect(cmp.winners.performance).toBe('B');
    expect(cmp.winners.annualCost).toBe('A');
    expect(cmp.scoreA + cmp.scoreB).toBeLessThanOrEqual(5);
    expect(cmp.verdictHeadline.length).toBeGreaterThan(5);

    const dyno = generateDynoCurve(giulia, ENGINES_BY_ID[giulia.engineId], 340, 480);
    expect(dyno.points.length).toBeGreaterThan(10);
    expect(dyno.peakModHp).toBeGreaterThan(dyno.peakStockHp);
    expect(dyno.peakModNm).toBeGreaterThan(dyno.peakStockNm);
  });

  it('unisce in modo sicuro il Garage locale e quello cloud (mergeGarageCars) senza duplicati', () => {
    const localCar: GarageCar = {
      id: 'gar-1',
      vehicleId: 'vw-golf-5-tdi-bkc',
      nickname: 'Golfina',
      customColorHex: '#1e3a8a',
      currentKm: 170000,
      transmission: 'Manuale',
      maintenanceLogs: [
        { id: 'log-1', taskId: 'oil', taskTitle: 'Olio', completedAtKm: 165000, completedDate: '2026-01-10' },
      ],
      mods: [],
      photos: [],
      createdAt: '2026-01-01',
    };
    const cloudCarSameId: GarageCar = {
      ...localCar,
      currentKm: 160000,
      maintenanceLogs: [
        { id: 'log-2', taskId: 'brakes', taskTitle: 'Freni', completedAtKm: 155000, completedDate: '2025-11-10' },
      ],
      mods: [
        { id: 'mod-1', category: 'stage', title: 'Stage 1', notes: '', installedAtKm: 150000, createdAt: '2025-10-01' },
      ],
    };
    const cloudOnlyCar: GarageCar = {
      ...localCar,
      id: 'gar-2',
      vehicleId: 'alfa-giulia-20t',
      nickname: 'Giulia Cloud',
      createdAt: '2026-02-01',
    };

    const merged = mergeGarageCars([localCar], [cloudCarSameId, cloudOnlyCar]);
    expect(merged).toHaveLength(2);
    const mergedGolf = merged.find((c) => c.id === 'gar-1')!;
    expect(mergedGolf.currentKm).toBe(170000);
    expect(mergedGolf.maintenanceLogs).toHaveLength(2);
    expect(mergedGolf.mods).toHaveLength(1);
  });

  it('assegna symbolicVehicleTitle non vuoto e coerente col marchio su tutti i 65 motori Wiki (nessun motore non-VAG risolve in Golf IV)', () => {
    const allowedBrandsByGroup: Record<string, RegExp> = {
      VAG: /^(Volkswagen|Audi|Porsche|SEAT|CUPRA|Škoda|Lamborghini|Bentley|Bugatti)\b/i,
      STELLANTIS: /^(Fiat|Abarth|Alfa Romeo|Lancia|Maserati|Peugeot|Citroën|DS|Opel|Vauxhall|Jeep|Dodge|Chrysler|RAM)\b/i,
      EU_OTHER: /^(BMW|MINI|Mercedes-Benz|Renault|Dacia|Ferrari)\b/i,
      US: /^(Ford|Chevrolet|Tesla)\b/i,
      JP: /^(Toyota|Honda|Mazda|Subaru|Nissan|Mitsubishi|Suzuki|Lexus|Hyundai|Kia)\b/i,
    };

    for (const eng of ENGINES_WIKI) {
      const title = eng.symbolicVehicleTitle.trim();
      expect(title.length, `symbolicVehicleTitle mancante su ${eng.id}`).toBeGreaterThan(2);
      expect(
        allowedBrandsByGroup[eng.group].test(title),
        `symbolicVehicleTitle incoerente col gruppo ${eng.group} su ${eng.id}: "${title}"`,
      ).toBe(true);
      if (eng.group !== 'VAG') {
        expect(title.toLowerCase()).not.toContain('golf');
        expect(title.toLowerCase()).not.toContain('volkswagen');
        if (eng.symbolicVehicleFallbackTitle && eng.id !== 'ev-platforms') {
          expect(eng.symbolicVehicleFallbackTitle.toLowerCase()).not.toContain('golf');
        }
      }
    }

    expect(ENGINES_BY_ID['toyota-15-hybrid-m15a'].symbolicVehicleTitle).toBe('Toyota Yaris');
    expect(ENGINES_BY_ID['vag-19-tdi'].symbolicVehicleTitle).toBe('Volkswagen Golf IV');
    expect(ENGINES_BY_ID['bmw-b58'].symbolicVehicleTitle).toBe('BMW Serie 3 (G20)');
    expect(ENGINES_BY_ID['chevy-ls3'].symbolicVehicleTitle).toBe('Chevrolet Corvette C6');
    expect(ENGINES_BY_ID['honda-k20'].symbolicVehicleTitle).toBe('Honda Civic Type R');
    expect(ENGINES_BY_ID['fiat-13-mjet'].symbolicVehicleTitle).toBe('Fiat Grande Punto');
    expect(ENGINES_BY_ID['fiat-12-fire'].symbolicVehicleTitle).toBe('Fiat Panda');
    expect(ENGINES_BY_ID['fiat-14-multiair'].symbolicVehicleTitle).toBe('Alfa Romeo Giulietta (2010)');
    expect(ENGINES_BY_ID['stellantis-12-puretech'].symbolicVehicleTitle).toBe('Peugeot 208');
    expect(ENGINES_BY_ID['renault-15-dci-early'].symbolicVehicleTitle).toBe('Renault Clio');
  });

  it('costruisce payload carfix_user_state esattamente con le 4 colonne SQL [user_id, garage, maintenance_logs, updated_at] e preserva km reali in array e oggetto strutturato', () => {
    const car: GarageCar = {
      id: 'gar-sync-1',
      vehicleId: 'vw-golf-5-tdi-bkc',
      nickname: 'Golf 5 TDI',
      customColorHex: '#1e3a8a',
      currentKm: 284000,
      transmission: 'Manuale',
      maintenanceLogs: [
        {
          id: 'log-belt-279k',
          taskId: 'eng-vag-19-tdi-tdi-120',
          taskTitle: 'Cinghia di distribuzione + Pompa acqua',
          completedAtKm: 279000,
          completedDate: '2026-03-10',
          costEur: 580,
          notes: 'Kit INA + pompa acqua',
        },
      ],
      mods: [
        {
          id: 'mod-stage1',
          category: 'stage',
          title: 'Mappa Stage 1',
          notes: '+35 CV',
          installedAtKm: 260000,
          createdAt: '2025-09-01',
        },
      ],
      photos: [],
      createdAt: '2026-01-15',
    };

    const payload = buildCarfixUserStatePayload('uid-test-001', [car], '2026-12-28T22:00:00.000Z');
    const keys = Object.keys(payload);
    expect(keys).toEqual(['user_id', 'garage', 'maintenance_logs', 'updated_at']);
    expect([...CARFIX_USER_STATE_COLUMNS]).toEqual([
      'user_id',
      'garage',
      'maintenance_logs',
      'updated_at',
    ]);
    expect(payload.user_id).toBe('uid-test-001');
    expect(payload.garage).toHaveLength(1);
    expect(payload.maintenance_logs).toHaveLength(1);
    expect(payload.maintenance_logs[0].carId).toBe('gar-sync-1');
    expect(payload.maintenance_logs[0].completedAtKm).toBe(279000);
    expect(payload.maintenance_logs[0].costEur).toBe(580);

    // 1. Round-trip JSONB standard (`garage` come array)
    const roundTripped = JSON.parse(JSON.stringify(payload));
    const parsedCars = parseCarfixUserStateRow(roundTripped);
    expect(parsedCars).not.toBeNull();
    expect(parsedCars!).toHaveLength(1);
    expect(parsedCars![0].currentKm).toBe(284000);
    expect(parsedCars![0].mods).toHaveLength(1);
    const parsedLogs = parsedCars![0].maintenanceLogs ?? [];
    expect(parsedLogs).toHaveLength(1);
    expect(parsedLogs[0].completedAtKm).toBe(279000);
    expect(parsedLogs[0].costEur).toBe(580);
    expect(parsedLogs[0].notes).toBe('Kit INA + pompa acqua');

    // 2. Retrocompatibilità: `garage` come oggetto strutturato `{ cars: [...] }` senza inline maintenanceLogs,
    //    con interventi salvati solo nella colonna `maintenance_logs`
    const structuredRow = {
      user_id: 'uid-test-001',
      garage: {
        activeCarId: 'gar-sync-1',
        cars: [{ ...car, maintenanceLogs: [] }],
      },
      maintenance_logs: payload.maintenance_logs,
      updated_at: payload.updated_at,
    };
    const parsedStructured = parseCarfixUserStateRow(structuredRow);
    expect(parsedStructured).not.toBeNull();
    expect(parsedStructured!).toHaveLength(1);
    expect(parsedStructured![0].maintenanceLogs).toHaveLength(1);
    expect(parsedStructured![0].maintenanceLogs![0].completedAtKm).toBe(279000);
    expect(parsedStructured![0].maintenanceLogs![0].costEur).toBe(580);
  });
});
