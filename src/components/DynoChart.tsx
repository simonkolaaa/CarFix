import { useMemo, useState } from 'react';
import { Activity } from 'lucide-react';
import type { EngineWiki, VehicleModel } from '../core/types';
import { generateDynoCurve } from '../core/dynoCurve';

interface DynoChartProps {
  vehicle: VehicleModel;
  engine: EngineWiki;
  liveHp: number;
  liveNm: number;
  activeRpm?: number;
  title?: string;
}

export function DynoChart({
  vehicle,
  engine,
  liveHp,
  liveNm,
  activeRpm,
  title = 'Banco Prova Dinamico (Stock vs Mod)',
}: DynoChartProps) {
  const curve = useMemo(
    () => generateDynoCurve(vehicle, engine, liveHp, liveNm),
    [vehicle, engine, liveHp, liveNm],
  );
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 560;
  const height = 210;
  const padL = 42;
  const padR = 18;
  const padT = 16;
  const padB = 30;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const maxY = Math.max(
    100,
    Math.ceil(Math.max(curve.peakModHp, curve.peakModNm, curve.peakStockHp, curve.peakStockNm) / 50) *
      50,
  );
  const minRpm = curve.points[0]?.rpm ?? 1000;
  const maxRpm = curve.redlineRpm;

  const xOf = (rpm: number) =>
    padL + ((rpm - minRpm) / Math.max(1, maxRpm - minRpm)) * innerW;
  const yOf = (val: number) => padT + innerH - (val / maxY) * innerH;

  const buildPath = (getter: (p: (typeof curve.points)[number]) => number) =>
    curve.points
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(pt.rpm).toFixed(1)} ${yOf(getter(pt)).toFixed(1)}`)
      .join(' ');

  const stockHpPath = buildPath((p) => p.stockHp);
  const modHpPath = buildPath((p) => p.modHp);
  const stockNmPath = buildPath((p) => p.stockNm);
  const modNmPath = buildPath((p) => p.modNm);

  const hasMods = liveHp !== vehicle.powerHp || liveNm !== vehicle.torqueNm;
  const focusedPoint =
    hoverIdx !== null
      ? curve.points[hoverIdx]
      : activeRpm && activeRpm >= minRpm
        ? curve.points.reduce((best, p) =>
            Math.abs(p.rpm - activeRpm) < Math.abs(best.rpm - activeRpm) ? p : best,
          )
        : curve.points[Math.floor(curve.points.length * 0.65)];

  return (
    <div className="glass-hud space-y-3 rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-mono-tech flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-cyan-400">
            <Activity className="h-3.5 w-3.5" />
            Curva Coppia / Potenza
          </span>
          <h3 className="font-heading text-sm font-bold text-white sm:text-base">{title}</h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          <span className="font-mono-tech flex items-center gap-1 text-cyan-300">
            <span className="inline-block h-0.5 w-3.5 bg-cyan-400" />
            CV {hasMods ? 'Mod' : 'Attuali'} ({curve.peakModHp})
          </span>
          <span className="font-mono-tech flex items-center gap-1 text-amber-300">
            <span className="inline-block h-0.5 w-3.5 bg-amber-400" />
            Nm {hasMods ? 'Mod' : 'Attuali'} ({curve.peakModNm})
          </span>
          {hasMods && (
            <span className="font-mono-tech flex items-center gap-1 text-zinc-400">
              <span className="inline-block h-0.5 w-3.5 border-t border-dashed border-zinc-400" />
              Stock ({curve.peakStockHp} CV / {curve.peakStockNm} Nm)
            </span>
          )}
        </div>
      </div>

      {/* SVG Responsive Dyno Plot */}
      <div className="w-full overflow-hidden rounded-xl border border-white/10 bg-[#07070c] p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label={`Grafico banco prova ${vehicle.brand} ${vehicle.model}`}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Griglia orizzontale */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const val = Math.round(maxY * t);
            const y = yOf(val);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="1"
                />
                <text
                  x={padL - 6}
                  y={y + 3}
                  textAnchor="end"
                  fill="#71717a"
                  fontSize="9"
                  fontFamily="monospace"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Etichette RPM asse X */}
          {[minRpm, Math.round((minRpm + maxRpm) / 2), maxRpm].map((r) => (
            <text
              key={r}
              x={xOf(r)}
              y={height - 8}
              textAnchor="middle"
              fill="#71717a"
              fontSize="9"
              fontFamily="monospace"
            >
              {r} rpm
            </text>
          ))}

          {/* Curve Stock (tratteggiate) */}
          <path
            d={stockNmPath}
            fill="none"
            stroke="#f59e0b"
            strokeOpacity={hasMods ? '0.45' : '0.9'}
            strokeWidth={hasMods ? '1.6' : '2.2'}
            strokeDasharray={hasMods ? '5 4' : undefined}
          />
          <path
            d={stockHpPath}
            fill="none"
            stroke="#22d3ee"
            strokeOpacity={hasMods ? '0.45' : '0.95'}
            strokeWidth={hasMods ? '1.6' : '2.4'}
            strokeDasharray={hasMods ? '5 4' : undefined}
          />

          {/* Curve Modificate (continue e luminose se presenti mod) */}
          {hasMods && (
            <>
              <path d={modNmPath} fill="none" stroke="#fbbf24" strokeWidth="2.4" />
              <path d={modHpPath} fill="none" stroke="#22d3ee" strokeWidth="2.6" />
            </>
          )}

          {/* Cursore RPM attivo / hover */}
          {focusedPoint && (
            <g>
              <line
                x1={xOf(focusedPoint.rpm)}
                x2={xOf(focusedPoint.rpm)}
                y1={padT}
                y2={height - padB}
                stroke="rgba(34,211,238,0.5)"
                strokeDasharray="3 3"
              />
              <circle
                cx={xOf(focusedPoint.rpm)}
                cy={yOf(focusedPoint.modHp)}
                r="4"
                fill="#22d3ee"
                stroke="#08080b"
                strokeWidth="1.5"
              />
              <circle
                cx={xOf(focusedPoint.rpm)}
                cy={yOf(focusedPoint.modNm)}
                r="4"
                fill="#fbbf24"
                stroke="#08080b"
                strokeWidth="1.5"
              />
            </g>
          )}

          {/* Colonne trasparenti interattive per hover/tap */}
          {curve.points.map((pt, idx) => {
            const colW = innerW / Math.max(1, curve.points.length);
            return (
              <rect
                key={pt.rpm}
                x={xOf(pt.rpm) - colW / 2}
                y={padT}
                width={colW}
                height={innerH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(idx)}
                onClick={() => setHoverIdx(idx)}
              />
            );
          })}
        </svg>
      </div>

      {/* Lettura puntuale RPM */}
      {focusedPoint && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs">
          <span className="font-mono-tech font-bold text-white">
            @ {focusedPoint.rpm.toLocaleString('it-IT')} RPM
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono-tech text-cyan-300">
              {focusedPoint.modHp} CV
              {hasMods && focusedPoint.modHp > focusedPoint.stockHp
                ? ` (+${focusedPoint.modHp - focusedPoint.stockHp})`
                : ''}
            </span>
            <span className="font-mono-tech text-amber-300">
              {focusedPoint.modNm} Nm
              {hasMods && focusedPoint.modNm > focusedPoint.stockNm
                ? ` (+${focusedPoint.modNm - focusedPoint.stockNm})`
                : ''}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
