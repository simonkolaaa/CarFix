import { useCallback, useEffect, useState } from 'react';
import { idbClearAll } from '../services/localCacheDb';

export const CONSENT_STORAGE_KEY = 'carfix_consent_v1';
const CONSENT_EVENT = 'carfix:consent-changed';

export interface ConsentPreferences {
  sketchfabRemembered: boolean;
  updatedAt: string | null;
}

const DEFAULT_CONSENT: ConsentPreferences = {
  sketchfabRemembered: false,
  updatedAt: null,
};

export function readConsentPreferences(): ConsentPreferences {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return DEFAULT_CONSENT;
    const parsed = JSON.parse(raw) as Partial<ConsentPreferences>;
    return {
      sketchfabRemembered: Boolean(parsed.sketchfabRemembered),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  } catch {
    return DEFAULT_CONSENT;
  }
}

export function saveSketchfabConsent(remembered: boolean): ConsentPreferences {
  const next: ConsentPreferences = {
    sketchfabRemembered: remembered,
    updatedAt: new Date().toISOString(),
  };
  try {
    if (remembered) {
      localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
    } else {
      localStorage.removeItem(CONSENT_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<ConsentPreferences>(CONSENT_EVENT, { detail: next }));
  }
  return next;
}

export function clearAllLocalStorageData(): void {
  try {
    localStorage.clear();
  } catch {
    // Ignore storage error
  }
  try {
    sessionStorage.clear();
  } catch {
    // Ignore sessionStorage error
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<ConsentPreferences>(CONSENT_EVENT, { detail: DEFAULT_CONSENT }),
    );
  }
}

export function useConsentStore() {
  const [consent, setConsent] = useState<ConsentPreferences>(() => readConsentPreferences());
  const [revocationNonce, setRevocationNonce] = useState(0);

  useEffect(() => {
    const onConsentChange = () => {
      const latest = readConsentPreferences();
      setConsent(latest);
      if (!latest.sketchfabRemembered) {
        setRevocationNonce((n) => n + 1);
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === CONSENT_STORAGE_KEY) {
        onConsentChange();
      }
    };
    window.addEventListener(CONSENT_EVENT, onConsentChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CONSENT_EVENT, onConsentChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setSketchfabRemembered = useCallback((remembered: boolean) => {
    const next = saveSketchfabConsent(remembered);
    setConsent(next);
    if (!remembered) {
      setRevocationNonce((n) => n + 1);
    }
  }, []);

  const clearAllAndReload = useCallback(() => {
    clearAllLocalStorageData();
    void idbClearAll().finally(() => {
      window.location.reload();
    });
  }, []);

  return {
    consent,
    revocationNonce,
    setSketchfabRemembered,
    clearAllAndReload,
  };
}
