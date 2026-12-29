import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  Calculator,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Cpu,
  Download,
  Eye,
  Flame,
  Loader2,
  Lock,
  LogIn,
  Pencil,
  Plus,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {
  DEFAULT_VISUAL_MODS,
  type GarageCar,
  type MaintenanceCategory,
  type MaintenanceLogEntry,
  type ModCategory,
  type RealModSpec,
  type VisualModsConfig,
} from '../../core/types';
import { getGarageAccessDecision } from '../../core/garageSync';
import { evaluateCategorizedMaintenance } from '../../core/maintenanceEngine';
import { getRecommendedModsForVehicle } from '../../core/modAdvisor';
import { computeLiveVehicleTelemetry } from '../../services/vehicleWikiApi';
import { CATALOG_BY_ID } from '../../data/catalog';
import { ENGINES_BY_ID } from '../../data/engines';
import { MODS_BY_ID } from '../../data/modsCatalog';
import { MAINTENANCE_CATEGORIES } from '../../data/maintenanceCatalog';
import { SketchfabViewer3D } from '../../components/three/SketchfabViewer3D';
import { DynoChart } from '../../components/DynoChart';
import { ItalyCostWidget } from '../../components/ItalyCostWidget';
import { VehiclePicker } from '../../components/VehiclePicker';
import { deriveVisualModsFromEntries } from '../../state/useCarFixStore';
import type { CloudSyncUiState } from '../../services/supabaseCommunity';

interface GarageViewProps {
  garageCars: GarageCar[];
  onAddCar: (payload: {
    vehicleId: string;
    nickname: string;
    customColorHex: string;
    currentKm: number;
    transmission: GarageCar['transmission'];
  }) => GarageCar;
  onUpdateCar: (carId: string, patch: Partial<GarageCar>) => void;
  onUpdateCarVisualMods: (carId: string, patch: Partial<VisualModsConfig>) => void;
  onRemoveCar: (carId: string) => void;
  onLogMaintenance: (
    carId: string,
    payload: Omit<MaintenanceLogEntry, 'id' | 'completedDate'>,
  ) => void;
  onUpdateMaintenanceLog: (
    carId: string,
    logId: string,
    patch: Partial<Pick<MaintenanceLogEntry, 'completedAtKm' | 'costEur'>>,
  ) => void;
  onRemoveMaintenanceLog: (carId: string, logId: string) => void;
  onAddMod: (
    carId: string,
    mod: {
      modSpecId?: string;
      category: ModCategory;
      title: string;
      notes: string;
      installedAtKm: number;
    },
  ) => void;
  onRemoveMod: (carId: string, modId: string) => void;
  onOpenInShowroom: (
    vehicleId: string,
    paintHex: string,
    visualPatch?: Partial<VisualModsConfig>,
    preferredMode?: 'sketchfab' | 'user_photo',
  ) => void;
  onOpenWiki: (engineId: string, vehicleId: string) => void;
  onOpenSimulator: (vehicleId: string) => void;
  onPublishToCommunity: (payload: {
    garageCar: GarageCar;
    authorHandle: string;
    title: string;
    summary: string;
    powerLabel: string;
  }) => void;
  onExportJson: () => string;
  onImportJson: (jsonText: string) => boolean;
  isAuthenticated: boolean;
  userHandle: string;
  cloudSyncState?: CloudSyncUiState;
  onSyncGarageCloud: () => void;
  onRequireAuth: (reason: string, afterAuth: () => void) => void;
}

const MOD_CATEGORIES: Array<{ value: ModCategory; label: string }> = [
  { value: 'stage', label: 'Mappa / Stage' },
  { value: 'exhaust', label: 'Scarico / Downpipe' },
  { value: 'suspension', label: 'Assetto / Coilover' },
  { value: 'intake', label: 'Aspirazione / Intercooler' },
  { value: 'brakes', label: 'Freni / Tubi treccia' },
  { value: 'aesthetic', label: 'Estetica / Cerchi' },
];

export function GarageView({
  garageCars,
  onAddCar,
  onUpdateCar,
  onUpdateCarVisualMods,
  onRemoveCar,
  onLogMaintenance,
  onUpdateMaintenanceLog,
  onRemoveMaintenanceLog,
  onAddMod,
  onRemoveMod,
  onOpenInShowroom,
  onOpenWiki,
  onOpenSimulator,
  onPublishToCommunity,
  onExportJson,
  onImportJson,
  isAuthenticated,
  userHandle,
  cloudSyncState = { status: 'idle' },
  onSyncGarageCloud,
  onRequireAuth,
}: GarageViewProps) {
  const [selectedVehicleId, setSelectedVehicleId] = useState('vw-golf-5-tdi-bkc');
  const [nickname, setNickname] = useState('');
  const [initialKm, setInitialKm] = useState(145000);
  const [transmission, setTransmission] = useState<'Manuale' | 'Automatico'>('Manuale');

  const [activeCarId, setActiveCarId] = useState<string | null>(garageCars[0]?.id ?? null);
  const [activeMaintCat, setActiveMaintCat] = useState<'ALL' | MaintenanceCategory>('ALL');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [costDraftEur, setCostDraftEur] = useState<Record<string, string>>({});
  const [kmDraftByTask, setKmDraftByTask] = useState<Record<string, string>>({});
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [editLogKm, setEditLogKm] = useState<string>('');
  const [editLogCost, setEditLogCost] = useState<string>('');

  const [selectedRealModId, setSelectedRealModId] = useState<string>('');
  const [modCategory, setModCategory] = useState<ModCategory>('exhaust');
  const [modTitle, setModTitle] = useState('');
  const [modNotes, setModNotes] = useState('');
  const [modKm, setModKm] = useState(145000);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const activeCar = useMemo(
    () => garageCars.find((c) => c.id === activeCarId) ?? garageCars[0] ?? null,
    [garageCars, activeCarId],
  );

  const activeCatalogModel = activeCar ? CATALOG_BY_ID[activeCar.vehicleId] : null;
  const activeEngine = activeCatalogModel ? ENGINES_BY_ID[activeCatalogModel.engineId] : null;

  const recommendedMods = useMemo(() => {
    if (!activeCatalogModel || !activeEngine) return [];
    return getRecommendedModsForVehicle(activeCatalogModel, activeEngine);
  }, [activeCatalogModel, activeEngine]);

  useEffect(() => {
    if (recommendedMods.length > 0) {
      setSelectedRealModId((prev) =>
        recommendedMods.some((r) => r.mod.id === prev) ? prev : recommendedMods[0].mod.id,
      );
    } else {
      setSelectedRealModId('');
    }
  }, [activeCar?.id, activeCatalogModel?.id, recommendedMods]);

  const selectedRealMod =
    recommendedMods.find((r) => r.mod.id === selectedRealModId)?.mod ??
    recommendedMods[0]?.mod ??
    null;

  const mergedVisualMods: VisualModsConfig = useMemo(() => {
    if (!activeCar) return { ...DEFAULT_VISUAL_MODS };
    const fromMods = deriveVisualModsFromEntries(activeCar.mods);
    return {
      ...DEFAULT_VISUAL_MODS,
      ...fromMods,
      ...(activeCar.visualMods ?? {}),
    };
  }, [activeCar]);

  const installedModSpecs = useMemo(() => {
    if (!activeCar) return [] as RealModSpec[];
    return activeCar.mods
      .map((m) => (m.modSpecId ? MODS_BY_ID[m.modSpecId] : undefined))
      .filter((x): x is RealModSpec => Boolean(x));
  }, [activeCar]);

  const liveTelemetry = useMemo(() => {
    if (!activeCatalogModel || !activeEngine) return null;
    return computeLiveVehicleTelemetry(
      activeCatalogModel,
      activeEngine,
      mergedVisualMods,
      installedModSpecs,
    );
  }, [activeCatalogModel, activeEngine, mergedVisualMods, installedModSpecs]);

  const maintenanceReport = useMemo(() => {
    if (!activeCar || !activeCatalogModel || !activeEngine) return null;
    return evaluateCategorizedMaintenance(
      activeCar.currentKm,
      activeCatalogModel,
      activeEngine,
      activeCar.transmission,
      activeCar.maintenanceLogs ?? [],
    );
  }, [activeCar, activeCatalogModel, activeEngine]);

  const handleCreateCar = () => {
    const model = CATALOG_BY_ID[selectedVehicleId];
    if (!model) return;
    const created = onAddCar({
      vehicleId: model.id,
      nickname: nickname.trim() || model.model,
      customColorHex: model.defaultColor,
      currentKm: Math.max(0, Number(initialKm) || 0),
      transmission,
    });
    setActiveCarId(created.id);
    setNickname('');
    setModKm(created.currentKm);
  };

  const handleDeleteCar = (carId: string) => {
    const remaining = garageCars.filter((c) => c.id !== carId);
    onRemoveCar(carId);
    if (activeCarId === carId) {
      setActiveCarId(remaining[0]?.id ?? null);
    }
  };

  const handleExport = () => {
    const json = onExportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `carfix-garage-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const ok = onImportJson(text);
    setImportNotice(ok ? 'Backup Garage importato!' : 'File JSON non valido.');
    window.setTimeout(() => setImportNotice(null), 3200);
  };

  const handleInstallRealMod = (mod: RealModSpec) => {
    if (!activeCar) return;
    onAddMod(activeCar.id, {
      modSpecId: mod.id,
      category: mod.category,
      title: mod.name,
      notes: `${mod.performanceImpact} | ${mod.estimatedCostEur}`,
      installedAtKm: activeCar.currentKm,
    });
    if (mod.visualPatch) {
      onUpdateCarVisualMods(activeCar.id, mod.visualPatch);
    }
  };

  const visibleMaintTasks = useMemo(() => {
    if (!maintenanceReport) return [];
    if (activeMaintCat === 'ALL') return maintenanceReport.allTasks;
    return maintenanceReport.categories.find((c) => c.category === activeMaintCat)?.tasks ?? [];
  }, [maintenanceReport, activeMaintCat]);

  const normalizedActiveTransmission: 'Manuale' | 'Automatico' =
    activeCar?.transmission === 'Manuale' ? 'Manuale' : 'Automatico';

  const garageAccess = getGarageAccessDecision(isAuthenticated);

  // STATO OSPITE: Garage protetto da Login (nessuna auto demo modificabile in locale)
  if (!garageAccess.allowed) {
    const unlockHighlights = [
      {
        icon: Car,
        title: 'Salva la tua auto reale',
        desc: 'Scegli una o più vetture tra le 135 configurazioni con VehiclePicker e km reali.',
      },
      {
        icon: ShieldCheck,
        title: 'Storico tagliandi & scadenze',
        desc: 'Monitoraggio predittivo su 7 categorie (distribuzione, cambio, freni, liquidi, revisione).',
      },
      {
        icon: Calculator,
        title: 'Costo Reale Italia',
        desc: 'Calcolo automatico di Bollo, Superbollo (>185 kW), carburante e lavori probabili sui tuoi km.',
      },
      {
        icon: Activity,
        title: 'Curva Dyno Stock vs Mod',
        desc: 'Grafico interattivo coppia e potenza ricalcolato in tempo reale con le modifiche installate.',
      },
      {
        icon: Sparkles,
        title: 'Mod Advisor su misura',
        desc: 'Solo upgrade compatibili col tuo motore, guadagni stimati +CV/+Nm e 0–100 km/h.',
      },
      {
        icon: Cloud,
        title: 'Cloud Sync UE & Backup JSON',
        desc: 'Sincronizzazione sicura su Supabase Francoforte (carfix_user_state) + esportazione JSON.',
      },
    ];

    return (
      <section
        data-garage-locked-gate="true"
        className="studio-grid min-h-screen bg-[#07070a] px-4 pb-20 pt-28 sm:px-6 sm:pt-32"
      >
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="glass-hud relative overflow-hidden rounded-3xl border border-cyan-400/25 p-6 text-center sm:p-10">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-500/10 px-3.5 py-1.5">
              <Lock className="h-3.5 w-3.5 text-amber-300" />
              <span className="font-mono-tech text-[10px] font-bold uppercase tracking-widest text-amber-200">
                Area Personale Protetta · Account Gratuito
              </span>
            </div>

            <h1 className="font-display mt-4 text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Il Mio Garage
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              Il tuo Garage personale salva auto reali, tagliandi, costi annui e modifiche sul tuo
              profilo sincronizzato in cloud (<strong className="text-white">Supabase UE</strong>).
              Accedi con Google, GitHub o Email per sbloccarlo subito — Showroom 3D, Simulator, VS,
              Wiki Motori ed Euro 0→7 restano sempre liberi da ospite.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                data-garage-unlock-btn="true"
                onClick={() =>
                  onRequireAuth(
                    'Accedi o registrati per sbloccare Il Mio Garage con salvataggio e Cloud Sync.',
                    () => onSyncGarageCloud(),
                  )
                }
                className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-3 text-sm font-bold text-black shadow-lg shadow-cyan-500/25 transition hover:brightness-110"
              >
                <LogIn className="h-4 w-4 shrink-0" />
                Accedi o Registrati per sbloccare il Garage
              </button>
            </div>
          </div>

          <div data-garage-unlock-highlights="true" className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {unlockHighlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="glass-hud rounded-2xl border border-white/10 p-4 text-left"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h2 className="font-heading mt-3 text-sm font-bold text-white">{item.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-[#07070a] px-4 pb-20 pt-28 sm:px-6 sm:pt-32">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header + Backup JSON (3 pulsanti compatti su una sola riga desktop) */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="min-w-0">
            <span className="font-mono-tech text-xs uppercase tracking-widest text-cyan-400">
              Garage Digitale 3D · Tagliandi 7 Categorie & Modifiche Su Misura
            </span>
            <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Il Mio Garage
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-zinc-400">
              Gestisci i tuoi veicoli in 3D, registra ogni intervento nei 7 impianti principali e
              installa modifiche reali consigliate con incremento stimato di CV, Nm e 0–100.
            </p>
          </div>

          <div className="flex w-full flex-col items-stretch gap-1.5 sm:w-auto sm:shrink-0 sm:items-end">
            <div
              data-garage-header-actions="true"
              className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-nowrap sm:items-center"
            >
              <button
                type="button"
                data-garage-sync-btn="true"
                data-sync-status={cloudSyncState.status}
                title={
                  cloudSyncState.status === 'error'
                    ? `${cloudSyncState.errorDetail || 'Errore sincronizzazione'} — Clicca per riprovare`
                    : isAuthenticated
                      ? 'Sincronizza Garage su Supabase UE'
                      : 'Accedi per sincronizzare il Garage in cloud'
                }
                disabled={cloudSyncState.status === 'syncing'}
                onClick={() => {
                  if (!isAuthenticated) {
                    onRequireAuth(
                      'Accedi per attivare il Cloud Sync del Garage su Supabase UE.',
                      onSyncGarageCloud,
                    );
                    return;
                  }
                  onSyncGarageCloud();
                }}
                className={`col-span-2 flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition disabled:cursor-wait disabled:opacity-80 sm:col-span-1 ${
                  cloudSyncState.status === 'error'
                    ? 'border-rose-400/55 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                    : cloudSyncState.status === 'syncing'
                      ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                      : isAuthenticated
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                        : 'border-cyan-400/35 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20'
                }`}
              >
                {cloudSyncState.status === 'error' ? (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                ) : cloudSyncState.status === 'syncing' ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-cyan-300" />
                ) : cloudSyncState.status === 'ok' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                ) : isAuthenticated ? (
                  <Cloud className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                ) : (
                  <Lock className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                )}
                {cloudSyncState.label ||
                  (isAuthenticated ? 'Sincronizza Cloud' : 'Cloud Sync Garage')}
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium whitespace-nowrap text-zinc-200 transition hover:bg-white/10"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                Esporta JSON
              </button>
              <label className="flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium whitespace-nowrap text-zinc-200 transition hover:bg-white/10">
                <Upload className="h-3.5 w-3.5 shrink-0" />
                Importa JSON
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </label>
            </div>
            {cloudSyncState.status === 'error' && (
              <p
                data-garage-sync-error="true"
                className="font-mono-tech text-[11px] text-amber-300 sm:text-right"
              >
                {cloudSyncState.errorDetail || 'Sincronizzazione fallita.'} · Clicca su{' '}
                <strong className="text-rose-200">Errore Sync</strong> per riprovare.
              </p>
            )}
          </div>
        </div>

        {importNotice && (
          <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-2.5 text-xs text-cyan-200">
            {importNotice}
          </div>
        )}

        {/* Form aggiunta veicolo con VehiclePicker 2-step (Brand -> Modello & Motore) */}
        <div data-tour="garage-add-car" className="glass-hud space-y-4 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-cyan-400" />
            <h2 className="font-heading text-sm font-semibold text-white">
              Aggiungi la tua auto al Garage Cloud
            </h2>
          </div>

          <VehiclePicker
            value={selectedVehicleId}
            onChange={setSelectedVehicleId}
            showGroupFilter
            showQuickSearch
            idPrefix="garage-add"
          />

          <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-3 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <label className="font-mono-tech mb-1 block text-[10px] uppercase text-zinc-400">
                Soprannome Build
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Es. La Mia Golfina"
                className="w-full rounded-xl border border-white/10 bg-[#0d0d12] px-3 py-2.5 text-base text-white placeholder:text-zinc-600 focus:border-cyan-400 focus:outline-none sm:text-xs"
              />
            </div>

            <div className="sm:col-span-5">
              <label className="font-mono-tech mb-1 block text-[10px] uppercase text-zinc-400">
                KM Attuali / Cambio
              </label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={initialKm}
                  onChange={(e) => setInitialKm(Number(e.target.value))}
                  className="font-mono-tech w-32 min-w-0 rounded-xl border border-white/10 bg-[#0d0d12] px-2.5 py-2.5 text-base text-white focus:border-cyan-400 focus:outline-none sm:text-xs"
                />
                <select
                  aria-label="Tipo di cambio"
                  value={transmission}
                  onChange={(e) => setTransmission(e.target.value as 'Manuale' | 'Automatico')}
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0d0d12] px-2.5 py-2.5 text-base text-white focus:border-cyan-400 focus:outline-none sm:text-xs"
                >
                  <option value="Manuale">Manuale</option>
                  <option value="Automatico">Automatico</option>
                </select>
              </div>
            </div>

            <div className="flex items-end sm:col-span-2">
              <button
                type="button"
                onClick={handleCreateCar}
                className="h-[42px] w-full cursor-pointer rounded-xl bg-cyan-400 text-xs font-bold text-black transition hover:bg-cyan-300"
              >
                + Aggiungi Auto
              </button>
            </div>
          </div>
        </div>

        {/* Empty Garage State (utente autenticato) */}
        {garageCars.length === 0 ? (
          <div className="glass-hud rounded-3xl p-8 text-center sm:p-10">
            <Car className="mx-auto h-10 w-10 text-cyan-400/80" />
            <h3 className="font-heading mt-3 text-xl font-bold text-white">
              Il tuo Garage personale è vuoto
            </h3>
            <p className="mx-auto mt-1 max-w-lg text-sm text-zinc-400">
              Scegli la tua prima auto dal selettore <strong className="text-white">VehiclePicker</strong>{' '}
              qui sopra (oppure clicca <em>+ Salva nel Garage</em> dallo Showroom 3D) per attivare
              tagliandi a 7 categorie, Costo Reale Italia, Curva Dyno e Mod Advisor.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* RIGA SUPERIORE: Lista Auto (sx) + Modello 3D Reale (dx) */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-4">
                {garageCars.map((car) => {
                  const model = CATALOG_BY_ID[car.vehicleId];
                  const eng = model ? ENGINES_BY_ID[model.engineId] : null;
                  const report =
                    model && eng
                      ? evaluateCategorizedMaintenance(
                          car.currentKm,
                          model,
                          eng,
                          car.transmission,
                          car.maintenanceLogs ?? [],
                        )
                      : null;
                  const isSelected = activeCar?.id === car.id;

                  return (
                    <div
                      key={car.id}
                      onClick={() => {
                        setActiveCarId(car.id);
                        setModKm(car.currentKm);
                      }}
                      className={`w-full cursor-pointer rounded-2xl border p-4 text-left transition ${
                        isSelected
                          ? 'border-cyan-400 bg-cyan-500/10'
                          : 'border-white/10 bg-zinc-950/80 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono-tech text-[10px] uppercase tracking-wider text-zinc-400">
                            {model?.brand} · {eng?.fuelType} ·{' '}
                            {car.transmission === 'Manuale' ? 'Manuale' : 'Automatico'}
                          </span>
                          <h3 className="font-heading text-base font-bold text-white">
                            {car.nickname}
                          </h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white/30"
                            style={{ backgroundColor: car.customColorHex }}
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCar(car.id);
                            }}
                            title="Rimuovi auto dal Garage"
                            className="cursor-pointer rounded-lg border border-rose-500/35 bg-rose-500/10 p-1.5 text-rose-300 transition hover:bg-rose-500/25"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between text-xs">
                        <span className="font-mono-tech text-zinc-300">
                          {car.currentKm.toLocaleString('it-IT')} km · {car.mods.length} mods
                        </span>
                        {report && (
                          <span
                            className={`font-mono-tech rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              report.totalOverdue > 0
                                ? 'bg-rose-500/20 text-rose-300'
                                : report.totalUpcoming > 0
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            Salute {report.overallHealthPct}%
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {activeCar && activeCatalogModel && (
                <div className="glass-hud relative h-[280px] overflow-hidden rounded-3xl sm:h-[340px] lg:col-span-8 lg:h-[420px]">
                  <SketchfabViewer3D
                    vehicle={activeCatalogModel}
                    paintHex={activeCatalogModel.defaultColor}
                    paintAppliedNonce={0}
                    visualMods={mergedVisualMods}
                    compact
                    onOpenSimulator={onOpenSimulator}
                  />
                </div>
              )}
            </div>

            {/* RIGA INFERIORE A TUTTA LARGHEZZA (100% max-w-7xl) */}
            {activeCar && activeCatalogModel && activeEngine && maintenanceReport && liveTelemetry && (
              <div className="w-full space-y-6">
                {/* 1. PROFILO VEICOLO, TELEMETRIA POTENZA MODIFICATA & KM */}
                <div className="glass-hud rounded-2xl p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="font-mono-tech text-xs text-cyan-300">
                        {activeCatalogModel.brand} {activeCatalogModel.model} · {activeEngine.fuelType}
                      </span>
                      <h2 className="font-display mt-1 text-2xl font-bold text-white">
                        {activeCar.nickname}
                      </h2>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenInShowroom(
                            activeCar.vehicleId,
                            activeCar.customColorHex,
                            mergedVisualMods,
                            'sketchfab',
                          )
                        }
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-black hover:bg-zinc-200"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Apri in Showroom
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenSimulator(activeCar.vehicleId)}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
                      >
                        <Cpu className="h-3.5 w-3.5" />
                        Vano Motore 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenWiki(activeEngine.id, activeCar.vehicleId)}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
                      >
                        <Flame className="h-3.5 w-3.5 text-amber-400" />
                        Wiki & Codici
                      </button>
                      <button
                        type="button"
                        data-tour="garage-publish"
                        onClick={() => {
                          const publishPayload = {
                            garageCar: activeCar,
                            authorHandle: userHandle || '@io_carfix',
                            title: `${activeCatalogModel.brand} ${activeCar.nickname}`,
                            summary: `${activeEngine.code} con ${activeCar.currentKm.toLocaleString('it-IT')} km · Potenza stimata ${liveTelemetry.liveHp} CV / ${liveTelemetry.liveNm} Nm.`,
                            powerLabel: `${liveTelemetry.liveHp} CV`,
                          };
                          if (!isAuthenticated) {
                            onRequireAuth(
                              'Accedi per pubblicare la tua build nella Community reale di CarFix.',
                              () => onPublishToCommunity(publishPayload),
                            );
                            return;
                          }
                          onPublishToCommunity(publishPayload);
                          setPublishNotice('Build pubblicata nel feed Community!');
                          window.setTimeout(() => setPublishNotice(null), 3200);
                        }}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
                      >
                        {isAuthenticated ? (
                          <Share2 className="h-3.5 w-3.5" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" />
                        )}
                        Pubblica Build
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCar(activeCar.id)}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Rimuovi dal Garage
                      </button>
                    </div>
                  </div>

                  {publishNotice && (
                    <div className="mt-3 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">
                      {publishNotice}
                    </div>
                  )}

                  <div className="mt-4 grid grid-cols-1 gap-4 border-t border-white/10 pt-4 sm:grid-cols-12">
                    <div className="flex flex-wrap items-end gap-3 sm:col-span-5">
                      <div>
                        <label className="font-mono-tech mb-1 block text-[10px] uppercase text-zinc-400">
                          Chilometraggio attuale
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            step={1000}
                            value={activeCar.currentKm}
                            onChange={(e) =>
                              onUpdateCar(activeCar.id, {
                                currentKm: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="font-mono-tech w-36 rounded-xl border border-white/15 bg-black/70 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                          />
                          <span className="font-mono-tech text-xs text-zinc-400">km</span>
                        </div>
                      </div>

                      <div>
                        <label className="font-mono-tech mb-1 block text-[10px] uppercase text-zinc-400">
                          Cambio
                        </label>
                        <select
                          aria-label="Cambio veicolo"
                          value={normalizedActiveTransmission}
                          onChange={(e) =>
                            onUpdateCar(activeCar.id, {
                              transmission: e.target.value as 'Manuale' | 'Automatico',
                            })
                          }
                          className="rounded-xl border border-white/15 bg-black/70 px-3 py-2 text-xs font-semibold text-white focus:border-cyan-400 focus:outline-none"
                        >
                          <option value="Manuale">Manuale</option>
                          <option value="Automatico">Automatico</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 sm:col-span-7">
                      <div className="rounded-xl border border-white/10 bg-black/50 p-3">
                        <span className="font-mono-tech text-[9px] uppercase text-zinc-400">
                          Potenza Build
                        </span>
                        <p className="font-mono-tech text-base font-bold text-white">
                          {liveTelemetry.liveHp} CV{' '}
                          {liveTelemetry.hpDelta > 0 && (
                            <span className="text-xs text-emerald-400">
                              (+{liveTelemetry.hpDelta})
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-black/50 p-3">
                        <span className="font-mono-tech text-[9px] uppercase text-zinc-400">
                          Coppia Stimata
                        </span>
                        <p className="font-mono-tech text-base font-bold text-white">
                          {liveTelemetry.liveNm} Nm
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-black/50 p-3">
                        <span className="font-mono-tech text-[9px] uppercase text-zinc-400">
                          0–100 km/h
                        </span>
                        <p className="font-mono-tech text-base font-bold text-cyan-300">
                          {liveTelemetry.live0To100}s
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 1B. BANCO PROVA DINAMICO (STOCK VS MOD) + COSTO REALE ITALIA */}
                <div data-tour="garage-dyno-mods" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  <div className="lg:col-span-6">
                    <DynoChart
                      vehicle={activeCatalogModel}
                      engine={activeEngine}
                      liveHp={liveTelemetry.liveHp}
                      liveNm={liveTelemetry.liveNm}
                    />
                  </div>
                  <div className="lg:col-span-6">
                    <ItalyCostWidget
                      vehicle={activeCatalogModel}
                      engine={activeEngine}
                      currentKm={activeCar.currentKm}
                    />
                  </div>
                </div>

                {/* 2. PIANO MANUTENZIONE COMPLETO A TUTTA LARGHEZZA */}
                <div data-tour="garage-maintenance" className="glass-hud rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-heading flex items-center gap-2 text-lg font-bold text-white">
                        <ShieldCheck className="h-5 w-5 text-emerald-400" />
                        Piano Manutenzione Completo (7 Categorie)
                      </h3>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        Salute globale{' '}
                        <span className="font-mono-tech font-bold text-white">
                          {maintenanceReport.overallHealthPct}%
                        </span>{' '}
                        · {maintenanceReport.totalOverdue} scadute · {maintenanceReport.totalUpcoming}{' '}
                        imminenti · Spesa registrata:{' '}
                        <span className="font-mono-tech text-cyan-300">
                          {maintenanceReport.totalSpentEur.toLocaleString('it-IT')} €
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveMaintCat('ALL')}
                      className={`font-mono-tech cursor-pointer rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition ${
                        activeMaintCat === 'ALL'
                          ? 'border-cyan-400 bg-cyan-400 text-black'
                          : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      Tutte ({maintenanceReport.allTasks.length})
                    </button>
                    {maintenanceReport.categories.map((cat) => (
                      <button
                        key={cat.category}
                        type="button"
                        onClick={() => setActiveMaintCat(cat.category)}
                        className={`font-mono-tech flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] transition ${
                          activeMaintCat === cat.category
                            ? 'border-cyan-400 bg-cyan-500/20 text-white'
                            : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        <span>{cat.shortLabel}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.2 text-[9px] font-bold ${
                            cat.overdueCount > 0
                              ? 'bg-rose-500/30 text-rose-200'
                              : cat.upcomingCount > 0
                                ? 'bg-amber-500/30 text-amber-200'
                                : 'bg-emerald-500/25 text-emerald-200'
                          }`}
                        >
                          {cat.healthPct}%
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
                    {visibleMaintTasks.map((ev) => {
                      const isExpanded = expandedTaskId === ev.task.id;
                      const catMeta = MAINTENANCE_CATEGORIES.find((c) => c.id === ev.task.category);
                      return (
                        <div
                          key={ev.task.id}
                          className={`rounded-xl border transition ${
                            ev.status === 'overdue'
                              ? 'border-rose-500/35 bg-rose-500/5'
                              : ev.status === 'upcoming'
                                ? 'border-amber-500/35 bg-amber-500/5'
                                : 'border-white/10 bg-black/45'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 p-3">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedTaskId((cur) => (cur === ev.task.id ? null : ev.task.id))
                              }
                              className="flex flex-1 cursor-pointer items-center gap-2.5 text-left"
                            >
                              {ev.status === 'overdue' ? (
                                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                              ) : ev.status === 'upcoming' ? (
                                <Clock className="h-4 w-4 shrink-0 text-amber-400" />
                              ) : (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                              )}
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs font-bold text-white">
                                    {ev.task.title}
                                  </span>
                                  <span className="font-mono-tech rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-zinc-300">
                                    {catMeta?.shortLabel}
                                  </span>
                                </div>
                                <p className="font-mono-tech mt-0.5 text-[10px] text-zinc-400">
                                  Ogni {ev.task.intervalKm.toLocaleString('it-IT')} km ·{' '}
                                  {ev.lastCompleted && (
                                    <span className="text-zinc-200">
                                      Ultimo: {ev.lastCompleted.completedAtKm.toLocaleString('it-IT')} km ·{' '}
                                    </span>
                                  )}
                                  {ev.remainingKm <= 0 ? (
                                    <span className="text-rose-300">
                                      Scaduto da {Math.abs(ev.remainingKm).toLocaleString('it-IT')} km
                                    </span>
                                  ) : (
                                    <span className="text-emerald-300">
                                      Tra {ev.remainingKm.toLocaleString('it-IT')} km (a{' '}
                                      {ev.nextDueKm.toLocaleString('it-IT')} km)
                                    </span>
                                  )}
                                </p>
                              </div>
                            </button>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <input
                                type="number"
                                min={0}
                                step={500}
                                aria-label={`Chilometri intervento ${ev.task.title}`}
                                title="Chilometri a cui è stato eseguito l'intervento"
                                data-maint-km-input={ev.task.id}
                                value={kmDraftByTask[ev.task.id] ?? String(activeCar.currentKm)}
                                onChange={(e) =>
                                  setKmDraftByTask((prev) => ({
                                    ...prev,
                                    [ev.task.id]: e.target.value,
                                  }))
                                }
                                className="font-mono-tech w-24 rounded-lg border border-cyan-400/30 bg-black/70 px-2 py-1 text-base text-white focus:border-cyan-400 focus:outline-none sm:text-[11px]"
                              />
                              <span className="font-mono-tech text-[10px] text-zinc-400">km</span>
                              <input
                                type="number"
                                min={0}
                                placeholder="€"
                                aria-label={`Costo in euro ${ev.task.title}`}
                                value={costDraftEur[ev.task.id] ?? ''}
                                onChange={(e) =>
                                  setCostDraftEur((prev) => ({
                                    ...prev,
                                    [ev.task.id]: e.target.value,
                                  }))
                                }
                                className="font-mono-tech w-16 rounded-lg border border-white/15 bg-black/70 px-2 py-1 text-base text-white focus:border-cyan-400 focus:outline-none sm:text-[11px]"
                              />
                              <button
                                type="button"
                                data-maint-log-btn={ev.task.id}
                                onClick={() => {
                                  const rawCost = Number(costDraftEur[ev.task.id]);
                                  const rawKmStr = kmDraftByTask[ev.task.id];
                                  const parsedKm =
                                    rawKmStr !== undefined && rawKmStr.trim() !== ''
                                      ? Math.max(0, Number(rawKmStr) || 0)
                                      : activeCar.currentKm;
                                  onLogMaintenance(activeCar.id, {
                                    taskId: ev.task.id,
                                    taskTitle: ev.task.title,
                                    completedAtKm: parsedKm,
                                    costEur:
                                      Number.isFinite(rawCost) && rawCost > 0 ? rawCost : undefined,
                                  });
                                  setCostDraftEur((prev) => ({ ...prev, [ev.task.id]: '' }));
                                  setKmDraftByTask((prev) => {
                                    const copy = { ...prev };
                                    delete copy[ev.task.id];
                                    return copy;
                                  });
                                }}
                                className="cursor-pointer rounded-lg bg-emerald-400 px-2.5 py-1.5 text-[10px] font-bold text-black hover:bg-emerald-300"
                              >
                                Segna Fatto
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="space-y-1.5 border-t border-white/10 px-3 pb-3 pt-2.5 text-xs text-zinc-300">
                              <p>
                                <strong className="text-white">Cos’è:</strong> {ev.task.whatItIs}
                              </p>
                              <p>
                                <strong className="text-amber-300">Sintomi:</strong> {ev.task.symptoms}
                              </p>
                              <p>
                                <strong className="text-rose-300">Se ignori:</strong> {ev.task.ifIgnored}
                              </p>
                              <p>
                                <strong className="text-cyan-300">Consiglio & Costo:</strong>{' '}
                                {ev.task.preventionTip} ({ev.task.estimatedCostEur})
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {(activeCar.maintenanceLogs ?? []).length > 0 && (
                    <div className="border-t border-white/10 pt-3">
                      <p className="font-mono-tech mb-2 text-[10px] uppercase text-zinc-400">
                        Storico Interventi Registrati ({activeCar.maintenanceLogs!.length})
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {activeCar.maintenanceLogs!.map((log) => {
                          const isEditing = editingLogId === log.id;
                          return (
                            <div
                              key={log.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs"
                            >
                              {isEditing ? (
                                <div className="flex flex-1 flex-wrap items-center gap-1.5">
                                  <span className="w-full text-[11px] font-bold text-emerald-300">
                                    {log.taskTitle}
                                  </span>
                                  <input
                                    type="number"
                                    min={0}
                                    step={500}
                                    aria-label="Modifica km intervento"
                                    value={editLogKm}
                                    onChange={(e) => setEditLogKm(e.target.value)}
                                    className="font-mono-tech w-24 rounded border border-cyan-400/40 bg-black px-2 py-1 text-base text-white sm:text-[11px]"
                                  />
                                  <span className="font-mono-tech text-[10px] text-zinc-400">km</span>
                                  <input
                                    type="number"
                                    min={0}
                                    placeholder="€"
                                    aria-label="Modifica costo euro"
                                    value={editLogCost}
                                    onChange={(e) => setEditLogCost(e.target.value)}
                                    className="font-mono-tech w-16 rounded border border-white/20 bg-black px-2 py-1 text-base text-white sm:text-[11px]"
                                  />
                                  <button
                                    type="button"
                                    aria-label="Salva modifica intervento"
                                    onClick={() => {
                                      const parsedKm = Math.max(0, Number(editLogKm) || 0);
                                      const parsedCost = Number(editLogCost);
                                      onUpdateMaintenanceLog(activeCar.id, log.id, {
                                        completedAtKm: parsedKm,
                                        costEur:
                                          editLogCost.trim() !== '' &&
                                          Number.isFinite(parsedCost) &&
                                          parsedCost >= 0
                                            ? parsedCost
                                            : undefined,
                                      });
                                      setEditingLogId(null);
                                    }}
                                    className="cursor-pointer rounded bg-emerald-400 p-1 text-black hover:bg-emerald-300"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Annulla modifica intervento"
                                    onClick={() => setEditingLogId(null)}
                                    className="cursor-pointer rounded border border-white/15 p-1 text-zinc-300 hover:text-white"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <span className="text-zinc-200">
                                    <strong className="text-emerald-300">{log.taskTitle}</strong> · a{' '}
                                    {log.completedAtKm.toLocaleString('it-IT')} km ({log.completedDate})
                                    {typeof log.costEur === 'number' ? ` · ${log.costEur} €` : ''}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      title="Modifica km o costo"
                                      aria-label={`Modifica intervento ${log.taskTitle}`}
                                      onClick={() => {
                                        setEditingLogId(log.id);
                                        setEditLogKm(String(log.completedAtKm));
                                        setEditLogCost(
                                          typeof log.costEur === 'number' ? String(log.costEur) : '',
                                        );
                                      }}
                                      className="cursor-pointer p-1 text-zinc-400 hover:text-cyan-300"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      title="Elimina intervento"
                                      aria-label={`Elimina intervento ${log.taskTitle}`}
                                      onClick={() => onRemoveMaintenanceLog(activeCar.id, log.id)}
                                      className="cursor-pointer p-1 text-zinc-500 hover:text-rose-400"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. CONSIGLI MODS REALI SU MISURA A TUTTA LARGHEZZA */}
                <div className="glass-hud rounded-2xl p-5 sm:p-6 space-y-4">
                  <div>
                    <h3 className="font-heading flex items-center gap-2 text-lg font-bold text-white">
                      <Wrench className="h-5 w-5 text-cyan-400" />
                      Modifiche Reali Consigliate per {activeCatalogModel.brand}{' '}
                      {activeCatalogModel.model}
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      Filtrate in tempo reale per motore{' '}
                      <span className="text-cyan-300">{activeEngine.code}</span> ({activeEngine.fuelType}) con
                      stima di +CV, +Nm, impatto affidabilità e legalità.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {recommendedMods.slice(0, 6).map((rec) => {
                      const alreadyInstalled = activeCar.mods.some(
                        (m) => m.modSpecId === rec.mod.id,
                      );
                      return (
                        <div
                          key={rec.mod.id}
                          className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                            rec.isTopPick
                              ? 'border-cyan-400/35 bg-cyan-500/5'
                              : 'border-white/10 bg-black/45'
                          }`}
                        >
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="font-mono-tech rounded-full bg-cyan-400/15 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                                Match {rec.matchScore}%
                              </span>
                              <span className="font-mono-tech text-[10px] font-bold text-emerald-300">
                                {rec.estimatedHpGainAvg > 0
                                  ? `+${rec.mod.hpGainMin}–${rec.mod.hpGainMax} CV · +${rec.mod.nmGainMin}–${rec.mod.nmGainMax} Nm`
                                  : 'Handling / Affidabilità / Look'}
                              </span>
                            </div>
                            <h4 className="mt-2 text-sm font-bold text-white">{rec.mod.name}</h4>
                            <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                              {rec.tailoredReason}
                            </p>
                            {rec.safetyNote && (
                              <p className="mt-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2 py-1 text-[11px] text-amber-200">
                                {rec.safetyNote}
                              </p>
                            )}
                            <p className="mt-1.5 text-[10px] text-zinc-400">
                              {rec.mod.legalityItaly}
                            </p>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                            <span className="font-mono-tech text-[10px] text-zinc-400">
                              {rec.mod.estimatedCostEur}
                            </span>
                            <button
                              type="button"
                              disabled={alreadyInstalled}
                              onClick={() => handleInstallRealMod(rec.mod)}
                              className={`cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                                alreadyInstalled
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-cyan-400 text-black hover:bg-cyan-300'
                              }`}
                            >
                              {alreadyInstalled ? 'Installata ✓' : '+ Installa Mod'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 gap-4 border-t border-white/10 pt-4 lg:grid-cols-2">
                    <div className="space-y-2 rounded-xl border border-white/10 bg-black/50 p-3.5">
                      <p className="font-mono-tech text-[10px] uppercase text-cyan-300">
                        Selettore Rapido Compatibile ({activeCatalogModel.brand} {activeCatalogModel.model})
                      </p>
                      {selectedRealMod ? (
                        <>
                          <select
                            aria-label="Selettore mod compatibili"
                            value={selectedRealModId}
                            onChange={(e) => setSelectedRealModId(e.target.value)}
                            className="w-full rounded-xl border border-white/15 bg-[#0d0d12] px-3 py-2 text-xs text-white"
                          >
                            {recommendedMods.map((rec) => (
                              <option key={rec.mod.id} value={rec.mod.id}>
                                {rec.mod.name}{' '}
                                {rec.estimatedHpGainAvg > 0
                                  ? `(+${rec.mod.hpGainMin}-${rec.mod.hpGainMax} CV)`
                                  : '(Handling/Look)'}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleInstallRealMod(selectedRealMod)}
                            className="w-full cursor-pointer rounded-xl bg-white/15 py-2 text-xs font-bold text-white hover:bg-white/25"
                          >
                            Installa “{selectedRealMod.name.split('(')[0].trim()}”
                          </button>
                        </>
                      ) : (
                        <p className="text-xs text-zinc-400">
                          Nessuna mod specifica in catalogo per questa configurazione.
                        </p>
                      )}

                      <p className="font-mono-tech pt-2 text-[10px] uppercase text-zinc-400">
                        Oppure aggiungi mod personalizzata
                      </p>
                      <div className="flex gap-2">
                        <select
                          value={modCategory}
                          onChange={(e) => setModCategory(e.target.value as ModCategory)}
                          className="rounded-xl border border-white/15 bg-[#0d0d12] px-2 py-2 text-xs text-white"
                        >
                          {MOD_CATEGORIES.map((c) => (
                            <option key={c.value} value={c.value}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={0}
                          value={modKm}
                          onChange={(e) => setModKm(Number(e.target.value))}
                          className="font-mono-tech w-24 rounded-xl border border-white/15 bg-[#0d0d12] px-2 py-2 text-xs text-white"
                        />
                      </div>
                      <input
                        type="text"
                        value={modTitle}
                        onChange={(e) => setModTitle(e.target.value)}
                        placeholder="Es. Downpipe 200 celle + Stage 1"
                        className="w-full rounded-xl border border-white/15 bg-[#0d0d12] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={modNotes}
                        onChange={(e) => setModNotes(e.target.value)}
                        placeholder="Dettagli officina / pressione turbo"
                        className="w-full rounded-xl border border-white/15 bg-[#0d0d12] px-3 py-2 text-xs text-white"
                      />
                      <button
                        type="button"
                        data-tour="garage-publish"
                        onClick={() => {
                          if (!modTitle.trim()) return;
                          onAddMod(activeCar.id, {
                            category: modCategory,
                            title: modTitle.trim(),
                            notes: modNotes.trim(),
                            installedAtKm: Number(modKm) || activeCar.currentKm,
                          });
                          setModTitle('');
                          setModNotes('');
                        }}
                        className="w-full cursor-pointer rounded-xl bg-cyan-400 py-2 text-xs font-bold text-black hover:bg-cyan-300"
                      >
                        + Registra Mod Libera
                      </button>
                    </div>

                    <div className="space-y-2">
                      <p className="font-mono-tech text-[10px] uppercase text-zinc-400">
                        Modifiche attive su questa build ({activeCar.mods.length})
                      </p>
                      {activeCar.mods.length === 0 ? (
                        <p className="text-xs text-zinc-500">
                          Nessuna mod ancora installata. Scegli una modifica consigliata qui sopra
                          per vedere aggiornarsi CV, coppia e 0–100 in tempo reale!
                        </p>
                      ) : (
                        activeCar.mods.map((mod) => (
                          <div
                            key={mod.id}
                            className="flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-black/50 p-3 text-xs"
                          >
                            <div>
                              <span className="font-mono-tech text-[10px] uppercase text-cyan-300">
                                {mod.category} · {mod.installedAtKm.toLocaleString('it-IT')} km
                              </span>
                              <p className="font-semibold text-white">{mod.title}</p>
                              {mod.notes && (
                                <p className="mt-0.5 text-[11px] text-zinc-400">{mod.notes}</p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveMod(activeCar.id, mod.id)}
                              className="cursor-pointer p-1 text-zinc-500 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
