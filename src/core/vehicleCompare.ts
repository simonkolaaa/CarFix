import type { EngineWiki, EuroClass, VehicleModel } from './types';
import { DEFAULT_VISUAL_MODS } from './types';
import { EURO_STANDARDS_GUIDE } from '../data/euroStandards';
import { computeLiveVehicleTelemetry } from '../services/vehicleWikiApi';
import { calculateItalyRealCost, type ItalyRealCostReport } from './italyCostCalculator';

export interface VehicleCompareSide {
  vehicle: VehicleModel;
  engine: EngineWiki;
  live0To100: number;
  topSpeedKmh: number;
  powerToWeight: number;
  estimatedWeightKg: number;
  euroRank: number;
  ztlItalyStatus: string;
  criticalMilestonesCount: number;
  topMilestones: string[];
  cost: ItalyRealCostReport;
}

export interface VehicleCompareResult {
  sideA: VehicleCompareSide;
  sideB: VehicleCompareSide;
  winners: {
    reliability: 'A' | 'B' | 'TIE';
    performance: 'A' | 'B' | 'TIE';
    powerToWeight: 'A' | 'B' | 'TIE';
    euroZtl: 'A' | 'B' | 'TIE';
    annualCost: 'A' | 'B' | 'TIE';
  };
  scoreA: number;
  scoreB: number;
  overallWinner: 'A' | 'B' | 'TIE';
  verdictHeadline: string;
  verdictDetail: string;
}

const EURO_RANK: Record<EuroClass, number> = {
  EURO_0: 0,
  EURO_1: 1,
  EURO_2: 2,
  EURO_3: 3,
  EURO_4: 4,
  EURO_5: 5,
  EURO_6: 6,
  EURO_7: 7,
};

function buildSide(
  vehicle: VehicleModel,
  engine: EngineWiki,
  annualKm: number,
  currentKm: number,
): VehicleCompareSide {
  const telemetry = computeLiveVehicleTelemetry(vehicle, engine, DEFAULT_VISUAL_MODS, []);
  const euroGuide = EURO_STANDARDS_GUIDE.find((e) => e.id === vehicle.euroClass);
  const cost = calculateItalyRealCost({
    vehicle,
    engine,
    annualKm,
    currentKm,
  });

  return {
    vehicle,
    engine,
    live0To100: telemetry.live0To100,
    topSpeedKmh: telemetry.topSpeedKmh,
    powerToWeight: telemetry.powerToWeightKgPerHp,
    estimatedWeightKg: telemetry.estimatedWeightKg,
    euroRank: EURO_RANK[vehicle.euroClass] ?? 4,
    ztlItalyStatus: euroGuide?.ztlItalyStatus ?? 'Verifica ordinanze comunali ZTL.',
    criticalMilestonesCount: engine.milestones.filter((m) => m.severity === 'critical').length,
    topMilestones: engine.milestones.slice(0, 3).map(
      (m) => `${m.componentName} (${m.kmThreshold.toLocaleString('it-IT')} km · ${m.estimatedCostEur})`,
    ),
    cost,
  };
}

export function compareVehicles(
  vehicleA: VehicleModel,
  engineA: EngineWiki,
  vehicleB: VehicleModel,
  engineB: EngineWiki,
  options?: { annualKm?: number; currentKm?: number },
): VehicleCompareResult {
  const annualKm = options?.annualKm ?? 15000;
  const currentKm = options?.currentKm ?? 110000;

  const sideA = buildSide(vehicleA, engineA, annualKm, currentKm);
  const sideB = buildSide(vehicleB, engineB, annualKm, currentKm);

  const reliability: 'A' | 'B' | 'TIE' =
    sideA.engine.reliabilityScore > sideB.engine.reliabilityScore
      ? 'A'
      : sideB.engine.reliabilityScore > sideA.engine.reliabilityScore
        ? 'B'
        : 'TIE';

  const performance: 'A' | 'B' | 'TIE' =
    sideA.live0To100 < sideB.live0To100
      ? 'A'
      : sideB.live0To100 < sideA.live0To100
        ? 'B'
        : sideA.vehicle.powerHp > sideB.vehicle.powerHp
          ? 'A'
          : sideB.vehicle.powerHp > sideA.vehicle.powerHp
            ? 'B'
            : 'TIE';

  const powerToWeight: 'A' | 'B' | 'TIE' =
    sideA.powerToWeight < sideB.powerToWeight
      ? 'A'
      : sideB.powerToWeight < sideA.powerToWeight
        ? 'B'
        : 'TIE';

  const euroZtl: 'A' | 'B' | 'TIE' =
    sideA.euroRank > sideB.euroRank
      ? 'A'
      : sideB.euroRank > sideA.euroRank
        ? 'B'
        : 'TIE';

  const annualCost: 'A' | 'B' | 'TIE' =
    sideA.cost.totalAnnualEur < sideB.cost.totalAnnualEur
      ? 'A'
      : sideB.cost.totalAnnualEur < sideA.cost.totalAnnualEur
        ? 'B'
        : 'TIE';

  const categories = [reliability, performance, powerToWeight, euroZtl, annualCost];
  const scoreA = categories.filter((w) => w === 'A').length;
  const scoreB = categories.filter((w) => w === 'B').length;
  const overallWinner: 'A' | 'B' | 'TIE' =
    scoreA > scoreB ? 'A' : scoreB > scoreA ? 'B' : 'TIE';

  const nameA = `${vehicleA.brand} ${vehicleA.model}`;
  const nameB = `${vehicleB.brand} ${vehicleB.model}`;

  let verdictHeadline = 'Pareggio tecnico: scegli in base a stile e ZTL';
  let verdictDetail = `${nameA} e ${nameB} chiudono ${scoreA}–${scoreB}. Valuta se pesa di più il costo annuo (${Math.min(sideA.cost.totalAnnualEur, sideB.cost.totalAnnualEur).toLocaleString('it-IT')} €/anno) o lo scatto 0–100.`;

  if (overallWinner === 'A') {
    verdictHeadline = `Vince ${nameA} (${scoreA}–${scoreB})`;
    verdictDetail = `${nameA} prevale nel bilanciamento complessivo (affidabilità ${engineA.reliabilityScore}/100, 0–100 in ${sideA.live0To100}s, costo stimato ${sideA.cost.totalAnnualEur.toLocaleString('it-IT')} €/anno).`;
  } else if (overallWinner === 'B') {
    verdictHeadline = `Vince ${nameB} (${scoreB}–${scoreA})`;
    verdictDetail = `${nameB} prevale nel bilanciamento complessivo (affidabilità ${engineB.reliabilityScore}/100, 0–100 in ${sideB.live0To100}s, costo stimato ${sideB.cost.totalAnnualEur.toLocaleString('it-IT')} €/anno).`;
  }

  return {
    sideA,
    sideB,
    winners: { reliability, performance, powerToWeight, euroZtl, annualCost },
    scoreA,
    scoreB,
    overallWinner,
    verdictHeadline,
    verdictDetail,
  };
}
