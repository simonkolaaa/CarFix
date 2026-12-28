import type { EngineWiki, VehicleModel } from './types';

export interface DynoPoint {
  rpm: number;
  stockHp: number;
  stockNm: number;
  modHp: number;
  modNm: number;
}

export interface DynoCurveData {
  redlineRpm: number;
  points: DynoPoint[];
  peakStockHp: number;
  peakStockNm: number;
  peakModHp: number;
  peakModNm: number;
}

function torqueShapeFactor(
  rpm: number,
  redline: number,
  fuelType: EngineWiki['fuelType'],
): number {
  const x = Math.max(0, Math.min(1, (rpm - 1000) / Math.max(1000, redline - 1000)));

  if (fuelType === 'Elettrico') {
    // Coppia massima immediata fino al 55% giri, poi calo morbido a potenza costante
    return x < 0.52 ? 1.0 : Math.max(0.45, 1.0 - (x - 0.52) * 1.12);
  }

  if (fuelType === 'Diesel') {
    // Picco coppia rapido tra 1.800 e 2.800 giri, poi cala verso 4.500
    if (x < 0.22) return 0.58 + (x / 0.22) * 0.42;
    if (x < 0.48) return 1.0;
    return Math.max(0.48, 1.0 - ((x - 0.48) / 0.52) * 0.5);
  }

  // Benzina / Turbo / Ibrido / GPL
  if (x < 0.25) return 0.62 + (x / 0.25) * 0.36;
  if (x < 0.72) return 0.98 + Math.sin(((x - 0.25) / 0.47) * Math.PI) * 0.04;
  return Math.max(0.68, 0.98 - ((x - 0.72) / 0.28) * 0.28);
}

/**
 * Genera curve realistiche Stock vs Modificata (Coppia Nm & Potenza CV su RPM).
 * La potenza segue la legge fisica P(CV) = (Nm * RPM) / 7023.5 scalata al picco dichiarato.
 */
export function generateDynoCurve(
  vehicle: VehicleModel,
  engine: EngineWiki,
  liveHp: number,
  liveNm: number,
): DynoCurveData {
  const redlineRpm =
    engine.fuelType === 'Diesel'
      ? 4750
      : engine.fuelType === 'Elettrico'
        ? 9000
        : vehicle.powerHp >= 450
          ? 7750
          : 6750;

  const step = engine.fuelType === 'Elettrico' ? 500 : 250;
  const rpms: number[] = [];
  for (let r = 1000; r <= redlineRpm; r += step) {
    rpms.push(r);
  }

  const rawPoints = rpms.map((rpm) => {
    const stockFactor = torqueShapeFactor(rpm, redlineRpm, engine.fuelType);
    // Le mod mantengono più coppia agli alti giri (minor calo post-picco)
    const highRpmBoost = rpm > redlineRpm * 0.55 ? 1.06 : 1.0;
    const stockNm = vehicle.torqueNm * stockFactor;
    const modNm = liveNm * Math.min(1.04, stockFactor * highRpmBoost);
    const rawStockHp = (stockNm * rpm) / 7023.5;
    const rawModHp = (modNm * rpm) / 7023.5;
    return { rpm, stockNm, modNm, rawStockHp, rawModHp };
  });

  const maxRawStockHp = Math.max(1, ...rawPoints.map((p) => p.rawStockHp));
  const maxRawModHp = Math.max(1, ...rawPoints.map((p) => p.rawModHp));
  const stockHpScale = vehicle.powerHp / maxRawStockHp;
  const modHpScale = liveHp / maxRawModHp;

  const points: DynoPoint[] = rawPoints.map((p) => ({
    rpm: p.rpm,
    stockNm: Math.round(p.stockNm),
    modNm: Math.round(p.modNm),
    stockHp: Math.round(p.rawStockHp * stockHpScale),
    modHp: Math.round(p.rawModHp * modHpScale),
  }));

  return {
    redlineRpm,
    points,
    peakStockHp: Math.max(...points.map((p) => p.stockHp)),
    peakStockNm: Math.max(...points.map((p) => p.stockNm)),
    peakModHp: Math.max(...points.map((p) => p.modHp)),
    peakModNm: Math.max(...points.map((p) => p.modNm)),
  };
}
