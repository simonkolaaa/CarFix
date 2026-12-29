import { useCallback, useEffect, useRef, useState } from 'react';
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

function pickVisibleSelector(...candidates: string[]): string | undefined {
  for (const sel of candidates) {
    if (isElementActuallyVisible(sel)) return sel;
  }
  return undefined;
}

function getSectionSteps(route: AppRoute, isAuthenticated: boolean): DriveStep[] {
  const isNarrow = typeof window !== 'undefined' && window.innerWidth < 768;

  switch (route) {
    case 'showroom': {
      const filtersSel = pickVisibleSelector(
        '[data-tour="showroom-filters"]',
        '[data-tour="showroom-filters-mobile"]',
      );
      return [
        ...(filtersSel
          ? [
              {
                element: filtersSel,
                popover: {
                  title: 'Showroom 3D · Filtri Rapidi',
                  description: isNarrow
                    ? 'Tocca Cambia Auto per filtrare per gruppo, brand, alimentazione e modello: la selezione si applica subito.'
                    : 'Filtra per gruppo costruttore, brand, alimentazione e modello: la selezione si applica subito senza conferme extra.',
                  side: 'bottom' as const,
                  align: isNarrow ? ('end' as const) : ('start' as const),
                },
              },
            ]
          : []),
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
            title: 'KPI, Costo Reale & Azioni',
            description:
              'Controlla CV, Nm, 0–100, affidabilità e Bollo/Superbollo Italia; poi salva nel Garage, confronta in VS o apri il Simulator.',
            side: isNarrow ? 'top' : 'left',
            align: 'center',
          },
        },
      ];
    }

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
              side: 'bottom',
              align: 'center',
            },
          },
          {
            element: '[data-garage-unlock-btn="true"]',
            popover: {
              title: 'Sblocca in un click',
              description:
                'Clicca qui per aprire l’accesso gratuito e sincronizzare il tuo Garage su Supabase UE.',
              side: 'bottom',
              align: 'center',
            },
          },
          {
            element: '[data-garage-unlock-highlights="true"]',
            popover: {
              title: 'Funzioni Garage Cloud',
              description:
                'Storico tagliandi con km reali, Costo Reale Italia, Curva Dyno Stock vs Mod, Mod Advisor e backup JSON.',
              side: 'top',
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
            align: isNarrow ? 'center' : 'start',
          },
        },
        {
          element:
            pickVisibleSelector('[data-tour="garage-dyno-mods"]', '[data-garage-header-actions="true"]') ??
            '[data-tour="garage-add-car"]',
          popover: {
            title: 'Dyno Stock vs Mod & Cloud Sync',
            description:
              'Osserva la curva coppia/potenza aggiornarsi con le modifiche installate e sincronizza o esporta il Garage in JSON.',
            side: 'top',
            align: 'center',
          },
        },
        {
          element:
            pickVisibleSelector('[data-tour="garage-maintenance"]', '[data-tour="garage-publish"]') ??
            '[data-garage-header-actions="true"]',
          popover: {
            title: 'Tagliandi 7 Categorie & KM Reali',
            description:
              'Inserisci i km esatti dell’intervento e il costo in € per calcolare le prossime scadenze e pubblicare la tua build.',
            side: 'top',
            align: 'center',
          },
        },
      ];

    case 'simulator': {
      const pickerSel = pickVisibleSelector(
        '[data-tour="sim-vehicle-picker"]',
        '[data-tour="sim-selectors-mobile"]',
      );
      return [
        ...(pickerSel
          ? [
              {
                element: pickerSel,
                popover: {
                  title: 'Simulator · Auto & Diagnosi',
                  description: isNarrow
                    ? 'Tocca Scegli Auto & Diagnosi per selezionare vettura e guasti tecnicamente compatibili col suo motore.'
                    : 'Seleziona vettura e diagnosi coerenti col motore reale (inclusi i difetti noti Wiki evidenziati con ★).',
                  side: 'bottom' as const,
                  align: isNarrow ? ('center' as const) : ('start' as const),
                },
              },
            ]
          : []),
        {
          element: '[data-tour="sim-cad-stage"]',
          popover: {
            title: 'Vista Vano Motore & Viewer 3D CAD',
            description:
              'Passa al Viewer 3D CAD in alluminio spazzolato per ispezionare monoblocco e componenti con lettura live al multimetro.',
            side: isNarrow ? 'bottom' : 'right',
            align: 'center',
          },
        },
        {
          element: '[data-tour="sim-bench-tabs"]',
          popover: {
            title: 'Pezzo & Mods · OBD-II · Multimetro',
            description:
              'Seleziona un componente per ispezionarlo nel CAD, monta upgrade, leggi/azzera i codici DTC OBD-II e misura V DC e Ω.',
            side: isNarrow ? 'top' : 'left',
            align: 'center',
          },
        },
      ];
    }

    case 'wiki': {
      const detailVisible = isElementActuallyVisible('[data-tour="wiki-engine-codes"]');
      const filtersVisible = isElementActuallyVisible('[data-tour="wiki-filters"]');

      // Su mobile in vista dettaglio full-screen: 3 step sui contenuti visibili del dettaglio
      if (detailVisible && !filtersVisible) {
        return [
          {
            element: '[data-tour="wiki-detail-back"]',
            popover: {
              title: 'Scheda Motore & Lista',
              description:
                'Stai esplorando la scheda tecnica completa del motore; usa questo pulsante in alto per tornare all’elenco dei 65 motori.',
              side: 'bottom',
              align: 'start',
            },
          },
          {
            element: '[data-tour="wiki-engine-codes"]',
            popover: {
              title: 'Codici Motore (Evita / Consigliato)',
              description:
                'Confronta le sigle esatte da libretto (voce P.5) per capire subito quali varianti comprare e quali evitare.',
              side: 'bottom',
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
      }

      // Su mobile in vista lista Master (dettaglio chiuso): 3 step tutti visibili nella schermata lista
      if (!detailVisible && filtersVisible) {
        return [
          {
            element: '[data-tour="wiki-filters"]',
            popover: {
              title: 'Wiki Motori · Ricerca & Affidabilità',
              description:
                'Cerca per modello, sigla motore o potenza (es. BKC, EB2, M15A-FXE) e filtra tra Hall of Fame e Hall of Shame.',
              side: 'bottom',
              align: 'center',
            },
          },
          {
            element: '[data-tour="wiki-fuel-group-filters"]',
            popover: {
              title: 'Gruppi & Alimentazioni',
              description:
                'Filtra rapidamente per costruttore (VAG, Stellantis, Giapponesi, USA) e carburante (Diesel, Benzina, Ibrido, GPL, EV).',
              side: 'bottom',
              align: 'center',
            },
          },
          {
            element: '[data-tour="wiki-engine-list"]',
            popover: {
              title: '65 Schede Motori IT/EU',
              description:
                'Tocca un motore in lista per aprire codici da libretto (Evita/Consigliato), timeline guasti, Forum & Reddit e richiami.',
              side: 'top',
              align: 'center',
            },
          },
        ];
      }

      // Desktop (lista + dettaglio visibili insieme): 3 step completi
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
    }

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
            align: isNarrow ? 'center' : 'start',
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
  const [generalTourDone, setGeneralTourDone] = useState<boolean>(() => isTourDismissed());

  // Ref sempre aggiornati per evitare closure stantie nei callback asincroni di driver.js
  const activeRouteRef = useRef<AppRoute>(activeRoute);
  activeRouteRef.current = activeRoute;
  const isAuthenticatedRef = useRef<boolean>(isAuthenticated);
  isAuthenticatedRef.current = isAuthenticated;

  // Se l'utente clicca esplicitamente "Non mostrare più" sul Tour Generale,
  // non forziamo il mini-tour sulla sezione corrente subito dopo.
  const suppressAutoSectionForRouteRef = useRef<AppRoute | null>(null);
  const chainTimerRef = useRef<number | null>(null);
  const cancelAutoTimerRef = useRef<number | null>(null);

  const clearPendingTimers = useCallback(() => {
    if (chainTimerRef.current !== null) {
      window.clearTimeout(chainTimerRef.current);
      chainTimerRef.current = null;
    }
    if (cancelAutoTimerRef.current !== null) {
      window.clearTimeout(cancelAutoTimerRef.current);
      cancelAutoTimerRef.current = null;
    }
  }, []);

  const launchSectionTour = useCallback(
    (route: AppRoute, markDismissOnEnd = true) => {
      clearPendingTimers();
      driverRef.current?.destroy();

      const rawSteps = getSectionSteps(route, isAuthenticatedRef.current);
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
        smoothScroll: true,
        allowClose: true,
        overlayOpacity: 0.68,
        stagePadding: 8,
        stageRadius: 16,
        popoverClass: 'carfix-driver-popover',
        nextBtnText: 'Avanti →',
        prevBtnText: '← Indietro',
        doneBtnText: 'Fine ✓',
        progressText: '{{current}} / {{total}}',
        onHighlightStarted: (element) => {
          if (element instanceof HTMLElement) {
            element.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'nearest' });
            window.requestAnimationFrame(() => {
              if (d.isActive()) {
                d.refresh();
              }
            });
          }
        },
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
    [clearPendingTimers],
  );

  const launchGeneralTour = useCallback(() => {
    clearPendingTimers();
    driverRef.current?.destroy();

    let dismissedExplicitly = false;
    let completedToLastStep = false;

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
      onNextClick: (_el, _step, opts) => {
        if (opts.driver.isLastStep()) {
          completedToLastStep = true;
          opts.driver.destroy();
        } else {
          opts.driver.moveNext();
        }
      },
      onDestroyed: () => {
        dismissTourPermanently();
        const currentRoute = activeRouteRef.current;

        if (dismissedExplicitly || !completedToLastStep) {
          // Chiusura esplicita ("Non mostrare più" o X/Esc): non forzare subito il mini-tour
          suppressAutoSectionForRouteRef.current = currentRoute;
          setGeneralTourDone(true);
          return;
        }

        // Completamento regolare sull'ultima scheda: concatena il mini-tour da 3 step dopo ~380ms
        suppressAutoSectionForRouteRef.current = null;
        setGeneralTourDone(true);

        const canAutoChain =
          !(currentRoute === 'garage' && !isAuthenticatedRef.current) &&
          !isSectionTourDismissed(currentRoute);

        if (canAutoChain) {
          if (chainTimerRef.current !== null) {
            window.clearTimeout(chainTimerRef.current);
          }
          chainTimerRef.current = window.setTimeout(() => {
            chainTimerRef.current = null;
            if (driverRef.current?.isActive()) return;
            const latestRoute = activeRouteRef.current;
            if (
              !(latestRoute === 'garage' && !isAuthenticatedRef.current) &&
              !isSectionTourDismissed(latestRoute)
            ) {
              launchSectionTour(latestRoute, true);
            }
          }, 380);
        }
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
              dismissedExplicitly = true;
              suppressAutoSectionForRouteRef.current = activeRouteRef.current;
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
  }, [clearPendingTimers, launchSectionTour]);

  // 1. Avvio automatico Tour Generale alla prima visita dopo fine intro
  useEffect(() => {
    const tryAutoLaunch = () => {
      if (autoLaunchedGeneralRef.current) return;
      if (isTourDismissed()) {
        setGeneralTourDone(true);
        return;
      }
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

  // 2. Listener chiusura tour attivo (es. quando si apre il popover ? in Navbar)
  useEffect(() => {
    const onCloseActive = () => {
      clearPendingTimers();
      if (driverRef.current?.isActive()) {
        driverRef.current.destroy();
      }
    };
    window.addEventListener('carfix:close-active-tour', onCloseActive);
    return () => window.removeEventListener('carfix:close-active-tour', onCloseActive);
  }, [clearPendingTimers]);

  // 3. Avvio automatico Mini-Tour contestuale alla prima visita di ogni sezione
  //    (reagisce anche subito al cambiamento di stato `generalTourDone`)
  useEffect(() => {
    if (
      suppressAutoSectionForRouteRef.current !== null &&
      suppressAutoSectionForRouteRef.current !== activeRoute
    ) {
      suppressAutoSectionForRouteRef.current = null;
    }

    if (!introDone || !generalTourDone) return;
    if (suppressAutoSectionForRouteRef.current === activeRoute) return;
    if (activeRoute === 'garage' && !isAuthenticated) return;
    if (isSectionTourDismissed(activeRoute)) return;
    if (chainTimerRef.current !== null) return;

    const timer = window.setTimeout(() => {
      cancelAutoTimerRef.current = null;
      if (driverRef.current?.isActive()) return;
      if (isSectionTourDismissed(activeRoute)) return;
      launchSectionTour(activeRoute, true);
    }, 400);
    cancelAutoTimerRef.current = timer;

    return () => {
      window.clearTimeout(timer);
      if (cancelAutoTimerRef.current === timer) cancelAutoTimerRef.current = null;
    };
  }, [activeRoute, introDone, generalTourDone, isAuthenticated, launchSectionTour]);

  // 4. Riavvio manuale Tour Generale dal popover ? in Navbar
  useEffect(() => {
    if (restartNonce > 0) {
      launchGeneralTour();
    }
  }, [restartNonce, launchGeneralTour]);

  // 5. Riavvio manuale Mini-Tour della sezione corrente dal popover ? in Navbar
  useEffect(() => {
    if (sectionTourNonce > 0) {
      suppressAutoSectionForRouteRef.current = null;
      launchSectionTour(activeRoute, true);
    }
  }, [sectionTourNonce, activeRoute, launchSectionTour]);

  useEffect(() => {
    return () => {
      clearPendingTimers();
      driverRef.current?.destroy();
    };
  }, [clearPendingTimers]);

  return null;
}
