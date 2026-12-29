import { useCallback, useEffect, useRef } from 'react';
import { driver, type DriveStep, type Driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import type { AppRoute } from '../core/types';

export const TOUR_DISMISSED_KEY = 'carfix_tour_dismissed_v1';

export function getSectionTourKey(route: AppRoute): string {
  return `carfix_section_tour_${route}`;
}

export function isTourDismissed(): boolean {
  try {
    return localStorage.getItem(TOUR_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissTourPermanently(): void {
  try {
    localStorage.setItem(TOUR_DISMISSED_KEY, '1');
  } catch {
    // ignore
  }
}

export function isSectionTourDismissed(route: AppRoute): boolean {
  try {
    return localStorage.getItem(getSectionTourKey(route)) === '1';
  } catch {
    return false;
  }
}

export function dismissSectionTourPermanently(route: AppRoute): void {
  try {
    localStorage.setItem(getSectionTourKey(route), '1');
  } catch {
    // ignore
  }
}

interface GuidedTourProps {
  activeRoute: AppRoute;
  isAuthenticated: boolean;
  restartNonce: number;
  sectionTourNonce: number;
  introDone: boolean;
}

function isElementActuallyVisible(selector?: string | Element | (() => Element)): boolean {
  if (!selector || typeof selector !== 'string') return true;
  const el = document.querySelector(selector);
  if (!el) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function getSectionSteps(route: AppRoute, isAuthenticated: boolean): DriveStep[] {
  switch (route) {
    case 'showroom':
      return [
        {
          element: '[data-tour="showroom-filters"]',
          popover: {
            title: 'Showroom 3D · Filtri Rapidi',
            description:
              'Filtra per gruppo costruttore, brand, alimentazione e modello: la selezione si applica subito senza conferme extra.',
            side: 'bottom',
            align: 'start',
          },
        },
        {
          element: '[data-tour="showroom-viewer"]',
          popover: {
            title: 'Palco 3D & Focus',
            description:
              'Esplora il modello 3D verificato per telaio, usa Reset Camera o attiva Focus 3D per allargare la visuale a tutto schermo.',
            side: 'bottom',
            align: 'center',
          },
        },
        {
          element: '[data-tour="showroom-kpi"]',
          popover: {
            title: 'KPI & Costo Reale Italia',
            description:
              'Potenza, coppia, 0–100 km/h, affidabilità del motore e stima immediata di Bollo, Superbollo e carburante in Italia.',
            side: 'left',
            align: 'center',
          },
        },
        {
          element: '[data-tour="showroom-actions"]',
          popover: {
            title: 'Azioni Rapide',
            description:
              'Salva l’auto nel tuo Garage Cloud (richiede accesso), confrontala testa-a-testa in VS oppure aprila nel Simulator e nella Wiki.',
            side: 'top',
            align: 'center',
          },
        },
      ];

    case 'compare':
      return [
        {
          element: '[data-tour="vs-pickers"]',
          popover: {
            title: 'Confronto VS · Sfida A vs Sfida B',
            description:
              'Scegli le 2 auto con il selettore ordinato Brand → Modello & Motore e imposta percorrenza annua e chilometraggio di riferimento.',
            side: 'bottom',
            align: 'center',
          },
        },
        {
          element: '[data-tour="vs-verdict"]',
          popover: {
            title: 'Verdetto Finale',
            description:
              'Sintesi immediata del punteggio complessivo tra prestazioni, affidabilità, classe Euro/ZTL e costi annui reali.',
            side: 'bottom',
            align: 'center',
          },
        },
        {
          element: '[data-tour="vs-scores"]',
          popover: {
            title: 'Punteggi, Prestazioni & Costo Reale',
            description:
              'Confronta affidabilità 0–100, rapporto peso/potenza, Bollo + Superbollo Italia e manutenzioni critiche affiancate.',
            side: 'top',
            align: 'center',
          },
        },
      ];

    case 'garage':
      if (!isAuthenticated) {
        return [
          {
            element: '[data-garage-locked-gate="true"]',
            popover: {
              title: 'Il Mio Garage Protetto',
              description:
                'Accedi con Google, GitHub o Email per salvare la tua auto reale, sbloccare storico tagliandi, Dyno, Mod Advisor e Cloud Sync.',
              side: 'top',
              align: 'center',
            },
          },
          {
            element: '[data-garage-unlock-btn="true"]',
            popover: {
              title: 'Sblocca in un click',
              description:
                'Clicca qui per aprire l’accesso gratuito e sincronizzare il tuo Garage su carfix_user_state.',
              side: 'bottom',
              align: 'center',
            },
          },
        ];
      }
      return [
        {
          element: '[data-tour="garage-add-car"]',
          popover: {
            title: 'Aggiungi la tua Auto',
            description:
              'Usa il VehiclePicker ordinato per registrare la tua vettura personale con chilometraggio e cambio reali.',
            side: 'bottom',
            align: 'start',
          },
        },
        {
          element: '[data-tour="garage-dyno-mods"]',
          popover: {
            title: 'Dyno Stock vs Mod & Costo Reale',
            description:
              'Osserva la curva coppia/potenza aggiornarsi con le modifiche installate e monitora Bollo, Superbollo e carburante.',
            side: 'top',
            align: 'center',
          },
        },
        {
          element: '[data-tour="garage-maintenance"]',
          popover: {
            title: 'Tagliandi 7 Categorie & KM',
            description:
              'Segna gli interventi effettuati per tenere sotto controllo distribuzione, olio, cambio, freni e scadenze.',
            side: 'top',
            align: 'center',
          },
        },
        {
          element: '[data-tour="garage-publish"]',
          popover: {
            title: 'Pubblica nella Community',
            description:
              'Condividi la tua build reale in Build & Mod oppure esporta/sincronizza in cloud in qualsiasi momento.',
            side: 'bottom',
            align: 'center',
          },
        },
      ];

    case 'simulator':
      return [
        {
          element: '[data-tour="sim-vehicle-picker"]',
          popover: {
            title: 'Simulator · Scegli l’Auto',
            description:
              'Seleziona qualsiasi vettura con Brand → Modello & Motore: architettura cilindri, componenti e telemetria si adattano al motore reale.',
            side: 'bottom',
            align: 'start',
          },
        },
        {
          element: '[data-tour="sim-diagnosis"]',
          popover: {
            title: 'Diagnosi Coerenti col Motore',
            description:
              'Simula solo guasti tecnicamente compatibili con il powertrain scelto (inclusi i difetti noti Wiki evidenziati con ★).',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '[data-tour="sim-cad-stage"]',
          popover: {
            title: 'Vista Vano Motore & Viewer 3D CAD',
            description:
              'Passa al Viewer 3D CAD in alluminio spazzolato per ispezionare monoblocco e componenti con lettura live al multimetro.',
            side: 'right',
            align: 'center',
          },
        },
        {
          element: '[data-tour="sim-bench-tabs"]',
          popover: {
            title: 'Pezzo & Mods · OBD-II · Multimetro',
            description:
              'Seleziona un componente per ispezionarlo nel CAD, monta upgrade, leggi/azzera i codici DTC OBD-II e misura V DC e Ω.',
            side: 'left',
            align: 'center',
          },
        },
      ];

    case 'wiki':
      return [
        {
          element: '[data-tour="wiki-filters"]',
          popover: {
            title: 'Wiki Motori · Ricerca & Affidabilità',
            description:
              'Cerca per modello, sigla motore o potenza (es. BKC, EB2, 1.3 MJT 75) e filtra tra Hall of Fame e Hall of Shame.',
            side: 'bottom',
            align: 'center',
          },
        },
        {
          element: '[data-tour="wiki-engine-codes"]',
          popover: {
            title: 'Codici Motore (Evita / Attenzione / Consigliato)',
            description:
              'Confronta le sigle esatte da libretto (voce P.5) per capire subito quali varianti comprare e quali evitare.',
            side: 'top',
            align: 'center',
          },
        },
        {
          element: '[data-tour="wiki-forum-reddit"]',
          popover: {
            title: 'Box Forum & Reddit',
            description:
              'Sintesi pratica e verificata dei consigli tecnici più utili da officine e proprietari per quel motore.',
            side: 'top',
            align: 'center',
          },
        },
      ];

    case 'euro':
      return [
        {
          element: '[data-euro-global-fuel-bar="true"]',
          popover: {
            title: 'Filtro Alimentazione Globale',
            description:
              'Scegli Benzina, Diesel, GPL/Metano, Ibrido o Elettrico in cima: il profilo inquinamento e tutta la pagina si aggiornano subito.',
            side: 'bottom',
            align: 'center',
          },
        },
        {
          element: '[data-euro-fuel-limits="true"]',
          popover: {
            title: 'Limiti Euro 0 → 7 Dinamici',
            description:
              'Confronta i limiti reali di CO, NOx e Particolato (PM/PN) e i dispositivi richiesti per la classe Euro e l’alimentazione scelte.',
            side: 'top',
            align: 'center',
          },
        },
        {
          element: '[data-italy-ztl-minimap="true"]',
          popover: {
            title: 'Minimappa Italia ZTL (Regione → Città)',
            description:
              'Clicca una delle 20 regioni o seleziona Regione → Città per il semaforo 2026 (Area B Milano, DL 167/2026 Bacino Padano, deroghe MoVe-In/CRS).',
            side: 'top',
            align: 'center',
          },
        },
      ];

    case 'community':
      return [
        {
          element: '[data-tour="community-filters"]',
          popover: {
            title: 'Build & Mod · Filtri Rapidi',
            description:
              'Filtra le build per tag o passa alla Guida Modifiche per scoprire costi, sound, prestazioni e legalità in Italia.',
            side: 'bottom',
            align: 'start',
          },
        },
        {
          element: '[data-tour="community-builds-grid"]',
          popover: {
            title: 'Dettagli Mod & Prova in 3D',
            description:
              'Clicca sui chip mod di una build per leggere cosa cambia davvero e apri la configurazione nello Showroom 3D.',
            side: 'top',
            align: 'center',
          },
        },
        {
          element: '[data-tour="community-actions"]',
          popover: {
            title: 'Voti, Commenti & Pubblicazione Live',
            description:
              'Accedi con il tuo account gratuito per votare, commentare e pubblicare le tue build dal Garage nella Community reale.',
            side: 'top',
            align: 'center',
          },
        },
      ];
  }
}

export function GuidedTour({
  activeRoute,
  isAuthenticated,
  restartNonce,
  sectionTourNonce,
  introDone,
}: GuidedTourProps) {
  const driverRef = useRef<Driver | null>(null);
  const autoLaunchedGeneralRef = useRef(false);

  const launchGeneralTour = useCallback(() => {
    driverRef.current?.destroy();

    const welcomeStep: DriveStep = {
      popover: {
        title: 'Benvenuto su CarFix!',
        description:
          'Esplora 135 auto in 3D, confronta prestazioni e costi reali in Italia, testa motori nel Simulator CAD e consulta la Wiki Affidabilità. Tutto funziona subito da ospite; con l’account gratuito (Email, Google o GitHub) sblocchi Il Mio Garage Cloud e la Community live.',
        align: 'center',
      },
    };

    const mobileMenuStep: DriveStep = {
      element: '[data-tour="mobile-menu-trigger"]',
      popover: {
        title: 'Menu Sezioni',
        description:
          'Tocca le tre linee (☰) per accedere a tutte le sezioni: Showroom 3D, VS, Il Mio Garage, Simulator, Wiki Motori, Euro 0→7 e Build & Mod.',
        side: 'bottom',
        align: 'end',
      },
    };

    const desktopNavSteps: DriveStep[] = [
      {
        element: '[data-tour-step="showroom-vs"]',
        popover: {
          title: 'Showroom 3D & Confronto VS',
          description:
            'Seleziona marca, alimentazione e generazione per esplorare il modello verificato per telaio, attivare Focus 3D e confrontare 2 auto testa-a-testa in modalità VS.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour-step="garage-dyno"]',
        popover: {
          title: 'Il Mio Garage & Dyno',
          description:
            'Accedi gratuitamente per salvare la tua auto reale, monitorare le 7 categorie di manutenzione, usare il Mod Advisor (+CV/+Nm) e vedere la curva Dyno Stock vs Mod in cloud.',
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '[data-tour-step="simulator"]',
        popover: {
          title: 'Engine Bay Simulator',
          description:
            'Scegli qualsiasi auto, simula solo guasti coerenti con il suo motore, alterna Vista Vano Motore e Viewer 3D CAD stile scansione laser e osserva la curva Dyno in tempo reale.',
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '[data-tour-step="wiki-community"]',
        popover: {
          title: 'Wiki Motori, Euro 0→7 & Build',
          description:
            'Scopri i codici motore migliori/da evitare, controlla la Minimappa Italia ZTL 2026 e condividi build nella Community. Premi ? nella navbar per rilanciare la guida di ogni sezione!',
          side: 'bottom',
          align: 'end',
        },
      },
    ];

    const isMobileHamburgerVisible = isElementActuallyVisible('[data-tour="mobile-menu-trigger"]');
    const visibleDesktopSteps = desktopNavSteps.filter((st) =>
      isElementActuallyVisible(st.element),
    );
    const generalSteps: DriveStep[] = isMobileHamburgerVisible
      ? [welcomeStep, mobileMenuStep, ...visibleDesktopSteps]
      : [welcomeStep, ...visibleDesktopSteps];

    const d = driver({
      showProgress: true,
      animate: true,
      allowClose: true,
      overlayOpacity: 0.72,
      stagePadding: 8,
      stageRadius: 16,
      popoverClass: 'carfix-driver-popover',
      nextBtnText: 'Avanti →',
      prevBtnText: '← Indietro',
      doneBtnText: 'Fine ✓',
      progressText: '{{current}} / {{total}}',
      onDestroyed: () => {
        dismissTourPermanently();
      },
      onPopoverRender: (popover, { state }) => {
        const idx = state.activeIndex ?? 0;
        if (idx === 0) {
          popover.previousButton.style.display = 'none';
          popover.nextButton.innerText = 'Inizia →';

          const footer = popover.footer;
          if (!footer.querySelector('[data-carfix-tour-dismiss="true"]')) {
            const dismissBtn = document.createElement('button');
            dismissBtn.type = 'button';
            dismissBtn.setAttribute('data-carfix-tour-dismiss', 'true');
            dismissBtn.textContent = 'Non mostrare più';
            dismissBtn.className = 'carfix-tour-dismiss-btn';
            dismissBtn.addEventListener('click', () => {
              dismissTourPermanently();
              d.destroy();
            });
            footer.prepend(dismissBtn);
          }
        } else {
          popover.previousButton.style.display = '';
        }
      },
      steps: generalSteps,
    });

    driverRef.current = d;
    d.drive();
  }, []);

  const launchSectionTour = useCallback(
    (route: AppRoute, markDismissOnEnd = true) => {
      driverRef.current?.destroy();
      const rawSteps = getSectionSteps(route, isAuthenticated);
      const visibleSteps = rawSteps.filter((st) => isElementActuallyVisible(st.element));
      const stepsToRun: DriveStep[] =
        visibleSteps.length > 0
          ? visibleSteps
          : [
              {
                popover: {
                  title: `Guida sezione · ${route.toUpperCase()}`,
                  description:
                    'Usa i filtri in alto per scegliere la tua configurazione ed esplorare tutti gli strumenti di questa sezione.',
                  align: 'center',
                },
              },
            ];

      const d = driver({
        showProgress: true,
        animate: true,
        allowClose: true,
        overlayOpacity: 0.68,
        stagePadding: 8,
        stageRadius: 16,
        popoverClass: 'carfix-driver-popover',
        nextBtnText: 'Avanti →',
        prevBtnText: '← Indietro',
        doneBtnText: 'Fine ✓',
        progressText: '{{current}} / {{total}}',
        onDestroyed: () => {
          if (markDismissOnEnd) {
            dismissSectionTourPermanently(route);
          }
        },
        onPopoverRender: (popover, { state }) => {
          const idx = state.activeIndex ?? 0;
          if (idx === 0) {
            popover.previousButton.style.display = 'none';
            const footer = popover.footer;
            if (!footer.querySelector('[data-carfix-section-tour-dismiss="true"]')) {
              const dismissBtn = document.createElement('button');
              dismissBtn.type = 'button';
              dismissBtn.setAttribute('data-carfix-section-tour-dismiss', 'true');
              dismissBtn.textContent = 'Non mostrare più';
              dismissBtn.className = 'carfix-tour-dismiss-btn';
              dismissBtn.addEventListener('click', () => {
                dismissSectionTourPermanently(route);
                d.destroy();
              });
              footer.prepend(dismissBtn);
            }
          } else {
            popover.previousButton.style.display = '';
          }
        },
        steps: stepsToRun,
      });

      driverRef.current = d;
      d.drive();
    },
    [isAuthenticated],
  );

  // 1. Avvio automatico Tour Generale alla prima visita dopo fine intro
  useEffect(() => {
    const tryAutoLaunch = () => {
      if (autoLaunchedGeneralRef.current) return;
      if (isTourDismissed()) return;
      const played = Boolean(
        (window as unknown as { __carfixIntroPlayed?: boolean }).__carfixIntroPlayed,
      );
      if (!introDone && !played) return;
      autoLaunchedGeneralRef.current = true;
      window.setTimeout(() => {
        launchGeneralTour();
      }, 320);
    };

    tryAutoLaunch();
    const onIntroDone = () => tryAutoLaunch();
    window.addEventListener('carfix:intro-done', onIntroDone);
    return () => {
      window.removeEventListener('carfix:intro-done', onIntroDone);
    };
  }, [introDone, launchGeneralTour]);

  // 2. Avvio automatico Mini-Tour contestuale SOLO alla prima visita di una sezione (dopo che il Tour Generale è completato/saltato)
  const cancelAutoTimerRef = useRef<number | null>(null);
  useEffect(() => {
    const onCloseActive = () => {
      if (cancelAutoTimerRef.current !== null) {
        window.clearTimeout(cancelAutoTimerRef.current);
        cancelAutoTimerRef.current = null;
      }
      if (driverRef.current?.isActive()) {
        driverRef.current.destroy();
      }
    };
    window.addEventListener('carfix:close-active-tour', onCloseActive);
    return () => window.removeEventListener('carfix:close-active-tour', onCloseActive);
  }, []);

  useEffect(() => {
    if (!introDone) return;
    if (!isTourDismissed()) return;
    if (activeRoute === 'garage' && !isAuthenticated) return;
    if (isSectionTourDismissed(activeRoute)) return;

    const timer = window.setTimeout(() => {
      cancelAutoTimerRef.current = null;
      // Non sovrapporre se un tour è già attivo
      if (driverRef.current?.isActive()) return;
      launchSectionTour(activeRoute, true);
    }, 450);
    cancelAutoTimerRef.current = timer;

    return () => {
      window.clearTimeout(timer);
      if (cancelAutoTimerRef.current === timer) cancelAutoTimerRef.current = null;
    };
  }, [activeRoute, introDone, isAuthenticated, launchSectionTour]);

  // 3. Riavvio manuale Tour Generale dal popover ? in Navbar
  useEffect(() => {
    if (restartNonce > 0) {
      launchGeneralTour();
    }
  }, [restartNonce, launchGeneralTour]);

  // 4. Riavvio manuale Mini-Tour della sezione corrente dal popover ? in Navbar
  useEffect(() => {
    if (sectionTourNonce > 0) {
      launchSectionTour(activeRoute, true);
    }
  }, [sectionTourNonce, activeRoute, launchSectionTour]);

  useEffect(() => {
    return () => {
      driverRef.current?.destroy();
    };
  }, []);

  return null;
}
