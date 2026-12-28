import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import type { AppRoute, CommunityBuild, EuroClass, VisualModsConfig } from './core/types';
import { mergeGarageCars } from './core/garageSync';
import { CATALOG_BY_ID } from './data/catalog';
import { ENGINES_BY_ID } from './data/engines';
import { useCarFixStore } from './state/useCarFixStore';
import { useAuthStore } from './state/useAuthStore';
import {
  fetchCloudCommunityBuilds,
  fetchCloudUserGarageDetailed,
  insertCloudComment,
  publishCloudCommunityBuild,
  saveCloudUserGarage,
  toggleCloudVote,
  type CloudSyncUiState,
} from './services/supabaseCommunity';
import { CinematicGolfIntro } from './components/CinematicGolfIntro';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { GuidedTour } from './components/GuidedTour';
import { LegalFooter } from './components/LegalFooter';
import { ShowroomView } from './features/showroom/ShowroomView';
import { CompareVsView } from './features/compare/CompareVsView';
import { GarageView } from './features/garage/GarageView';
import { SimulatorView } from './features/simulator/SimulatorView';
import { WikiView } from './features/wiki/WikiView';
import { EuroGuideView } from './features/euro/EuroGuideView';
import { CommunityView } from './features/community/CommunityView';

const VALID_ROUTES = new Set<AppRoute>([
  'showroom',
  'compare',
  'garage',
  'simulator',
  'wiki',
  'euro',
  'community',
]);

function parseHashRoute(): AppRoute {
  const clean = window.location.hash.replace('#', '').trim() as AppRoute;
  return VALID_ROUTES.has(clean) ? clean : 'showroom';
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hasIntroAlreadyPlayed(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean((window as unknown as { __carfixIntroPlayed?: boolean }).__carfixIntroPlayed);
}

function markIntroPlayed(): void {
  if (typeof window !== 'undefined') {
    (window as unknown as { __carfixIntroPlayed?: boolean }).__carfixIntroPlayed = true;
    window.dispatchEvent(new CustomEvent('carfix:intro-done'));
  }
}

export function App() {
  const [showIntro, setShowIntro] = useState(
    () => !prefersReducedMotion() && !hasIntroAlreadyPlayed(),
  );
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [wikiFocus, setWikiFocus] = useState<{
    engineId: string | null;
    vehicleId: string | null;
  }>({ engineId: null, vehicleId: null });
  const [focusedEuro, setFocusedEuro] = useState<EuroClass | null>(null);
  const [simulatorVehicleId, setSimulatorVehicleId] = useState<string | null>(null);
  const [compareVehicleAId, setCompareVehicleAId] = useState<string | null>(null);
  const [tourRestartNonce, setTourRestartNonce] = useState(0);
  const [sectionTourNonce, setSectionTourNonce] = useState(0);

  // Auth & Modal state
  const auth = useAuthStore();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | null>(null);
  const pendingActionRef = useRef<(() => void) | null>(null);

  // Cloud Community & Garage Sync state
  const [cloudBuilds, setCloudBuilds] = useState<CommunityBuild[]>([]);
  const [cloudSyncState, setCloudSyncState] = useState<CloudSyncUiState>({ status: 'idle' });

  const {
    garageCars,
    communityBuilds,
    showroomState,
    applyShowroomVehicle,
    addCarToGarage,
    updateGarageCar,
    updateGarageCarVisualMods,
    removeGarageCar,
    logGarageMaintenance,
    updateGarageMaintenanceLog,
    removeGarageMaintenanceLog,
    addModToGarageCar,
    removeModFromGarageCar,
    toggleUpvoteBuild,
    addCommentToBuild,
    publishGarageBuild,
    exportGarageBackupJson,
    importGarageBackupJson,
  } = useCarFixStore();

  // Se l'intro viene saltata subito (reduced-motion), segnala comunque intro-done per il GuidedTour
  useEffect(() => {
    if (!showIntro) {
      markIntroPlayed();
    }
  }, [showIntro]);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Carica build reali da Supabase (quando configurato) e le unisce alle 6 build curate
  const refreshCloudBuilds = useCallback(async () => {
    if (!auth.isSupabaseConfigured) return;
    const rows = await fetchCloudCommunityBuilds(auth.user?.id ?? null);
    setCloudBuilds(rows);
  }, [auth.isSupabaseConfigured, auth.user?.id]);

  useEffect(() => {
    void refreshCloudBuilds();
  }, [refreshCloudBuilds]);

  // Sincronizza automaticamente il Garage da Supabase appena l'utente completa l'accesso
  const cloudHydratedUidRef = useRef<string | null>(null);
  useEffect(() => {
    if (!auth.user || !auth.isSupabaseConfigured) {
      cloudHydratedUidRef.current = null;
      setCloudSyncState({ status: 'idle' });
      return;
    }
    if (cloudHydratedUidRef.current === auth.user.id) return;
    cloudHydratedUidRef.current = auth.user.id;
    void (async () => {
      const fetchRes = await fetchCloudUserGarageDetailed(auth.user!.id);
      if (!fetchRes.ok) {
        setCloudSyncState({
          status: 'error',
          label: 'Errore Sync',
          errorDetail: fetchRes.error,
        });
        return;
      }
      if (fetchRes.cars && fetchRes.cars.length > 0) {
        const merged = mergeGarageCars(garageCars, fetchRes.cars);
        importGarageBackupJson(JSON.stringify({ garageCars: merged }));
      }
      setCloudSyncState({ status: 'idle' });
    })();
  }, [auth.user, auth.isSupabaseConfigured, garageCars, importGarageBackupJson]);

  // Salva automaticamente su carfix_user_state quando l'utente loggato aggiorna il Garage
  useEffect(() => {
    if (!auth.user || !auth.isSupabaseConfigured) return;
    if (cloudHydratedUidRef.current !== auth.user.id) return;
    const t = window.setTimeout(() => {
      void saveCloudUserGarage(auth.user!.id, garageCars).then((res) => {
        if (!res.ok) {
          setCloudSyncState({
            status: 'error',
            label: 'Errore Sync',
            errorDetail: res.error,
          });
        } else {
          setCloudSyncState((prev) => (prev.status === 'error' ? { status: 'idle' } : prev));
        }
      });
    }, 900);
    return () => window.clearTimeout(t);
  }, [auth.user, auth.isSupabaseConfigured, garageCars]);

  // Esegue automaticamente l'azione in sospeso appena l'utente completa l'accesso
  useEffect(() => {
    if (auth.user && pendingActionRef.current) {
      const fn = pendingActionRef.current;
      pendingActionRef.current = null;
      setAuthReason(null);
      setAuthModalOpen(false);
      fn();
    }
  }, [auth.user]);

  const handleRequireAuth = useCallback((reason: string, afterAuth: () => void) => {
    pendingActionRef.current = afterAuth;
    setAuthReason(reason);
    setAuthModalOpen(true);
  }, []);

  const handleSyncGarageCloud = useCallback(async () => {
    if (!auth.user) return;
    setCloudSyncState({ status: 'syncing', label: 'Sincronizzo...' });
    const fetchRes = await fetchCloudUserGarageDetailed(auth.user.id);
    if (!fetchRes.ok) {
      setCloudSyncState({
        status: 'error',
        label: 'Errore Sync',
        errorDetail: fetchRes.error,
      });
      return;
    }
    const merged = fetchRes.cars ? mergeGarageCars(garageCars, fetchRes.cars) : garageCars;
    if (fetchRes.cars && merged.length !== garageCars.length) {
      importGarageBackupJson(JSON.stringify({ garageCars: merged }));
    }
    const saveRes = await saveCloudUserGarage(auth.user.id, merged);
    if (saveRes.ok) {
      setCloudSyncState({ status: 'ok', label: 'Cloud Sync OK ✓' });
      window.setTimeout(() => {
        setCloudSyncState((prev) => (prev.status === 'ok' ? { status: 'idle' } : prev));
      }, 3500);
    } else {
      setCloudSyncState({
        status: 'error',
        label: 'Errore Sync',
        errorDetail: saveRes.error,
      });
    }
  }, [auth.user, garageCars, importGarageBackupJson]);

  const mergedCommunityBuilds = useMemo(() => {
    if (cloudBuilds.length === 0) return communityBuilds;
    const cloudIds = new Set(cloudBuilds.map((b) => b.id));
    return [...cloudBuilds, ...communityBuilds.filter((b) => !cloudIds.has(b.id))];
  }, [cloudBuilds, communityBuilds]);

  const navigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    window.location.hash = `#${nextRoute}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenInShowroom = (
    vehicleId: string,
    paintHex?: string,
    visualPatch?: Partial<VisualModsConfig>,
    preferredMode?: 'sketchfab' | 'user_photo',
  ) => {
    applyShowroomVehicle(vehicleId, paintHex, visualPatch, preferredMode);
    navigate('showroom');
  };

  const handleOpenWikiEngine = (engineId: string, vehicleId?: string) => {
    setWikiFocus({ engineId, vehicleId: vehicleId ?? null });
    navigate('wiki');
  };

  const handleOpenEuro = (euroId: EuroClass) => {
    setFocusedEuro(euroId);
    navigate('euro');
  };

  const handleOpenSimulator = (vehicleId: string) => {
    setSimulatorVehicleId(vehicleId);
    navigate('simulator');
  };

  const handleOpenCompareVs = (vehicleId: string) => {
    setCompareVehicleAId(vehicleId);
    navigate('compare');
  };

  const handleToggleUpvote = async (buildId: string) => {
    const target = mergedCommunityBuilds.find((b) => b.id === buildId);
    if (auth.user && auth.isSupabaseConfigured && cloudBuilds.some((b) => b.id === buildId)) {
      await toggleCloudVote(auth.user.id, buildId, Boolean(target?.userUpvoted));
      await refreshCloudBuilds();
      return;
    }
    toggleUpvoteBuild(buildId);
  };

  const handleAddComment = async (buildId: string, author: string, text: string) => {
    if (auth.user && auth.isSupabaseConfigured && cloudBuilds.some((b) => b.id === buildId)) {
      await insertCloudComment(auth.user.id, buildId, author, text);
      await refreshCloudBuilds();
      return;
    }
    addCommentToBuild(buildId, author, text);
  };

  const handlePublishBuild = async (payload: Parameters<typeof publishGarageBuild>[0]) => {
    if (auth.user && auth.isSupabaseConfigured) {
      const tempBuild: CommunityBuild = {
        id: `build-${Date.now()}`,
        authorHandle: payload.authorHandle || auth.userHandle,
        vehicleId: payload.garageCar.vehicleId,
        title: payload.title,
        summary: payload.summary,
        powerLabel: payload.powerLabel,
        kmOnClock: payload.garageCar.currentKm,
        mods:
          payload.garageCar.mods.length > 0
            ? payload.garageCar.mods.map((m) => m.title)
            : ['Manutenzione certificata'],
        modIds: payload.garageCar.mods
          .map((m) => m.modSpecId)
          .filter((id): id is string => Boolean(id)),
        visualMods: payload.garageCar.visualMods,
        upvotes: 1,
        userUpvoted: true,
        tags: ['Garage Build'],
        comments: [],
        createdAt: new Date().toISOString().slice(0, 10),
      };
      const res = await publishCloudCommunityBuild(auth.user.id, tempBuild);
      if (res.ok) {
        await refreshCloudBuilds();
        navigate('community');
        return;
      }
    }
    publishGarageBuild(payload);
    navigate('community');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#08080b] text-zinc-100">
      <AnimatePresence mode="wait">
        {showIntro && (
          <CinematicGolfIntro
            onComplete={() => {
              markIntroPlayed();
              setShowIntro(false);
            }}
          />
        )}
      </AnimatePresence>

      {!showIntro && (
        <>
          <Navbar
            activeRoute={route}
            onNavigate={navigate}
            garageCount={garageCars.length}
            userDisplayName={auth.displayName}
            isAuthenticated={Boolean(auth.user)}
            onOpenAuth={() => {
              setAuthReason(null);
              pendingActionRef.current = null;
              setAuthModalOpen(true);
            }}
            onRestartTour={() => setTourRestartNonce((n) => n + 1)}
            onStartSectionTour={() => setSectionTourNonce((n) => n + 1)}
          />

          <GuidedTour
            activeRoute={route}
            isAuthenticated={Boolean(auth.user)}
            restartNonce={tourRestartNonce}
            sectionTourNonce={sectionTourNonce}
            introDone={!showIntro}
          />

          <AuthModal
            open={authModalOpen}
            onClose={() => {
              setAuthModalOpen(false);
              setAuthReason(null);
            }}
            user={auth.user}
            displayName={auth.displayName}
            isSupabaseConfigured={auth.isSupabaseConfigured}
            contextReason={authReason}
            onSignInWithEmail={auth.signInWithEmail}
            onSignUpWithEmail={auth.signUpWithEmail}
            onSignInWithOAuth={auth.signInWithOAuth}
            onSignOut={auth.signOut}
            onDeleteAccount={auth.deleteMyAccount}
          />

          <main className="flex-1">
            {route === 'showroom' && (
              <ShowroomView
                activeVehicleId={showroomState.vehicleId}
                paintHex={showroomState.paintHex}
                visualMods={showroomState.visualMods}
                onApplyVehicle={applyShowroomVehicle}
                onSaveToGarage={(vehicle, paintHex) => {
                  const created = addCarToGarage({
                    vehicleId: vehicle.id,
                    nickname: vehicle.model,
                    customColorHex: paintHex,
                  });
                  if (auth.user && auth.isSupabaseConfigured) {
                    void saveCloudUserGarage(auth.user.id, [created, ...garageCars]);
                  }
                  return created;
                }}
                isAuthenticated={Boolean(auth.user)}
                onRequireAuth={handleRequireAuth}
                onOpenWikiEngine={handleOpenWikiEngine}
                onOpenEuroGuide={handleOpenEuro}
                onOpenSimulator={handleOpenSimulator}
                onOpenCompareVs={handleOpenCompareVs}
              />
            )}

            {route === 'compare' && (
              <CompareVsView
                initialVehicleAId={compareVehicleAId}
                onOpenInShowroom={(id) => handleOpenInShowroom(id)}
                onOpenWikiEngine={handleOpenWikiEngine}
                onOpenSimulator={handleOpenSimulator}
              />
            )}

            {route === 'garage' && (
              <GarageView
                garageCars={garageCars}
                onAddCar={addCarToGarage}
                onUpdateCar={updateGarageCar}
                onUpdateCarVisualMods={updateGarageCarVisualMods}
                onRemoveCar={removeGarageCar}
                onLogMaintenance={logGarageMaintenance}
                onUpdateMaintenanceLog={updateGarageMaintenanceLog}
                onRemoveMaintenanceLog={removeGarageMaintenanceLog}
                onAddMod={addModToGarageCar}
                onRemoveMod={removeModFromGarageCar}
                onOpenInShowroom={handleOpenInShowroom}
                onOpenWiki={handleOpenWikiEngine}
                onOpenSimulator={handleOpenSimulator}
                onPublishToCommunity={handlePublishBuild}
                onExportJson={exportGarageBackupJson}
                onImportJson={importGarageBackupJson}
                isAuthenticated={Boolean(auth.user)}
                userHandle={auth.userHandle}
                cloudSyncState={cloudSyncState}
                onSyncGarageCloud={handleSyncGarageCloud}
                onRequireAuth={handleRequireAuth}
              />
            )}

            {route === 'simulator' && (
              <SimulatorView initialVehicleId={simulatorVehicleId} />
            )}

            {route === 'wiki' && (
              <WikiView
                focusedEngineId={wikiFocus.engineId}
                focusedVehicleId={wikiFocus.vehicleId}
                onOpenInShowroom={handleOpenInShowroom}
              />
            )}

            {route === 'euro' && (() => {
              const preferredVehicleId =
                (auth.user ? garageCars[0]?.vehicleId : undefined) ?? showroomState.vehicleId;
              const preferredCar = preferredVehicleId ? CATALOG_BY_ID[preferredVehicleId] : undefined;
              const preferredEng = preferredCar ? ENGINES_BY_ID[preferredCar.engineId] : undefined;
              return (
                <EuroGuideView
                  focusedEuro={focusedEuro}
                  activeVehicleFuel={preferredEng?.fuelType ?? null}
                  activeVehicleLabel={
                    preferredCar ? `${preferredCar.brand} ${preferredCar.model}` : null
                  }
                  onOpenEngineWiki={(engineId) => handleOpenWikiEngine(engineId)}
                />
              );
            })()}

            {route === 'community' && (
              <CommunityView
                builds={mergedCommunityBuilds}
                isAuthenticated={Boolean(auth.user)}
                userHandle={auth.userHandle}
                cloudBuildsCount={cloudBuilds.length}
                onToggleUpvote={handleToggleUpvote}
                onAddComment={handleAddComment}
                onRequireAuth={handleRequireAuth}
                onOpenInShowroom={handleOpenInShowroom}
              />
            )}
          </main>

          <LegalFooter />
        </>
      )}
    </div>
  );
}
export default App;
