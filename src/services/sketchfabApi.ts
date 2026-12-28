import type { VehicleModel, VisualModsConfig } from '../core/types';
import { CATALOG } from '../data/catalog';
import {
  QUARANTINED_SKETCHFAB_UIDS,
  resolveVehicle3DAsset,
} from '../data/chassisModels';

export interface SketchfabCarModel {
  uid: string;
  name: string;
  author: string;
  likeCount: number;
  viewerUrl: string;
  variantTag?: 'r32' | 'clubsport' | 'stock';
}

interface SketchfabApiRawResult {
  uid: string;
  name: string;
  likeCount?: number;
  viewerUrl?: string;
  user?: {
    displayName?: string;
    username?: string;
  };
}

const EXCLUDED_KEYWORDS = [
  'pack',
  'bundle',
  'collection',
  'store',
  'car seat',
  'bucket seat',
  'racing seat',
  'seat only',
  'rim',
  'wheel',
  'logo',
  'damaged',
  'tunnel',
  'road',
  'garage',
  'engine only',
  'dashboard',
  'steering',
  'gauge pod',
  'traffic vehicles',
  'driving school',
  'blacklist',
  'halloween',
];

/**
 * Mappa compatibile derivata automaticamente da `chassisModels.ts`:
 * ogni vettura condivide il singolo modello verificato del proprio `chassisId`,
 * senza varianti incomplete e senza UID in quarantena.
 */
export const CURATED_SKETCHFAB_MODELS: Record<string, SketchfabCarModel[]> = Object.fromEntries(
  CATALOG.map((car) => {
    const asset = resolveVehicle3DAsset(car);
    if (asset.kind === 'sketchfab' && asset.sketchfabUid) {
      return [
        car.id,
        [
          {
            uid: asset.sketchfabUid,
            name: asset.sketchfabName || asset.label,
            author: 'Sketchfab 3D',
            likeCount: 100,
            viewerUrl: `https://sketchfab.com/3d-models/${asset.sketchfabUid}`,
            variantTag: 'stock' as const,
          },
        ],
      ];
    }
    return [car.id, []];
  }),
);

export function filterSketchfabCarResults(raw: SketchfabApiRawResult[]): SketchfabCarModel[] {
  return raw
    .filter((item) => {
      if (QUARANTINED_SKETCHFAB_UIDS.has(item.uid)) return false;
      const lower = (item.name || '').toLowerCase();
      if (!lower) return false;
      return !EXCLUDED_KEYWORDS.some((bad) => lower.includes(bad));
    })
    .map((item) => ({
      uid: item.uid,
      name: item.name,
      author: item.user?.displayName || item.user?.username || 'Sketchfab 3D',
      likeCount: item.likeCount ?? 0,
      viewerUrl: item.viewerUrl || `https://sketchfab.com/3d-models/${item.uid}`,
    }));
}

export function buildSketchfabSearchQuery(vehicle: VehicleModel): string {
  const cleanModel = vehicle.model.replace(/\(.*?\)/g, '').trim();
  const shortModel = cleanModel.split(/\s+/).slice(0, 3).join(' ');
  return `${vehicle.brand} ${shortModel}`.trim();
}

export function buildSketchfabEmbedUrl(uid: string): string {
  return `https://sketchfab.com/models/${encodeURIComponent(uid)}/embed?autostart=1&preload=1&transparent=1&ui_theme=dark&ui_infos=0&ui_watermark=0&ui_stop=0&ui_help=0&ui_hint=0&ui_settings=0&ui_vr=0&ui_ar=0&ui_share=0&ui_annotations=0&ui_controls=0&ui_fullscreen=0&ui_inspector=0&dnt=1`;
}

export function getPreferredModelIndex(
  models: SketchfabCarModel[],
  _visualMods?: VisualModsConfig,
): number {
  return models.length > 0 ? 0 : 0;
}

/**
 * Restituisce esclusivamente il singolo modello verificato per `vehicle.chassisId`
 * senza iniettare varianti non verificate o rotte dall'API search.
 */
export async function searchSketchfabModelsForVehicle(
  vehicle: VehicleModel,
): Promise<{ models: SketchfabCarModel[]; fromApi: boolean }> {
  const asset = resolveVehicle3DAsset(vehicle);
  if (asset.kind !== 'sketchfab' || !asset.sketchfabUid) {
    return { models: [], fromApi: false };
  }
  return {
    models: [
      {
        uid: asset.sketchfabUid,
        name: asset.sketchfabName || asset.label,
        author: 'Sketchfab 3D',
        likeCount: 100,
        viewerUrl: `https://sketchfab.com/3d-models/${asset.sketchfabUid}`,
        variantTag: 'stock',
      },
    ],
    fromApi: false,
  };
}

export interface SketchfabViewerApi {
  start: () => void;
  addEventListener: (event: string, cb: () => void) => void;
  getMaterialList: (cb: (err: unknown, materials: SketchfabMaterial[]) => void) => void;
  setMaterial: (mat: SketchfabMaterial, cb?: () => void) => void;
  setBackground?: (opts: { color?: [number, number, number]; enable?: string }, cb?: () => void) => void;
  setCameraLookAt: (
    position: [number, number, number],
    target: [number, number, number],
    duration?: number,
    cb?: () => void,
  ) => void;
  getCameraLookAt: (
    cb: (err: unknown, camera: { position: [number, number, number]; target: [number, number, number] }) => void,
  ) => void;
}

export interface SketchfabMaterial {
  name: string;
  channels: Record<
    string,
    {
      enable?: boolean;
      color?: [number, number, number];
      factor?: number;
      texture?: unknown;
    }
  >;
}

interface SketchfabGlobalCtor {
  new (version: string, iframe: HTMLIFrameElement): {
    init: (
      uid: string,
      opts: {
        success: (api: SketchfabViewerApi) => void;
        error: () => void;
        autostart?: number;
        preload?: number;
        transparent?: number;
        ui_theme?: string;
        ui_infos?: number;
        ui_watermark?: number;
        ui_stop?: number;
        ui_help?: number;
        ui_hint?: number;
        ui_settings?: number;
        ui_vr?: number;
        ui_ar?: number;
        ui_share?: number;
        ui_annotations?: number;
        ui_controls?: number;
        ui_fullscreen?: number;
        ui_inspector?: number;
      },
    ) => void;
  };
}

let sdkPromise: Promise<SketchfabGlobalCtor | null> | null = null;

export function loadSketchfabViewerSdk(): Promise<SketchfabGlobalCtor | null> {
  const win = window as unknown as { Sketchfab?: SketchfabGlobalCtor };
  if (win.Sketchfab) return Promise.resolve(win.Sketchfab);
  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://static.sketchfab.com/api/sketchfab-viewer-1.12.1.js';
    script.async = true;
    script.onload = () => resolve(win.Sketchfab ?? null);
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });

  return sdkPromise;
}

export function hexToLinearRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  if (Number.isNaN(num)) return [0.15, 0.35, 0.85];
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return [Math.pow(r, 2.2), Math.pow(g, 2.2), Math.pow(b, 2.2)];
}
