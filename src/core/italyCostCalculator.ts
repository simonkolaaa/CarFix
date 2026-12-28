import type { EngineWiki, EuroClass, FuelType, VehicleModel } from './types';

export interface ExtraordinaryWorkItem {
  id: string;
  componentName: string;
  kmThreshold: number;
  severity: 'info' | 'warning' | 'critical';
  estimatedRangeEur: string;
  estimatedMidEur: number;
}

export interface ItalyRealCostReport {
  powerKw: number;
  registrationYear: number;
  vehicleAgeYears: number;
  bolloEur: number;
  bolloNote: string;
  superbolloEur: number;
  superbolloTierLabel: string;
  superbolloPayPct: number;
  annualKm: number;
  consumptionLabel: string;
  annualFuelEur: number;
  likelyWorks: ExtraordinaryWorkItem[];
  extraordinaryTotalEur: number;
  annualizedMaintenanceEur: number;
  totalAnnualEur: number;
  monthlyEur: number;
}

const BOLLO_RATES: Record<EuroClass, { base: number; over100: number }> = {
  EURO_0: { base: 3.0, over100: 4.5 },
  EURO_1: { base: 2.9, over100: 4.35 },
  EURO_2: { base: 2.8, over100: 4.2 },
  EURO_3: { base: 2.7, over100: 4.05 },
  EURO_4: { base: 2.58, over100: 3.87 },
  EURO_5: { base: 2.58, over100: 3.87 },
  EURO_6: { base: 2.58, over100: 3.87 },
  EURO_7: { base: 2.58, over100: 3.87 },
};

export function inferDefaultRegistrationYear(yearsLabel: string): number {
  const matches = yearsLabel.match(/\d{4}/g);
  if (!matches || matches.length === 0) return 2018;
  const nums = matches.map(Number);
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

export function parseMidEurCost(costRange: string): number {
  const nums = (costRange.replace(/\./g, '').match(/\d+/g) ?? []).map(Number);
  if (nums.length === 0) return 450;
  if (nums.length === 1) return nums[0];
  return Math.round((nums[0] + nums[1]) / 2);
}

/**
 * Calcola Bollo Auto Italia per kW e Classe Euro (tariffa nazionale ACI di riferimento).
 */
export function calculateBolloItalia(
  powerKw: number,
  euroClass: EuroClass,
  fuelType: FuelType,
  vehicleAgeYears: number,
): { eur: number; note: string } {
  const rates = BOLLO_RATES[euroClass] ?? BOLLO_RATES.EURO_6;
  const kwUnder = Math.min(100, Math.max(0, powerKw));
  const kwOver = Math.max(0, powerKw - 100);
  const raw = kwUnder * rates.base + kwOver * rates.over100;

  if (fuelType === 'Elettrico') {
    if (vehicleAgeYears < 5) {
      return { eur: 0, note: 'Esenzione EV primi 5 anni in Italia' };
    }
    return {
      eur: Math.round(raw * 0.25),
      note: 'Riduzione 75% EV dal 6° anno (tariffa standard)',
    };
  }

  return {
    eur: Math.round(raw),
    note: `${rates.base.toFixed(2)} €/kW (≤100 kW) · ${rates.over100.toFixed(2)} €/kW (>100 kW)`,
  };
}

/**
 * Calcola Superbollo Italia (> 185 kW): 20 €/kW eccedenti con riduzioni di legge:
 * - < 5 anni: 100% (20 €/kW)
 * - 5–9 anni: 60% (12 €/kW)
 * - 10–14 anni: 30% (6 €/kW)
 * - 15–19 anni: 15% (3 €/kW)
 * - >= 20 anni: 0% (esente)
 */
export function calculateSuperbolloItalia(
  powerKw: number,
  vehicleAgeYears: number,
): { eur: number; payPct: number; tierLabel: string } {
  if (powerKw <= 185) {
    return { eur: 0, payPct: 0, tierLabel: 'Non dovuto (≤ 185 kW)' };
  }

  const excessKw = powerKw - 185;
  let payPct = 100;
  let tierLabel = 'Tariffa piena (< 5 anni · 20 €/kW)';

  if (vehicleAgeYears >= 20) {
    payPct = 0;
    tierLabel = 'Esente (≥ 20 anni · 0%)';
  } else if (vehicleAgeYears >= 15) {
    payPct = 15;
    tierLabel = 'Ridotto al 15% (15–19 anni · 3 €/kW)';
  } else if (vehicleAgeYears >= 10) {
    payPct = 30;
    tierLabel = 'Ridotto al 30% (10–14 anni · 6 €/kW)';
  } else if (vehicleAgeYears >= 5) {
    payPct = 60;
    tierLabel = 'Ridotto al 60% (5–9 anni · 12 €/kW)';
  }

  const eur = Math.round(excessKw * 20 * (payPct / 100));
  return { eur, payPct, tierLabel };
}

function estimateAnnualFuel(
  powerHp: number,
  fuelType: FuelType,
  annualKm: number,
): { eur: number; label: string } {
  const safeKm = Math.max(0, annualKm);
  if (fuelType === 'Elettrico') {
    const kwhPer100 = powerHp > 400 ? 19.5 : 16.0;
    const priceKwh = 0.34; // media casa + colonnina
    const eur = Math.round((safeKm / 100) * kwhPer100 * priceKwh);
    return { eur, label: `~${kwhPer100.toFixed(1)} kWh/100 km (0,34 €/kWh)` };
  }

  if (fuelType === 'Diesel') {
    const lPer100 = powerHp > 240 ? 7.6 : powerHp > 150 ? 6.2 : 5.3;
    const eur = Math.round((safeKm / 100) * lPer100 * 1.72);
    return { eur, label: `~${lPer100.toFixed(1)} L/100 km (1,72 €/L)` };
  }

  if (fuelType === 'Ibrido') {
    const lPer100 = powerHp > 240 ? 6.8 : 4.9;
    const eur = Math.round((safeKm / 100) * lPer100 * 1.85);
    return { eur, label: `~${lPer100.toFixed(1)} L/100 km (1,85 €/L)` };
  }

  if (fuelType === 'GPL/Metano') {
    const lPer100 = powerHp > 120 ? 8.4 : 7.5;
    const eur = Math.round((safeKm / 100) * lPer100 * 0.78);
    return { eur, label: `~${lPer100.toFixed(1)} L/100 km GPL (0,78 €/L)` };
  }

  // Benzina
  const lPer100 =
    powerHp >= 500
      ? 14.5
      : powerHp >= 300
        ? 11.2
        : powerHp >= 200
          ? 9.2
          : powerHp >= 130
            ? 7.3
            : 6.2;
  const eur = Math.round((safeKm / 100) * lPer100 * 1.85);
  return { eur, label: `~${lPer100.toFixed(1)} L/100 km (1,85 €/L)` };
}

export function calculateItalyRealCost(params: {
  vehicle: VehicleModel;
  engine: EngineWiki;
  currentKm?: number;
  annualKm?: number;
  registrationYear?: number;
  referenceYear?: number;
}): ItalyRealCostReport {
  const referenceYear = params.referenceYear ?? new Date().getFullYear();
  const registrationYear =
    params.registrationYear ?? inferDefaultRegistrationYear(params.vehicle.years);
  const vehicleAgeYears = Math.max(0, referenceYear - registrationYear);
  const currentKm = Math.max(0, params.currentKm ?? 110000);
  const annualKm = Math.max(0, params.annualKm ?? 15000);

  const powerKw = Math.round(params.vehicle.powerHp * 0.7355);
  const bollo = calculateBolloItalia(
    powerKw,
    params.vehicle.euroClass,
    params.engine.fuelType,
    vehicleAgeYears,
  );
  const superbollo = calculateSuperbolloItalia(powerKw, vehicleAgeYears);
  const fuel = estimateAnnualFuel(params.vehicle.powerHp, params.engine.fuelType, annualKm);

  // Lavori straordinari probabili entro la fascia km corrente (-35k / +35k km)
  const likelyWorks: ExtraordinaryWorkItem[] = params.engine.milestones
    .filter((m) => currentKm + 35000 >= m.kmThreshold && m.kmThreshold >= currentKm - 45000)
    .map((m) => ({
      id: m.id,
      componentName: m.componentName,
      kmThreshold: m.kmThreshold,
      severity: m.severity,
      estimatedRangeEur: m.estimatedCostEur,
      estimatedMidEur: parseMidEurCost(m.estimatedCostEur),
    }));

  const extraordinaryTotalEur = likelyWorks.reduce((sum, w) => sum + w.estimatedMidEur, 0);
  // Quota annua manutenzione ordinaria + accantonamento straordinario (spalmato su 3 anni)
  const baseServiceYearly = params.engine.fuelType === 'Elettrico' ? 180 : 320;
  const annualizedMaintenanceEur = Math.round(baseServiceYearly + extraordinaryTotalEur / 3);

  const totalAnnualEur =
    bollo.eur + superbollo.eur + fuel.eur + annualizedMaintenanceEur;

  return {
    powerKw,
    registrationYear,
    vehicleAgeYears,
    bolloEur: bollo.eur,
    bolloNote: bollo.note,
    superbolloEur: superbollo.eur,
    superbolloTierLabel: superbollo.tierLabel,
    superbolloPayPct: superbollo.payPct,
    annualKm,
    consumptionLabel: fuel.label,
    annualFuelEur: fuel.eur,
    likelyWorks,
    extraordinaryTotalEur,
    annualizedMaintenanceEur,
    totalAnnualEur,
    monthlyEur: Math.round(totalAnnualEur / 12),
  };
}
