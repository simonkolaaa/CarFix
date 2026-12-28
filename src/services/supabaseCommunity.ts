import type {
  BuildComment,
  CommunityBuild,
  GarageCar,
  MaintenanceLogEntry,
  VisualModsConfig,
} from '../core/types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface CloudBuildRow {
  id: string;
  user_id?: string;
  author_handle: string;
  vehicle_id: string;
  title: string;
  summary: string;
  power_label: string;
  km_on_clock: number;
  mods?: string[];
  mod_ids?: string[];
  visual_mods?: Partial<VisualModsConfig>;
  tags?: string[];
  created_at?: string;
}

interface CloudVoteRow {
  build_id: string;
  user_id: string;
}

interface CloudCommentRow {
  id: string;
  build_id: string;
  author_handle: string;
  text: string;
  created_at?: string;
}

export async function fetchCloudCommunityBuilds(
  currentUserId?: string | null,
): Promise<CommunityBuild[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  try {
    const [buildsRes, votesRes, commentsRes] = await Promise.all([
      supabase
        .from('carfix_community_builds')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(60),
      supabase.from('carfix_community_votes').select('build_id, user_id'),
      supabase
        .from('carfix_community_comments')
        .select('*')
        .order('created_at', { ascending: true })
        .limit(200),
    ]);

    if (buildsRes.error || !Array.isArray(buildsRes.data)) return [];

    const votes = (votesRes.data ?? []) as CloudVoteRow[];
    const comments = (commentsRes.data ?? []) as CloudCommentRow[];

    const voteCountByBuild = new Map<string, number>();
    const userVotedSet = new Set<string>();
    for (const v of votes) {
      voteCountByBuild.set(v.build_id, (voteCountByBuild.get(v.build_id) ?? 0) + 1);
      if (currentUserId && v.user_id === currentUserId) {
        userVotedSet.add(v.build_id);
      }
    }

    const commentsByBuild = new Map<string, BuildComment[]>();
    for (const c of comments) {
      const list = commentsByBuild.get(c.build_id) ?? [];
      list.push({
        id: c.id,
        author: c.author_handle || '@driver',
        text: c.text,
        createdAt: (c.created_at || new Date().toISOString()).slice(0, 10),
      });
      commentsByBuild.set(c.build_id, list);
    }

    return (buildsRes.data as CloudBuildRow[]).map((row) => ({
      id: row.id,
      authorHandle: row.author_handle || '@driver',
      vehicleId: row.vehicle_id,
      title: row.title,
      summary: row.summary,
      powerLabel: row.power_label,
      kmOnClock: Number(row.km_on_clock) || 0,
      mods: Array.isArray(row.mods) ? row.mods : [],
      modIds: Array.isArray(row.mod_ids) ? row.mod_ids : [],
      visualMods: row.visual_mods ?? undefined,
      upvotes: voteCountByBuild.get(row.id) ?? 0,
      userUpvoted: userVotedSet.has(row.id),
      tags: Array.isArray(row.tags) ? [...row.tags, 'Community Live'] : ['Community Live'],
      comments: commentsByBuild.get(row.id) ?? [],
      createdAt: (row.created_at || new Date().toISOString()).slice(0, 10),
    }));
  } catch {
    return [];
  }
}

export async function publishCloudCommunityBuild(
  userId: string,
  build: CommunityBuild,
): Promise<{ ok: boolean; id?: string; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase non configurato.' };
  }
  const { data, error } = await supabase
    .from('carfix_community_builds')
    .insert({
      user_id: userId,
      author_handle: build.authorHandle,
      vehicle_id: build.vehicleId,
      title: build.title,
      summary: build.summary,
      power_label: build.powerLabel,
      km_on_clock: build.kmOnClock,
      mods: build.mods,
      mod_ids: build.modIds ?? [],
      visual_mods: build.visualMods ?? {},
      tags: build.tags,
    })
    .select('id')
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, id: data?.id };
}

export async function toggleCloudVote(
  userId: string,
  buildId: string,
  currentlyVoted: boolean,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase non configurato.' };
  }
  if (currentlyVoted) {
    const { error } = await supabase
      .from('carfix_community_votes')
      .delete()
      .eq('build_id', buildId)
      .eq('user_id', userId);
    return { ok: !error, error: error?.message };
  }
  const { error } = await supabase
    .from('carfix_community_votes')
    .insert({ build_id: buildId, user_id: userId });
  return { ok: !error, error: error?.message };
}

export async function insertCloudComment(
  userId: string,
  buildId: string,
  authorHandle: string,
  text: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase non configurato.' };
  }
  const { error } = await supabase.from('carfix_community_comments').insert({
    user_id: userId,
    build_id: buildId,
    author_handle: authorHandle,
    text,
  });
  return { ok: !error, error: error?.message };
}

export const CARFIX_USER_STATE_COLUMNS = [
  'user_id',
  'garage',
  'maintenance_logs',
  'updated_at',
] as const;

export interface CloudMaintenanceLogRow extends MaintenanceLogEntry {
  carId: string;
  vehicleId: string;
}

export interface CarfixUserStateRow {
  user_id: string;
  garage: GarageCar[];
  maintenance_logs: CloudMaintenanceLogRow[];
  updated_at: string;
}

export interface CloudSyncUiState {
  status: 'idle' | 'syncing' | 'ok' | 'error';
  label?: string;
  errorDetail?: string;
}

export interface CloudGarageFetchResult {
  ok: boolean;
  cars: GarageCar[] | null;
  initialized: boolean;
  error?: string;
  errorCode?: string;
}

export interface CloudGarageSaveResult {
  ok: boolean;
  error?: string;
  errorCode?: string;
}

function summarizeSupabaseSyncError(err: {
  code?: string;
  message?: string;
  details?: string | null;
}): string {
  const code = (err.code ?? '').toUpperCase();
  const msg = (err.message ?? '').trim();
  const lower = msg.toLowerCase();

  if (code === '42501' || lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'Permessi RLS negati: accedi di nuovo.';
  }
  if (code === 'PGRST301' || lower.includes('jwt') || lower.includes('expired') || lower.includes('session')) {
    return 'Sessione scaduta: ripeti l’accesso.';
  }
  if (code === '42703' || code === 'PGRST204' || lower.includes('column') || lower.includes('schema cache')) {
    return `Schema DB non allineato (${code || 'schema'}).`;
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Rete non raggiungibile verso Supabase.';
  }
  if (msg) {
    return msg.length > 80 ? `${msg.slice(0, 77)}...` : msg;
  }
  return 'Errore sconosciuto durante la sincronizzazione.';
}

function normalizeMaintenanceLogEntry(
  raw: Record<string, unknown>,
  fallbackDate: string,
): MaintenanceLogEntry {
  return {
    id: String(raw.id ?? ''),
    taskId: String(raw.taskId ?? ''),
    taskTitle: String(raw.taskTitle ?? ''),
    completedAtKm: Math.max(0, Math.round(Number(raw.completedAtKm) || 0)),
    completedDate: String(raw.completedDate || fallbackDate),
    ...(typeof raw.costEur === 'number' && Number.isFinite(raw.costEur)
      ? { costEur: Math.max(0, Math.round(raw.costEur)) }
      : {}),
    ...(typeof raw.notes === 'string' && raw.notes.length > 0 ? { notes: raw.notes } : {}),
  };
}

/**
 * Serializza lo stato del Garage nelle sole 4 colonne reali di `carfix_user_state`:
 * `user_id` (uuid PK), `garage` (jsonb), `maintenance_logs` (jsonb) e `updated_at` (timestamptz).
 */
export function buildCarfixUserStatePayload(
  userId: string,
  garageCars: GarageCar[],
  nowIso: string = new Date().toISOString(),
): CarfixUserStateRow {
  const fallbackDate = nowIso.slice(0, 10);
  const cleanCars: GarageCar[] = garageCars.map((c) => {
    const normalizedLogs = (c.maintenanceLogs ?? []).map((log) =>
      normalizeMaintenanceLogEntry(log as unknown as Record<string, unknown>, fallbackDate),
    );
    return {
      ...c,
      currentKm: Math.max(0, Math.round(Number(c.currentKm) || 0)),
      maintenanceLogs: normalizedLogs,
      mods: Array.isArray(c.mods) ? c.mods : [],
      photos: (c.photos ?? []).map((p) => ({
        ...p,
        dataUrl: p.dataUrl.startsWith('data:') ? 'idb://stored' : p.dataUrl,
      })),
    };
  });

  const flatMaintenanceLogs: CloudMaintenanceLogRow[] = cleanCars.flatMap((c) =>
    (c.maintenanceLogs ?? []).map((log) => ({
      ...log,
      carId: c.id,
      vehicleId: c.vehicleId,
    })),
  );

  return {
    user_id: userId.trim(),
    garage: cleanCars,
    maintenance_logs: flatMaintenanceLogs,
    updated_at: nowIso,
  };
}

/**
 * Deserializza una riga di `carfix_user_state` (colonne `garage` + `maintenance_logs`).
 * Retrocompatibile sia quando `garage` è un array di veicoli sia quando è un oggetto strutturato
 * (`{ garageCars: [...] }`, `{ cars: [...] }` o `{ vehicles: [...] }`), riassociando sempre
 * gli interventi da `maintenance_logs` con i relativi `completedAtKm` e `costEur`.
 */
export function parseCarfixUserStateRow(row: unknown): GarageCar[] | null {
  if (!row || typeof row !== 'object') return null;
  const typedRow = row as {
    garage?: unknown;
    maintenance_logs?: unknown;
  };

  let rawCars: unknown = null;
  if (Array.isArray(typedRow.garage)) {
    rawCars = typedRow.garage;
  } else if (typedRow.garage && typeof typedRow.garage === 'object') {
    const gObj = typedRow.garage as Record<string, unknown>;
    if (Array.isArray(gObj.cars)) rawCars = gObj.cars;
    else if (Array.isArray(gObj.garageCars)) rawCars = gObj.garageCars;
    else if (Array.isArray(gObj.vehicles)) rawCars = gObj.vehicles;
  }

  if (!Array.isArray(rawCars)) return null;

  const fallbackDate = new Date().toISOString().slice(0, 10);

  // Raggruppa gli interventi dalla colonna JSONB dedicata `maintenance_logs`
  const externalLogsByCarId = new Map<string, MaintenanceLogEntry[]>();
  const externalLogsByVehicleId = new Map<string, MaintenanceLogEntry[]>();
  if (Array.isArray(typedRow.maintenance_logs)) {
    for (const entry of typedRow.maintenance_logs) {
      if (!entry || typeof entry !== 'object') continue;
      const rec = entry as Record<string, unknown>;
      const normalized = normalizeMaintenanceLogEntry(rec, fallbackDate);
      if (!normalized.id && !normalized.taskId) continue;

      const carId = typeof rec.carId === 'string' ? rec.carId : '';
      const vehicleId = typeof rec.vehicleId === 'string' ? rec.vehicleId : '';
      if (carId) {
        const list = externalLogsByCarId.get(carId) ?? [];
        list.push(normalized);
        externalLogsByCarId.set(carId, list);
      } else if (vehicleId) {
        const list = externalLogsByVehicleId.get(vehicleId) ?? [];
        list.push(normalized);
        externalLogsByVehicleId.set(vehicleId, list);
      }
    }
  }

  return rawCars
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((c) => {
      const carId = String(c.id ?? '');
      const vehicleId = String(c.vehicleId ?? '');
      const inlineLogs = (Array.isArray(c.maintenanceLogs) ? c.maintenanceLogs : [])
        .filter((l): l is Record<string, unknown> => Boolean(l && typeof l === 'object'))
        .map((l) => normalizeMaintenanceLogEntry(l, fallbackDate));

      const extLogs = [
        ...(externalLogsByCarId.get(carId) ?? []),
        ...(externalLogsByVehicleId.get(vehicleId) ?? []),
      ];

      // Merge deduplicato per id, dando priorità ai log provenienti da `maintenance_logs`
      const logMap = new Map<string, MaintenanceLogEntry>();
      for (const l of inlineLogs) {
        logMap.set(l.id || `${l.taskId}-${l.completedAtKm}`, l);
      }
      for (const l of extLogs) {
        logMap.set(l.id || `${l.taskId}-${l.completedAtKm}`, l);
      }

      return {
        ...(c as unknown as GarageCar),
        currentKm: Math.max(0, Math.round(Number(c.currentKm) || 0)),
        maintenanceLogs: Array.from(logMap.values()),
        mods: Array.isArray(c.mods) ? (c.mods as GarageCar['mods']) : [],
        photos: Array.isArray(c.photos) ? (c.photos as GarageCar['photos']) : [],
      };
    });
}

export async function fetchCloudUserGarageDetailed(
  fallbackUserId?: string,
): Promise<CloudGarageFetchResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, cars: null, initialized: false, errorCode: 'NOT_CONFIGURED', error: 'Supabase non configurato.' };
  }
  try {
    const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
    if (sessionErr || !sessionData.session?.user?.id) {
      console.error('[CarFix CloudSync] SELECT bloccata: sessione assente o scaduta', {
        code: sessionErr?.code ?? 'NO_SESSION',
        message: sessionErr?.message ?? 'Sessione non attiva',
      });
      return {
        ok: false,
        cars: null,
        initialized: false,
        errorCode: sessionErr?.code ?? 'NO_SESSION',
        error: 'Sessione scaduta: accedi di nuovo.',
      };
    }

    const activeUserId = sessionData.session.user.id || fallbackUserId?.trim();
    if (!activeUserId) {
      return { ok: false, cars: null, initialized: false, errorCode: 'NO_USER', error: 'Utente non identificato.' };
    }

    const { data, error } = await supabase
      .from('carfix_user_state')
      .select('user_id, garage, maintenance_logs, updated_at')
      .eq('user_id', activeUserId)
      .maybeSingle();

    if (error) {
      console.error('[CarFix CloudSync] SELECT carfix_user_state fallita', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      return {
        ok: false,
        cars: null,
        initialized: false,
        errorCode: error.code,
        error: summarizeSupabaseSyncError(error),
      };
    }

    // Profilo non ancora inizializzato in carfix_user_state: stato valido pronto per il primo upsert
    if (!data) {
      return { ok: true, cars: [], initialized: false };
    }

    const parsed = parseCarfixUserStateRow(data);
    return { ok: true, cars: parsed ?? [], initialized: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[CarFix CloudSync] Eccezione SELECT carfix_user_state', {
      code: 'EXCEPTION',
      message,
      details: err,
    });
    return {
      ok: false,
      cars: null,
      initialized: false,
      errorCode: 'EXCEPTION',
      error: summarizeSupabaseSyncError({ message }),
    };
  }
}

export async function fetchCloudUserGarage(userId: string): Promise<GarageCar[] | null> {
  const res = await fetchCloudUserGarageDetailed(userId);
  return res.ok ? res.cars : null;
}

export async function saveCloudUserGarage(
  fallbackUserId: string,
  garageCars: GarageCar[],
): Promise<CloudGarageSaveResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, errorCode: 'NOT_CONFIGURED', error: 'Supabase non configurato.' };
  }
  try {
    const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
    if (sessionErr || !sessionData.session?.user?.id) {
      console.error('[CarFix CloudSync] UPSERT bloccato: sessione assente o scaduta', {
        code: sessionErr?.code ?? 'NO_SESSION',
        message: sessionErr?.message ?? 'Nessuna sessione Supabase attiva',
      });
      return {
        ok: false,
        errorCode: sessionErr?.code ?? 'NO_SESSION',
        error: 'Sessione scaduta: ripeti l’accesso per sincronizzare.',
      };
    }

    const activeUserId = sessionData.session.user.id || fallbackUserId.trim();
    const payload = buildCarfixUserStatePayload(activeUserId, garageCars);

    const { error } = await supabase
      .from('carfix_user_state')
      .upsert(payload, { onConflict: 'user_id' });

    if (error) {
      console.error('[CarFix CloudSync] UPSERT carfix_user_state fallito', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      return {
        ok: false,
        errorCode: error.code,
        error: summarizeSupabaseSyncError(error),
      };
    }

    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[CarFix CloudSync] Eccezione UPSERT carfix_user_state', {
      code: 'EXCEPTION',
      message,
      details: err,
    });
    return {
      ok: false,
      errorCode: 'EXCEPTION',
      error: summarizeSupabaseSyncError({ message }),
    };
  }
}
