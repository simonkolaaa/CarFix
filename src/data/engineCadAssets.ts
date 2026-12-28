import type { EngineLayout, EngineWiki, VehicleModel } from '../core/types';
import type { EnginePartId, PowertrainLayout } from '../data/simulatorScenarios';

export interface EngineCadAssetResolution {
  id: string;
  layout: EngineLayout;
  label: string;
  subtitle: string;
  localGlbFile: string;
  /** Rotazione Euler [x, y, z] per correggere orientamento scansioni verticali (es. inline-4.glb orizzontale) */
  rotationEuler: [number, number, number];
  /** True quando il .glb locale Draco è presente nel bundle public/models/engine-cad/ */
  hasBundledLocalGlb: boolean;
  /** Eventuale fallback Sketchfab CAD solo su modelli Artec verificati (mai motori da moto o sfondi bianchi) */
  sketchfabUid: string | null;
  sketchfabLabel: string;
  isArtecScan: boolean;
  artecSourceUrl?: string;
}

/**
 * 100% modelli automobilistici CAD locali compressi in Draco in public/models/engine-cad/:
 * - 5 scansioni laser ufficiali Artec 3D CC BY 4.0: inline-4.glb (L4), v6.glb (V6), timing.glb, intake-maf.glb, injectors-coils.glb
 * - 13 modelli CAD automobilistici Draco (zero moto, zero sfondi bianchi): l3, l5, l6, v8, v10, v12, w16, boxer4, flat6, ev, turbo, intercooler, battery-12v
 */
export const BUNDLED_ENGINE_CAD_GLBS = new Set<string>([
  'l3.glb',
  'inline-4.glb',
  'l5.glb',
  'l6.glb',
  'v6.glb',
  'v8.glb',
  'v10.glb',
  'v12.glb',
  'w16.glb',
  'boxer4.glb',
  'flat6.glb',
  'ev.glb',
  'timing.glb',
  'turbo.glb',
  'intake-maf.glb',
  'intercooler.glb',
  'injectors-coils.glb',
  'battery-12v.glb',
]);

export function detectEngineCadArchitecture(
  vehicle?: VehicleModel,
  engine?: EngineWiki,
  powertrainLayout: PowertrainLayout = 'benzina',
): EngineLayout {
  if (vehicle?.engineLayout) return vehicle.engineLayout;
  if (powertrainLayout === 'elettrico' || engine?.fuelType === 'Elettrico') return 'EV';
  return 'L4';
}

export function buildEngineCadGlbPath(fileName: string): string {
  return `./models/engine-cad/${fileName}`;
}

const LAYOUT_CAD_SPECS: Record<
  EngineLayout,
  {
    localGlbFile: string;
    rotationEuler: [number, number, number];
    subtitle: string;
    sketchfabUid: string | null;
    sketchfabLabel: string;
    isArtecScan: boolean;
    artecSourceUrl?: string;
  }
> = {
  L3: {
    localGlbFile: 'l3.glb',
    rotationEuler: [0, 0, 0],
    subtitle: '3 Cilindri in Linea Automobilistico (L3) · CAD Draco',
    sketchfabUid: null,
    sketchfabLabel: 'Automobilistico L3 3 Cilindri CAD',
    isArtecScan: false,
  },
  L4: {
    localGlbFile: 'inline-4.glb',
    // Scansione Artec four-cylinder-engine.ply orientata in verticale: ruotata orizzontale naturale
    rotationEuler: [0, 0, Math.PI / 2],
    subtitle: '4 Cilindri in Linea (L4) · Scansione Artec 3D',
    sketchfabUid: '9ded1d8f996a4dcf9fe8faadb944f1ab',
    sketchfabLabel: 'Artec 3D Four-Cylinder Engine (L4)',
    isArtecScan: true,
    artecSourceUrl: 'https://www.artec3d.com/3d-models/four-cylinder-engine',
  },
  L5: {
    localGlbFile: 'l5.glb',
    rotationEuler: [0, 0, 0],
    subtitle: '5 Cilindri in Linea Automobilistico (L5) · CAD Draco',
    sketchfabUid: null,
    sketchfabLabel: 'Automobilistico L5 5 Cilindri CAD',
    isArtecScan: false,
  },
  L6: {
    localGlbFile: 'l6.glb',
    rotationEuler: [0, 0, 0],
    subtitle: '6 Cilindri in Linea Automobilistico (L6) · CAD Draco',
    sketchfabUid: null,
    sketchfabLabel: 'Automobilistico L6 6 Cilindri CAD',
    isArtecScan: false,
  },
  V6: {
    localGlbFile: 'v6.glb',
    rotationEuler: [0, 0, 0],
    subtitle: '6 Cilindri a V / VR6 (V6) · Scansione Artec 3D',
    sketchfabUid: '564ce1b7e819425e9c714aa0e1bf81aa',
    sketchfabLabel: 'Artec 3D V6 Car Engine Scan',
    isArtecScan: true,
    artecSourceUrl: 'https://www.artec3d.com/3d-models/car-engine',
  },
  V8: {
    localGlbFile: 'v8.glb',
    rotationEuler: [0, 0, 0],
    subtitle: '8 Cilindri a V Automobilistico (V8) · CAD Draco',
    sketchfabUid: null,
    sketchfabLabel: 'Automobilistico V8 CAD',
    isArtecScan: false,
  },
  V10: {
    localGlbFile: 'v10.glb',
    rotationEuler: [0, 0, 0],
    subtitle: '10 Cilindri a V Automobilistico (V10) · CAD Draco',
    sketchfabUid: null,
    sketchfabLabel: 'Automobilistico V10 CAD',
    isArtecScan: false,
  },
  V12: {
    localGlbFile: 'v12.glb',
    rotationEuler: [0, 0, 0],
    subtitle: '12 Cilindri a V Automobilistico (V12) · CAD Draco',
    sketchfabUid: null,
    sketchfabLabel: 'Automobilistico V12 CAD',
    isArtecScan: false,
  },
  W16: {
    localGlbFile: 'w16.glb',
    rotationEuler: [0, 0, 0],
    subtitle: '16 Cilindri a W Quad-Turbo (W16) · CAD Draco',
    sketchfabUid: null,
    sketchfabLabel: 'Automobilistico W16 CAD',
    isArtecScan: false,
  },
  Boxer4: {
    localGlbFile: 'boxer4.glb',
    rotationEuler: [0, 0, 0],
    subtitle: '4 Cilindri Contrapposti (Boxer4) · CAD Draco',
    sketchfabUid: null,
    sketchfabLabel: 'Automobilistico Boxer 4 CAD',
    isArtecScan: false,
  },
  Flat6: {
    localGlbFile: 'flat6.glb',
    rotationEuler: [0, 0, 0],
    subtitle: '6 Cilindri Contrapposti (Flat-6) · CAD Draco',
    sketchfabUid: null,
    sketchfabLabel: 'Automobilistico Flat-6 CAD',
    isArtecScan: false,
  },
  EV: {
    localGlbFile: 'ev.glb',
    rotationEuler: [0, 0, 0],
    subtitle: 'Unità Propulsiva Elettrica PMSM + Inverter · CAD Draco',
    sketchfabUid: null,
    sketchfabLabel: 'Automobilistico EV Drive Unit PMSM CAD',
    isArtecScan: false,
  },
};

export function resolveEngineCadAsset(
  partId: EnginePartId,
  powertrainLayout: PowertrainLayout,
  vehicle?: VehicleModel,
  engine?: EngineWiki,
): EngineCadAssetResolution {
  const layout = detectEngineCadArchitecture(vehicle, engine, powertrainLayout);
  const aspiration = vehicle?.aspiration ?? (powertrainLayout === 'elettrico' ? 'ev' : 'turbo');

  if (partId === 'block') {
    const spec = LAYOUT_CAD_SPECS[layout];
    return {
      id: `cad-${layout.toLowerCase()}`,
      layout,
      label: engine?.code ?? `Motore ${layout}`,
      subtitle: spec.subtitle,
      localGlbFile: spec.localGlbFile,
      rotationEuler: spec.rotationEuler,
      hasBundledLocalGlb: BUNDLED_ENGINE_CAD_GLBS.has(spec.localGlbFile),
      sketchfabUid: spec.sketchfabUid,
      sketchfabLabel: spec.sketchfabLabel,
      isArtecScan: spec.isArtecScan,
      artecSourceUrl: spec.artecSourceUrl,
    };
  }

  switch (partId) {
    case 'timing':
      return {
        id: 'cad-timing',
        layout,
        label:
          powertrainLayout === 'elettrico'
            ? 'Riduttore Monomarcia EV'
            : 'Distribuzione & Albero Motore',
        subtitle: 'Scansione laser 3D · Crankshaft HD',
        localGlbFile: 'timing.glb',
        rotationEuler: [0, 0, 0],
        hasBundledLocalGlb: BUNDLED_ENGINE_CAD_GLBS.has('timing.glb'),
        sketchfabUid: 'c8bb1447ccbb4311b2f098ae44d62a81',
        sketchfabLabel: 'Artec 3D Crankshaft HD Scan',
        isArtecScan: true,
        artecSourceUrl: 'https://www.artec3d.com/3d-models/crankshaft-hd',
      };
    case 'intake_maf':
      return {
        id: 'cad-intake-maf',
        layout,
        label:
          powertrainLayout === 'elettrico'
            ? 'Caricatore di Bordo (OBC)'
            : 'Collettore Aspirazione & MAF',
        subtitle: 'Scansione laser 3D · Collettore BMW',
        localGlbFile: powertrainLayout === 'elettrico' ? 'ev.glb' : 'intake-maf.glb',
        rotationEuler: [0, 0, 0],
        hasBundledLocalGlb: BUNDLED_ENGINE_CAD_GLBS.has(
          powertrainLayout === 'elettrico' ? 'ev.glb' : 'intake-maf.glb',
        ),
        sketchfabUid: powertrainLayout === 'elettrico' ? null : 'ff355d89ca1f48faabce3d67903da63c',
        sketchfabLabel: 'Artec 3D BMW Manifold Scan',
        isArtecScan: powertrainLayout !== 'elettrico',
        artecSourceUrl:
          powertrainLayout !== 'elettrico'
            ? 'https://www.artec3d.com/3d-models/bmw-manifold'
            : undefined,
      };
    case 'egr_downpipe':
      return {
        id: 'cad-egr-exhaust',
        layout,
        label:
          powertrainLayout === 'elettrico'
            ? 'Pacco Batterie HV & Convertitore DC-DC'
            : 'Collettore Scarico & EGR',
        subtitle:
          powertrainLayout === 'elettrico'
            ? 'Modulo Batteria HV / DC-DC · CAD Draco'
            : 'Scansione laser 3D · Collettore BMW',
        localGlbFile: powertrainLayout === 'elettrico' ? 'battery-12v.glb' : 'intake-maf.glb',
        rotationEuler: [0, Math.PI, 0],
        hasBundledLocalGlb: BUNDLED_ENGINE_CAD_GLBS.has(
          powertrainLayout === 'elettrico' ? 'battery-12v.glb' : 'intake-maf.glb',
        ),
        sketchfabUid: powertrainLayout === 'elettrico' ? null : 'ff355d89ca1f48faabce3d67903da63c',
        sketchfabLabel: 'Artec 3D Manifold CAD Scan',
        isArtecScan: powertrainLayout !== 'elettrico',
        artecSourceUrl:
          powertrainLayout !== 'elettrico'
            ? 'https://www.artec3d.com/3d-models/bmw-manifold'
            : undefined,
      };
    case 'coils':
      return {
        id: 'cad-injectors-coils',
        layout,
        label:
          powertrainLayout === 'elettrico'
            ? 'HVIL Alta Tensione & Busbar 400V'
            : powertrainLayout === 'diesel'
              ? 'Gruppo Iniezione / Pistone & Biella'
              : 'Gruppo Accensione / Pistone & Camera',
        subtitle:
          powertrainLayout === 'elettrico'
            ? 'Unità HVIL / Busbar 400V · CAD Draco'
            : 'Scansione laser 3D · Engine Piston',
        localGlbFile: powertrainLayout === 'elettrico' ? 'ev.glb' : 'injectors-coils.glb',
        rotationEuler: [0, 0, 0],
        hasBundledLocalGlb: BUNDLED_ENGINE_CAD_GLBS.has(
          powertrainLayout === 'elettrico' ? 'ev.glb' : 'injectors-coils.glb',
        ),
        sketchfabUid: powertrainLayout === 'elettrico' ? null : '632079106a194df9b07b2c5b9f89b9f2',
        sketchfabLabel: 'Artec 3D Engine Piston Scan',
        isArtecScan: powertrainLayout !== 'elettrico',
        artecSourceUrl:
          powertrainLayout !== 'elettrico'
            ? 'https://www.artec3d.com/3d-models/engine-piston'
            : undefined,
      };
    case 'turbo':
      if (aspiration === 'aspirato' && powertrainLayout !== 'ibrido') {
        return {
          id: 'cad-throttle-body',
          layout,
          label: 'Corpo Farfallato & Plenum Aspirazione',
          subtitle: 'Scansione laser 3D · Collettore Aspirazione',
          localGlbFile: 'intake-maf.glb',
          rotationEuler: [0, 0, 0],
          hasBundledLocalGlb: BUNDLED_ENGINE_CAD_GLBS.has('intake-maf.glb'),
          sketchfabUid: 'ff355d89ca1f48faabce3d67903da63c',
          sketchfabLabel: 'Artec 3D Intake Manifold Scan',
          isArtecScan: true,
          artecSourceUrl: 'https://www.artec3d.com/3d-models/bmw-manifold',
        };
      }
      if (aspiration === 'aspirato' && powertrainLayout === 'ibrido') {
        return {
          id: 'cad-bsg-hybrid',
          layout,
          label: 'Sistema BSG 12V / Unità Elettrica Ibrida',
          subtitle: 'Unità Elettrica Mild/Full Hybrid · CAD Draco',
          localGlbFile: 'ev.glb',
          rotationEuler: [0, 0, 0],
          hasBundledLocalGlb: BUNDLED_ENGINE_CAD_GLBS.has('ev.glb'),
          sketchfabUid: null,
          sketchfabLabel: 'Sistema BSG / Unità Elettrica CAD',
          isArtecScan: false,
        };
      }
      if (powertrainLayout === 'elettrico') {
        return {
          id: 'cad-ev-inverter',
          layout,
          label: 'Inverter SiC 400/800V',
          subtitle: 'Elettronica di Potenza EV · CAD Draco',
          localGlbFile: 'ev.glb',
          rotationEuler: [0, Math.PI / 2, 0],
          hasBundledLocalGlb: BUNDLED_ENGINE_CAD_GLBS.has('ev.glb'),
          sketchfabUid: null,
          sketchfabLabel: 'EV Inverter CAD',
          isArtecScan: false,
        };
      }
      return {
        id: 'cad-turbo',
        layout,
        label:
          aspiration === 'volumetrico'
            ? 'Compressore Volumetrico'
            : 'Turbocompressore VNT / Wastegate',
        subtitle: 'Turbocompressore Automobilistico · CAD Draco',
        localGlbFile: 'turbo.glb',
        rotationEuler: [0, 0, 0],
        hasBundledLocalGlb: BUNDLED_ENGINE_CAD_GLBS.has('turbo.glb'),
        sketchfabUid: null,
        sketchfabLabel: 'Turbocharger Automobilistico CAD',
        isArtecScan: false,
      };
    case 'intercooler':
      if (aspiration === 'aspirato' && powertrainLayout === 'ibrido') {
        return {
          id: 'cad-hybrid-lithium',
          layout,
          label: 'Batteria Ausiliaria Litio 12V / HV',
          subtitle: 'Modulo Batteria Litio Ibrida · CAD Draco',
          localGlbFile: 'battery-12v.glb',
          rotationEuler: [0, 0, 0],
          hasBundledLocalGlb: BUNDLED_ENGINE_CAD_GLBS.has('battery-12v.glb'),
          sketchfabUid: null,
          sketchfabLabel: 'Batteria Ausiliaria Litio CAD',
          isArtecScan: false,
        };
      }
      return {
        id: 'cad-intercooler',
        layout,
        label:
          powertrainLayout === 'elettrico'
            ? 'Sistema Raffreddamento & Pompa Calore'
            : aspiration === 'aspirato'
              ? 'Radiatore Acqua & Termostato'
              : 'Intercooler Aria-Aria',
        subtitle: 'Scambiatore Termico Automobilistico · CAD Draco',
        localGlbFile: 'intercooler.glb',
        rotationEuler: [0, 0, 0],
        hasBundledLocalGlb: BUNDLED_ENGINE_CAD_GLBS.has('intercooler.glb'),
        sketchfabUid: null,
        sketchfabLabel: 'Intercooler / Radiatore Automobilistico CAD',
        isArtecScan: false,
      };
    case 'battery':
      return {
        id: 'cad-battery',
        layout,
        label: 'Batteria 12V AGM & Cablaggio ECU',
        subtitle: 'Batteria Automobilistica 12V AGM · CAD Draco',
        localGlbFile: 'battery-12v.glb',
        rotationEuler: [0, 0, 0],
        hasBundledLocalGlb: BUNDLED_ENGINE_CAD_GLBS.has('battery-12v.glb'),
        sketchfabUid: null,
        sketchfabLabel: 'Batteria 12V AGM CAD',
        isArtecScan: false,
      };
  }
}
