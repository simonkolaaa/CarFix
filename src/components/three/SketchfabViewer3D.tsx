import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Car,
  Hand,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  DEFAULT_VISUAL_MODS,
  type VehicleModel,
  type VisualModsConfig,
} from '../../core/types';
import {
  buildSketchfabEmbedUrl,
  hexToLinearRgb,
  loadSketchfabViewerSdk,
  type SketchfabMaterial,
  type SketchfabViewerApi,
} from '../../services/sketchfabApi';
import { resolveVehicle3DAsset } from '../../data/chassisModels';
import type { LiveWikiSummary } from '../../services/vehicleWikiApi';
import { useConsentStore } from '../../state/useConsentStore';
import { StudioPhotoFallback } from './StudioPhotoFallback';

interface SketchfabViewer3DProps {
  vehicle: VehicleModel;
  paintHex?: string;
  paintAppliedNonce?: number;
  visualMods?: VisualModsConfig;
  compact?: boolean;
  liveWiki?: LiveWikiSummary | null;
  onOpenSimulator?: (vehicleId: string) => void;
}

const RIM_HEX: Record<VisualModsConfig['rimFinish'], string> = {
  silver: '#d4d4d8',
  anthracite: '#52525b',
  black: '#111115',
  gold: '#eab308',
  bronze: '#a16207',
};

const CALIPER_HEX: Record<VisualModsConfig['caliperColor'], string> = {
  stock: '#71717a',
  red: '#dc2626',
  yellow: '#facc15',
  blue: '#2563eb',
  lime: '#84cc16',
};

function applyMaterialsToViewer(
  api: SketchfabViewerApi,
  materials: SketchfabMaterial[],
  paintHex?: string,
  applyBodyPaint = false,
  visualMods: VisualModsConfig = DEFAULT_VISUAL_MODS,
) {
  try {
    const bodyRgb = paintHex ? hexToLinearRgb(paintHex) : null;
    const rimRgb = hexToLinearRgb(RIM_HEX[visualMods.rimFinish] ?? '#d4d4d8');
    const chosenCaliperKey =
      visualMods.caliperColor !== 'stock'
        ? visualMods.caliperColor
        : visualMods.bremboCalipers
          ? 'red'
          : 'stock';
    const caliperRgb = hexToLinearRgb(CALIPER_HEX[chosenCaliperKey]);

    for (const mat of materials) {
      const name = (mat.name || '').toLowerCase();
      const albedo = mat.channels?.AlbedoPBR ?? mat.channels?.DiffuseColor;
      if (!albedo) continue;

      const isGlass =
        name.includes('glass') ||
        name.includes('window') ||
        name.includes('windshield') ||
        name.includes('vetr');
      const isTire = name.includes('tire') || name.includes('tyre') || name.includes('rubber');
      const isLight = name.includes('light') || name.includes('lamp') || name.includes('tail');
      const isInterior = name.includes('int') || name.includes('seat') || name.includes('dash');

      const isBody =
        !isGlass &&
        !isTire &&
        !isLight &&
        !isInterior &&
        (name.includes('paint') ||
          name.includes('carpaint') ||
          name.includes('body') ||
          name.includes('coat') ||
          name.includes('chasis') ||
          name.includes('chassis') ||
          name.includes('exterior') ||
          name.includes('metal_paint'));

      const isRim =
        !isTire &&
        (name.includes('rim') ||
          name.includes('alloy') ||
          name.includes('wheel_metal') ||
          name.includes('cerch') ||
          (name.includes('wheel') && !name.includes('steering')));

      const isCaliper =
        name.includes('caliper') ||
        name.includes('brake_cal') ||
        name.includes('pinz') ||
        (name.includes('brake') && !name.includes('disc'));

      if (applyBodyPaint && bodyRgb && isBody) {
        const updated = { ...mat, channels: { ...mat.channels } };
        updated.channels.AlbedoPBR = { ...albedo, enable: true, color: bodyRgb };
        api.setMaterial(updated);
      } else if (isRim) {
        const updated = { ...mat, channels: { ...mat.channels } };
        updated.channels.AlbedoPBR = { ...albedo, enable: true, color: rimRgb };
        api.setMaterial(updated);
      } else if (isCaliper && chosenCaliperKey !== 'stock') {
        const updated = { ...mat, channels: { ...mat.channels } };
        updated.channels.AlbedoPBR = { ...albedo, enable: true, color: caliperRgb };
        api.setMaterial(updated);
      } else if (isGlass && visualMods.tintedGlass && mat.channels?.Opacity) {
        const updated = { ...mat, channels: { ...mat.channels } };
        updated.channels.Opacity = { ...mat.channels.Opacity, factor: 0.92 };
        updated.channels.AlbedoPBR = { ...albedo, enable: true, color: [0.02, 0.02, 0.03] };
        api.setMaterial(updated);
      }
    }
  } catch {
    // Ignore third-party model material quirks
  }
}

export function SketchfabViewer3D({
  vehicle,
  paintHex,
  paintAppliedNonce = 0,
  visualMods = DEFAULT_VISUAL_MODS,
  compact = false,
  liveWiki = null,
  onOpenSimulator,
}: SketchfabViewer3DProps) {
  const asset = resolveVehicle3DAsset(vehicle);
  const { consent, revocationNonce, setSketchfabRemembered } = useConsentStore();
  const [oneTimeUnlocked, setOneTimeUnlocked] = useState(false);
  const [rememberChoice, setRememberChoice] = useState(false);
  const [touchInteractive, setTouchInteractive] = useState(false);
  const [sdkReady, setSdkReady] = useState(false);
  const [sdkFallbackEmbed, setSdkFallbackEmbed] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const apiRef = useRef<SketchfabViewerApi | null>(null);
  const materialsRef = useRef<SketchfabMaterial[]>([]);

  useEffect(() => {
    if (revocationNonce > 0) {
      setOneTimeUnlocked(false);
      apiRef.current = null;
      materialsRef.current = [];
    }
  }, [revocationNonce]);

  const isConsented = consent.sketchfabRemembered || oneTimeUnlocked;
  const uid = asset.kind === 'sketchfab' ? asset.sketchfabUid ?? null : null;

  useEffect(() => {
    if (!isConsented || !uid || !iframeRef.current) return;
    let cancelled = false;
    apiRef.current = null;
    materialsRef.current = [];
    setSdkReady(false);
    setSdkFallbackEmbed(false);

    loadSketchfabViewerSdk().then((SketchfabCtor) => {
      if (cancelled || !iframeRef.current) return;
      if (!SketchfabCtor) {
        setSdkFallbackEmbed(true);
        setSdkReady(true);
        return;
      }

      try {
        const client = new SketchfabCtor('1.12.1', iframeRef.current);
        client.init(uid, {
          autostart: 1,
          preload: 1,
          transparent: 1,
          ui_theme: 'dark',
          ui_infos: 0,
          ui_watermark: 0,
          ui_stop: 0,
          ui_help: 0,
          ui_hint: 0,
          ui_settings: 0,
          ui_vr: 0,
          ui_ar: 0,
          ui_share: 0,
          ui_annotations: 0,
          ui_controls: 0,
          ui_fullscreen: 0,
          ui_inspector: 0,
          success: (api) => {
            if (cancelled) return;
            apiRef.current = api;
            api.start();
            api.addEventListener('viewerready', () => {
              if (cancelled) return;
              setSdkReady(true);
              try {
                api.setBackground?.({ color: [0.024, 0.024, 0.036], enable: 'fixed' });
              } catch {
                // ignore
              }
              api.getMaterialList((err, mats) => {
                if (!err && Array.isArray(mats)) {
                  materialsRef.current = mats;
                  applyMaterialsToViewer(
                    api,
                    mats,
                    paintHex,
                    paintAppliedNonce > 0,
                    visualMods,
                  );
                }
              });
            });
          },
          error: () => {
            if (!cancelled) {
              setSdkFallbackEmbed(true);
              setSdkReady(true);
            }
          },
        });
      } catch {
        setSdkFallbackEmbed(true);
        setSdkReady(true);
      }
    });

    return () => {
      cancelled = true;
      apiRef.current = null;
      materialsRef.current = [];
    };
  }, [isConsented, uid]);

  useEffect(() => {
    if (!isConsented || !apiRef.current || materialsRef.current.length === 0) return;
    applyMaterialsToViewer(
      apiRef.current,
      materialsRef.current,
      paintHex,
      paintAppliedNonce > 0,
      visualMods,
    );
  }, [
    isConsented,
    paintHex,
    paintAppliedNonce,
    visualMods.rimFinish,
    visualMods.bremboCalipers,
    visualMods.caliperColor,
    visualMods.tintedGlass,
  ]);

  // Priorità 3: Fallback Studio Foto HD per chassisId senza modello 3D integro
  if (asset.kind === 'foto-fallback' || !uid) {
    return (
      <StudioPhotoFallback
        vehicle={vehicle}
        paintHex={paintHex}
        liveWiki={liveWiki}
        onOpenSimulator={onOpenSimulator}
      />
    );
  }

  const handleLoadClick = () => {
    if (rememberChoice) {
      setSketchfabRemembered(true);
    } else {
      setOneTimeUnlocked(true);
    }
  };

  const accentColor = paintHex || vehicle.defaultColor || '#22d3ee';

  const activeModBadges: string[] = [];
  if (visualMods.exhaustStyle === 'r32_center') activeModBadges.push('Scarico R32');
  if (visualMods.exhaustStyle === 'quad') activeModBadges.push('Scarico Quad');
  if (visualMods.lowered) activeModBadges.push('Coilover -35mm');
  if (visualMods.bremboCalipers || visualMods.caliperColor !== 'stock') {
    activeModBadges.push(
      `Pinze ${visualMods.caliperColor === 'stock' ? 'Rosse' : visualMods.caliperColor.toUpperCase()}`,
    );
  }
  if (visualMods.tintedGlass) activeModBadges.push('Vetri Privacy');
  if (visualMods.rimFinish !== 'silver') {
    activeModBadges.push(`Cerchi ${visualMods.rimInches}" ${visualMods.rimFinish}`);
  }

  // CONSENT GATE PREVENTIVO GDPR: zero iframe o chiamate Sketchfab prima del clic esplicito
  if (!isConsented) {
    return (
      <div
        data-sketchfab-gate="locked"
        className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#060609] p-4 sm:p-5"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            background: `radial-gradient(circle at 50% 42%, ${accentColor} 0%, rgba(8,8,11,0.95) 66%)`,
          }}
        />
        <div className="studio-grid pointer-events-none absolute inset-0 opacity-60" />

        <div className="relative z-10 flex w-full max-w-md flex-col items-center rounded-2xl border border-white/12 bg-black/75 p-4 text-center shadow-2xl backdrop-blur-xl sm:p-5">
          <div className="flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1">
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" />
            <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-widest text-cyan-200">
              Preview 3D Protetta · {vehicle.chassisId}
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-2.5">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5"
              style={{ boxShadow: `0 0 24px ${accentColor}55` }}
            >
              <Car className="h-5 w-5 text-white" />
            </div>
            <div className="text-left">
              <p className="font-display text-sm font-bold text-white sm:text-base">
                {vehicle.brand} {vehicle.model}
              </p>
              <p className="font-mono-tech text-[10px] text-zinc-400">
                {vehicle.generation} · {vehicle.powerHp} CV · Modello 3D Verificato
              </p>
            </div>
          </div>

          <p className="mt-2.5 text-[11px] leading-relaxed text-zinc-300 sm:text-xs">
            Modello 3D ospitato su <strong>Sketchfab</strong>: il caricamento trasmette l’IP a
            Sketchfab e può usare cookie di terze parti.
          </p>

          <button
            type="button"
            onClick={handleLoadClick}
            className="mt-3 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2 text-xs font-bold text-black shadow-lg shadow-cyan-500/20 transition hover:brightness-110 sm:text-sm"
          >
            <Box className="h-4 w-4 shrink-0" />
            Carica modello 3D (Sketchfab)
          </button>

          <label className="mt-2 flex min-h-[38px] cursor-pointer items-center gap-2 text-xs text-zinc-300 select-none">
            <input
              type="checkbox"
              checked={rememberChoice}
              onChange={(e) => setRememberChoice(e.target.checked)}
              className="h-4 w-4 rounded border-white/25 bg-black accent-cyan-400"
            />
            <span>Ricorda la mia scelta</span>
          </label>
        </div>
      </div>
    );
  }

  return (
    <div
      data-sketchfab-gate="unlocked"
      className="relative h-full w-full overflow-hidden bg-[#060609]"
    >
      <div className="absolute inset-0 overflow-hidden bg-[#060609]">
        <iframe
          key={`${uid}-${sdkFallbackEmbed ? 'fb' : 'sdk'}`}
          ref={iframeRef}
          title={`Modello 3D ${vehicle.brand} ${vehicle.model}`}
          src={sdkFallbackEmbed ? buildSketchfabEmbedUrl(uid) : undefined}
          className="absolute -top-14 left-0 h-[calc(100%+7rem)] w-full border-0 bg-[#060609]"
          allow="autoplay; fullscreen; xr-spatial-tracking"
          allowFullScreen
        />
      </div>

      {!sdkReady && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#060609]/60">
          <Loader2 className="h-7 w-7 animate-spin text-cyan-400" />
        </div>
      )}

      {/* Protezione scroll verticale su mobile (< md) */}
      {!touchInteractive && (
        <div className="absolute inset-0 z-15 flex items-end justify-start p-3 md:hidden touch-pan-y">
          <button
            type="button"
            onClick={() => setTouchInteractive(true)}
            className="font-mono-tech flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-black/80 px-3 py-2 text-[11px] font-semibold text-cyan-200 shadow-lg backdrop-blur-md"
          >
            <Hand className="h-3.5 w-3.5 text-cyan-400" />
            Ruota 3D
          </button>
        </div>
      )}

      {touchInteractive && (
        <div className="pointer-events-auto absolute left-3 top-3 z-25 md:hidden">
          <button
            type="button"
            onClick={() => setTouchInteractive(false)}
            className="font-mono-tech flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/50 bg-black/85 px-3 py-2 text-[11px] font-semibold text-amber-200 backdrop-blur-md"
          >
            <Lock className="h-3.5 w-3.5" />
            Blocca 3D (scorri pagina)
          </button>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-14 bg-gradient-to-b from-[#060609] via-[#060609]/55 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-16 bg-gradient-to-t from-[#060609] via-[#060609]/65 to-transparent" />

      {activeModBadges.length > 0 && !compact && (
        <div className="pointer-events-none absolute right-4 top-4 z-20 hidden flex-col items-end gap-1 lg:flex">
          {activeModBadges.map((badge) => (
            <span
              key={badge}
              className="font-mono-tech inline-flex items-center gap-1 rounded-full border border-cyan-400/35 bg-black/75 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-200 backdrop-blur-md"
            >
              <Sparkles className="h-3 w-3 text-cyan-400" />
              {badge}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
