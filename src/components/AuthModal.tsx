import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  ShieldAlert,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type { User } from '@supabase/supabase-js';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  displayName: string;
  isSupabaseConfigured: boolean;
  contextReason?: string | null;
  onSignInWithEmail: (email: string, password: string) => Promise<{ error: string | null }>;
  onSignUpWithEmail: (
    email: string,
    password: string,
    displayName?: string,
  ) => Promise<{ error: string | null; needsConfirmation: boolean }>;
  onSignInWithOAuth: (provider: 'google' | 'github') => Promise<{ error: string | null }>;
  onSignOut: () => Promise<void>;
  onDeleteAccount: () => Promise<{ error: string | null }>;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.06 11.06 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.07.78 2.15 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}

export function AuthModal({
  open,
  onClose,
  user,
  displayName,
  isSupabaseConfigured,
  contextReason,
  onSignInWithEmail,
  onSignUpWithEmail,
  onSignInWithOAuth,
  onSignOut,
  onDeleteAccount,
}: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) {
      setErrorMsg(null);
      setInfoMsg(null);
      setConfirmDelete(false);
      return;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured || busy) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);

    if (mode === 'signin') {
      const res = await onSignInWithEmail(email, password);
      setBusy(false);
      if (res.error) setErrorMsg(res.error);
      else onClose();
    } else {
      const res = await onSignUpWithEmail(email, password, nameInput);
      setBusy(false);
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.needsConfirmation) {
        setInfoMsg('Controlla la tua email per confermare l’account e completare l’accesso.');
      } else {
        onClose();
      }
    }
  };

  const handleOAuth = async (provider: 'google' | 'github') => {
    if (!isSupabaseConfigured || busy) return;
    setErrorMsg(null);
    setBusy(true);
    const res = await onSignInWithOAuth(provider);
    if (res.error) {
      setErrorMsg(res.error);
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    setBusy(true);
    setErrorMsg(null);
    const res = await onDeleteAccount();
    setBusy(false);
    if (res.error) {
      setErrorMsg(res.error);
    } else {
      setConfirmDelete(false);
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      {/* Contenitore esterno rounded-2xl overflow-hidden + wrapper interno max-h-[88dvh] overflow-y-auto */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-[#0c0c12] shadow-2xl"
      >
        <div
          data-auth-scroll-container="true"
          className="max-h-[88dvh] overflow-y-auto p-4 sm:p-5"
        >
          {/* Header compatto */}
          <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <span className="font-mono-tech text-[10px] uppercase tracking-widest text-cyan-400">
                {user ? 'Profilo & Cloud Sync' : 'Account CarFix (Opzionale)'}
              </span>
              <h2 id="auth-modal-title" className="font-display text-lg font-bold text-white">
                {user
                  ? displayName
                  : mode === 'signin'
                    ? 'Accedi a CarFix'
                    : 'Crea account CarFix'}
              </h2>
            </div>
            <button
              type="button"
              aria-label="Chiudi finestra accesso"
              onClick={onClose}
              className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {user ? (
            /* PROFILO UTENTE LOGGATO */
            <div className="mt-4 space-y-3.5 text-xs">
              <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400 text-black">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">{displayName}</p>
                  <p className="font-mono-tech truncate text-[11px] text-emerald-200/90">
                    {user.email}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/50 p-3 text-zinc-300">
                <Cloud className="h-4 w-4 shrink-0 text-cyan-400" />
                <span>
                  Community reale (Build, Upvote, Commenti) e Cloud Sync Garage su Supabase UE
                  (Francoforte) attivi.
                </span>
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-rose-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="button"
                onClick={async () => {
                  await onSignOut();
                  onClose();
                }}
                className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/15"
              >
                <LogOut className="h-4 w-4" />
                Esci
              </button>

              {/* Zona rossa GDPR: Elimina account e dati cloud */}
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/5 p-3">
                <p className="font-mono-tech flex items-center gap-1.5 text-[10px] font-bold uppercase text-rose-300">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Diritti GDPR · Cancellazione Cloud
                </p>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="mt-2 flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-500/45 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Elimina account e dati cloud
                  </button>
                ) : (
                  <div className="mt-2 space-y-2">
                    <p className="text-[11px] text-rose-200">
                      Confermi di eliminare definitivamente account, build, voti, commenti e
                      garage sincronizzato su Supabase?
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="min-h-[40px] cursor-pointer rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-zinc-200"
                      >
                        Annulla
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleDeleteAccount}
                        className="flex min-h-[40px] cursor-pointer items-center justify-center gap-1 rounded-xl bg-rose-600 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
                      >
                        {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Elimina tutto
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* FORM SIGN IN / SIGN UP COMPATTATO (0 SCROLL SU 1366x768) */
            <div className="mt-3 space-y-3">
              {contextReason && (
                <div className="flex items-start gap-2 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-100">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" />
                  <span>{contextReason}</span>
                </div>
              )}

              {!isSupabaseConfigured && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-[11px] leading-snug text-amber-200">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span>
                    <strong>Modalità Local-First attiva:</strong> Supabase non è configurato in
                    questo ambiente. Puoi usare tutte le funzioni locali come ospite; imposta{' '}
                    <code className="text-white">VITE_SUPABASE_URL</code> e{' '}
                    <code className="text-white">VITE_SUPABASE_ANON_KEY</code> per attivare
                    login e cloud sync.
                  </span>
                </div>
              )}

              {/* Switch Accedi / Registrati */}
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-black/60 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className={`min-h-[36px] cursor-pointer rounded-lg text-xs font-bold transition ${
                    mode === 'signin' ? 'bg-cyan-400 text-black' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  Accedi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className={`min-h-[36px] cursor-pointer rounded-lg text-xs font-bold transition ${
                    mode === 'signup' ? 'bg-cyan-400 text-black' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  Registrati
                </button>
              </div>

              {/* 2 pulsanti OAuth affiancati (grid-cols-2 gap-2) */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!isSupabaseConfigured || busy}
                  onClick={() => handleOAuth('google')}
                  className="flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <GoogleIcon />
                  Google
                </button>
                <button
                  type="button"
                  disabled={!isSupabaseConfigured || busy}
                  onClick={() => handleOAuth('github')}
                  className="flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <GitHubIcon />
                  GitHub
                </button>
              </div>

              {/* Divider */}
              <div className="flex items-center gap-2.5">
                <div className="h-px flex-1 bg-white/10" />
                <span className="font-mono-tech text-[10px] uppercase tracking-wider text-zinc-400">
                  oppure con email
                </span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              {/* Form Email / Password */}
              <form onSubmit={handleSubmit} className="space-y-2.5">
                {mode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-display-name"
                      className="font-mono-tech mb-1 block text-[10px] uppercase text-zinc-400"
                    >
                      Nome visualizzato
                    </label>
                    <input
                      id="auth-display-name"
                      type="text"
                      autoComplete="name"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="Es. Simon Kola"
                      className="w-full rounded-xl border border-white/15 bg-black/70 px-3 py-2 text-base text-white placeholder:text-zinc-500 focus:border-cyan-400 focus:outline-none sm:text-sm"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="font-mono-tech mb-1 block text-[10px] uppercase text-zinc-400"
                  >
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="driver@esempio.it"
                    className="w-full rounded-xl border border-white/15 bg-black/70 px-3 py-2 text-base text-white placeholder:text-zinc-500 focus:border-cyan-400 focus:outline-none sm:text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="font-mono-tech mb-1 block text-[10px] uppercase text-zinc-400"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimo 6 caratteri"
                      className="w-full rounded-xl border border-white/15 bg-black/70 py-2 pl-3 pr-10 text-base text-white placeholder:text-zinc-500 focus:border-cyan-400 focus:outline-none sm:text-sm"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Nascondi password' : 'Mostra password'}
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {infoMsg && (
                  <div className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{infoMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!isSupabaseConfigured || busy}
                  className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2 text-xs font-bold text-black shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {mode === 'signin' ? 'Accedi con Email' : 'Crea Account'}
                </button>
              </form>

              <p className="text-center text-[11px] text-zinc-400">
                Ospite libero al 100%: l’account serve solo per Community live e Cloud Sync Garage
                (Supabase UE · Francoforte).
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
