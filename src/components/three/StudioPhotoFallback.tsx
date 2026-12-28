import { Car, Cpu, Image as ImageIcon, ShieldCheck } from 'lucide-react';
import type { VehicleModel } from '../../core/types';
import type { LiveWikiSummary } from '../../services/vehicleWikiApi';

interface StudioPhotoFallbackProps {
  vehicle: VehicleModel;
  paintHex?: string;
  liveWiki?: LiveWikiSummary | null;
  onOpenSimulator?: (vehicleId: string) => void;
}

export function StudioPhotoFallback({
  vehicle,
  paintHex,
  liveWiki,
  onOpenSimulator,
}: StudioPhotoFallbackProps) {
  const accent = paintHex || vehicle.defaultColor || '#22d3ee';

  return (
    <div
      data-studio-fallback="true"
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#060609] p-4 sm:p-6"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${accent} 0%, rgba(6,6,9,0.96) 68%)`,
        }}
      />
      <div className="studio-grid pointer-events-none absolute inset-0 opacity-55" />

      <div className="relative z-10 flex w-full max-w-xl flex-col items-center gap-3 text-center">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-cyan-200">
            <ImageIcon className="h-3 w-3" />
            Studio Foto HD · {vehicle.chassisId}
          </span>
          <span className="font-mono-tech inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            Generazione verificata ({vehicle.years})
          </span>
        </div>

        {liveWiki?.thumbnailUrl ? (
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-black/60 shadow-2xl">
            <img
              src={liveWiki.thumbnailUrl}
              alt={`${vehicle.brand} ${vehicle.model} (${vehicle.generation})`}
              className="h-36 w-full object-cover sm:h-48"
              loading="lazy"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
            <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-left">
              <span className="font-display text-sm font-bold text-white">
                {vehicle.brand} {vehicle.generation}
              </span>
              <span className="font-mono-tech rounded-md bg-black/70 px-2 py-0.5 text-[10px] text-cyan-300">
                {vehicle.powerHp} CV · {vehicle.torqueNm} Nm
              </span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-2xl border border-white/12 bg-black/70 px-6 py-5 backdrop-blur-md">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/5"
              style={{ boxShadow: `0 0 28px ${accent}55` }}
            >
              <Car className="h-6 w-6 text-white" />
            </div>
            <p className="font-display mt-2.5 text-base font-bold text-white">
              {vehicle.brand} {vehicle.model}
            </p>
            <p className="font-mono-tech mt-0.5 text-[11px] text-zinc-400">
              {vehicle.generation} · {vehicle.years} · {vehicle.powerHp} CV / {vehicle.torqueNm} Nm
            </p>
          </div>
        )}

        <p className="max-w-md text-[11px] leading-relaxed text-zinc-300">
          CarFix esclude modelli 3D incompleti o di generazioni errate: per questo telaio{' '}
          <code className="rounded bg-white/10 px-1 py-0.5 text-cyan-200">{vehicle.chassisId}</code>{' '}
          è attiva la vista Studio Foto HD fedele all’anno di produzione.
        </p>

        {onOpenSimulator && (
          <button
            type="button"
            onClick={() => onOpenSimulator(vehicle.id)}
            className="flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2 text-xs font-bold text-black shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
          >
            <Cpu className="h-4 w-4" />
            Apri Motore 3D nel Simulator
          </button>
        )}
      </div>
    </div>
  );
}
