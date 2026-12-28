import type { GarageCar } from './types';

/**
 * Unisce in modo deterministico le auto del Garage locale e quelle salvate sul cloud
 * (carfix_user_state), preservando tutte le vetture uniche e scegliendo la versione
 * più ricca/recente in caso di collisione sullo stesso `id`.
 */
export function mergeGarageCars(localCars: GarageCar[], cloudCars: GarageCar[]): GarageCar[] {
  const byId = new Map<string, GarageCar>();

  for (const car of cloudCars) {
    byId.set(car.id, car);
  }

  for (const local of localCars) {
    const existing = byId.get(local.id);
    if (!existing) {
      byId.set(local.id, local);
      continue;
    }

    const localRichness =
      (local.mods?.length ?? 0) +
      (local.maintenanceLogs?.length ?? 0) +
      (local.photos?.length ?? 0);
    const cloudRichness =
      (existing.mods?.length ?? 0) +
      (existing.maintenanceLogs?.length ?? 0) +
      (existing.photos?.length ?? 0);

    // Unisce log e mod senza duplicati, tenendo il chilometraggio più alto/aggiornato
    const mergedLogsMap = new Map<string, NonNullable<GarageCar['maintenanceLogs']>[number]>();
    for (const l of existing.maintenanceLogs ?? []) mergedLogsMap.set(l.id, l);
    for (const l of local.maintenanceLogs ?? []) mergedLogsMap.set(l.id, l);

    const mergedModsMap = new Map<string, GarageCar['mods'][number]>();
    for (const m of existing.mods ?? []) mergedModsMap.set(m.id, m);
    for (const m of local.mods ?? []) mergedModsMap.set(m.id, m);

    const preferredBase = localRichness >= cloudRichness ? local : existing;
    byId.set(local.id, {
      ...preferredBase,
      currentKm: Math.max(local.currentKm, existing.currentKm),
      maintenanceLogs: Array.from(mergedLogsMap.values()),
      mods: Array.from(mergedModsMap.values()),
      photos: local.photos.length >= existing.photos.length ? local.photos : existing.photos,
    });
  }

  return Array.from(byId.values()).sort((a, b) =>
    (b.createdAt || '').localeCompare(a.createdAt || ''),
  );
}

export interface GarageAccessDecision {
  allowed: boolean;
  showLockBadgeInNavbar: boolean;
  requiresAuthModalOnSave: boolean;
}

/**
 * Regola centrale di accesso a Il Mio Garage:
 * - Ospite (!isAuthenticated): area operativa bloccata, icona lucchetto in Navbar, salvataggio da Showroom apre AuthModal.
 * - Autenticato (isAuthenticated): accesso completo con Cloud Sync su carfix_user_state.
 */
export function getGarageAccessDecision(isAuthenticated: boolean): GarageAccessDecision {
  return {
    allowed: isAuthenticated,
    showLockBadgeInNavbar: !isAuthenticated,
    requiresAuthModalOnSave: !isAuthenticated,
  };
}
