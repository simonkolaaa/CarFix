import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cookie,
  ExternalLink,
  Shield,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useConsentStore } from '../state/useConsentStore';

type LegalModalKind = 'privacy' | 'cookies' | 'clear_confirm' | null;

export function LegalFooter() {
  const [openModal, setOpenModal] = useState<LegalModalKind>(null);
  const { consent, setSketchfabRemembered, clearAllAndReload } = useConsentStore();

  useEffect(() => {
    if (!openModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [openModal]);

  return (
    <>
      <footer
        className="border-t border-white/10 bg-[#060609] px-4 pt-6 sm:px-6"
        style={{ paddingBottom: 'calc(1.75rem + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="font-display text-sm font-bold text-white">
                CarFix · By Simon Kola
              </p>
              <a
                href="https://simonkolaaa.github.io/"
                target="_blank"
                rel="noreferrer"
                className="font-mono-tech inline-flex items-center gap-1 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-200 transition hover:bg-cyan-500/20"
              >
                Portfolio
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              App Local-First · Font 100% self-hosted · Modelli CAD motore:{' '}
              <a
                href="https://www.artec3d.com/3d-models"
                target="_blank"
                rel="noreferrer"
                className="text-cyan-300 underline hover:text-cyan-200"
              >
                3D Scan by Artec 3D (CC BY 4.0)
              </a>
              .
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOpenModal('privacy')}
              className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-cyan-400/50 hover:text-white"
            >
              <Shield className="h-3.5 w-3.5 text-cyan-400" />
              Privacy Policy
            </button>

            <button
              type="button"
              onClick={() => setOpenModal('cookies')}
              className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-cyan-400/50 hover:text-white"
            >
              <Cookie className="h-3.5 w-3.5 text-amber-300" />
              Cookie & Consensi
              <span
                className={`font-mono-tech rounded-full px-1.5 py-0.5 text-[10px] ${
                  consent.sketchfabRemembered
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-zinc-700/80 text-zinc-300'
                }`}
              >
                {consent.sketchfabRemembered ? '3D ON' : '3D OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setOpenModal('clear_confirm')}
              className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Cancella tutti i dati locali
            </button>
          </div>
        </div>
      </footer>

      {/* Modal Privacy / Cookie / Conferma Cancellazione */}
      {openModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={() => setOpenModal(null)}
        >
          <div
            className="glass-hud max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-cyan-400">
                  GDPR & ePrivacy (IT / UE)
                </span>
                <h2 id="legal-modal-title" className="font-display mt-0.5 text-xl font-bold text-white">
                  {openModal === 'privacy'
                    ? 'Informativa Privacy & Servizi Esterni'
                    : openModal === 'cookies'
                      ? 'Gestione Cookie & Consensi'
                      : 'Cancella tutti i dati locali'}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Chiudi finestra"
                onClick={() => setOpenModal(null)}
                className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/15 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {openModal === 'privacy' && (
              <div className="mt-4 space-y-4 text-xs leading-relaxed text-zinc-300">
                <section className="rounded-2xl border border-white/10 bg-black/45 p-3.5">
                  <h3 className="font-heading text-sm font-bold text-white">
                    1. Titolare del progetto e contatti
                  </h3>
                  <p className="mt-1">
                    <strong>Simon Kola</strong> — progetto web open-source rilasciato con licenza MIT.
                    Per richieste su privacy, segnalazioni o rimozioni puoi contattare il titolare su{' '}
                    <a
                      href="https://github.com/simonkolaaa"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-cyan-300 underline hover:text-cyan-200"
                    >
                      github.com/simonkolaaa
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    .
                  </p>
                </section>

                <section className="rounded-2xl border border-white/10 bg-black/45 p-3.5">
                  <h3 className="font-heading text-sm font-bold text-white">
                    2. Architettura Local-First (nessun server proprietario)
                  </h3>
                  <p className="mt-1">
                    CarFix non utilizza account, database remoti, analytics o cookie pubblicitari. I
                    tuoi dati (veicoli del Garage, interventi di manutenzione, modifiche, build e
                    commenti Community, preferenze di consenso) vengono memorizzati esclusivamente nel{' '}
                    <code className="rounded bg-white/10 px-1 py-0.5 text-cyan-200">localStorage</code>{' '}
                    del tuo browser e possono essere eliminati in qualsiasi momento. Tutti i font sono
                    ospitati localmente (self-hosted), senza richieste a Google Fonts CDN.
                  </p>
                </section>

                <section className="rounded-2xl border border-white/10 bg-black/45 p-3.5 space-y-2">
                  <h3 className="font-heading text-sm font-bold text-white">
                    3. Servizi di terze parti e trasferimenti dati
                  </h3>
                  <ul className="space-y-2">
                    <li>
                      <strong className="text-cyan-300">Supabase UE (eu-central-1, Francoforte) & Accesso Opzionale:</strong>{' '}
                      puoi usare CarFix interamente da ospite senza account. Se scegli di registrarti
                      o accedere (via Email o OAuth opzionale <strong>Google / GitHub</strong>),
                      autenticazione, Community live (build, voti, commenti) e Cloud Sync del Garage
                      vengono gestiti su <strong>Supabase nella regione UE Francoforte (eu-central-1)</strong>.
                      Puoi eliminare definitivamente account e dati cloud in qualsiasi momento dal tuo
                      Profilo tramite <em>Elimina account e dati cloud</em>.
                    </li>
                    <li>
                      <strong className="text-cyan-300">Sketchfab (previo consenso):</strong> i modelli
                      3D esterni NON vengono mai caricati automaticamente. Solo dopo il tuo consenso
                      esplicito, il browser carica lo script e l’iframe di Sketchfab, trasmettendo il
                      tuo indirizzo IP a Sketchfab (Epic Games, Inc.) e potenzialmente utilizzando cookie
                      di terze parti. Puoi revocare il consenso in ogni momento da{' '}
                      <em>Cookie & Consensi</em>.
                    </li>
                    <li>
                      <strong className="text-cyan-300">Wikipedia IT/EN (Wikimedia Foundation):</strong>{' '}
                      interrogazione API pubblica per estratti enciclopedici e immagini di auto e motori
                      (con cache locale nel browser per ridurre le chiamate).
                    </li>
                    <li>
                      <strong className="text-cyan-300">NHTSA (USA):</strong> interrogazione delle API
                      pubbliche della National Highway Traffic Safety Administration (
                      <code className="text-zinc-200">api.nhtsa.gov</code>, Stati Uniti) per bollettini di
                      richiamo sicurezza e segnalazioni proprietari sui soli modelli commercializzati
                      negli USA (cache locale 24 ore).
                    </li>
                  </ul>
                </section>

                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setOpenModal('cookies')}
                    className="min-h-[44px] cursor-pointer rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
                  >
                    Gestisci Consensi
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenModal(null)}
                    className="min-h-[44px] cursor-pointer rounded-xl bg-white px-4 py-2 text-xs font-bold text-black hover:bg-zinc-200"
                  >
                    Chiudi
                  </button>
                </div>
              </div>
            )}

            {openModal === 'cookies' && (
              <div className="mt-4 space-y-4 text-xs leading-relaxed text-zinc-300">
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading text-sm font-bold text-white">
                      Archiviazione tecnica locale (necessaria)
                    </span>
                    <span className="font-mono-tech inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      Sempre attiva
                    </span>
                  </div>
                  <p className="mt-1.5 text-zinc-300">
                    Usata solo per salvare il tuo Garage, i tagliandi, le mod e la tua scelta sui
                    consensi nel <code className="text-cyan-200">localStorage</code> del dispositivo.
                    Nessun cookie di profilazione o marketing.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/15 bg-black/50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="font-heading text-sm font-bold text-white">
                        Modelli 3D esterni — Sketchfab
                      </span>
                      <p className="mt-1 text-zinc-400">
                        Se attivo, carica automaticamente gli iframe 3D di Sketchfab trasmettendo il
                        tuo IP a Sketchfab (può usare cookie di terze parti). Se disattivo, viene
                        mostrato il blocco preventivo prima di ogni caricamento.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={consent.sketchfabRemembered}
                      onClick={() => setSketchfabRemembered(!consent.sketchfabRemembered)}
                      className={`min-h-[44px] shrink-0 cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition ${
                        consent.sketchfabRemembered
                          ? 'border border-rose-400/50 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                          : 'bg-cyan-400 text-black hover:bg-cyan-300'
                      }`}
                    >
                      {consent.sketchfabRemembered ? 'Revoca consenso Sketchfab' : 'Attiva Sketchfab'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => setOpenModal('clear_confirm')}
                    className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Cancella tutti i dati locali
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenModal(null)}
                    className="min-h-[44px] cursor-pointer rounded-xl bg-white px-4 py-2 text-xs font-bold text-black hover:bg-zinc-200"
                  >
                    Salva e Chiudi
                  </button>
                </div>
              </div>
            )}

            {openModal === 'clear_confirm' && (
              <div className="mt-4 space-y-4 text-xs leading-relaxed text-zinc-300">
                <div className="flex items-start gap-3 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-rose-100">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                  <div>
                    <p className="font-semibold text-white">
                      Vuoi davvero eliminare tutti i dati salvati localmente?
                    </p>
                    <p className="mt-1 text-rose-200/90">
                      Questa azione svuota completamente <code className="text-white">localStorage</code>{' '}
                      (Garage, manutenzioni, mod, commenti Community, cache API e consenso Sketchfab) e
                      ricarica CarFix allo stato iniziale pulito.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setOpenModal(null)}
                    className="min-h-[44px] cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/10"
                  >
                    Annulla
                  </button>
                  <button
                    type="button"
                    onClick={clearAllAndReload}
                    className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Conferma e cancella tutto
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
