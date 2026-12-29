import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Car,
  Compass,
  Cpu,
  Flame,
  Gauge,
  Github,
  Globe,
  HelpCircle,
  Lock,
  LogIn,
  Map,
  Menu,
  ShieldCheck,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import type { AppRoute } from '../core/types';

interface NavbarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  garageCount: number;
  userDisplayName: string;
  isAuthenticated: boolean;
  onOpenAuth: () => void;
  onRestartTour: () => void;
  onStartSectionTour: () => void;
}

const NAV_ITEMS: Array<{
  id: AppRoute;
  label: string;
  shortLabel: string;
  icon: typeof Car;
  tourStep?: string;
}> = [
  { id: 'showroom', label: 'Showroom 3D', shortLabel: 'Showroom', icon: Car, tourStep: 'showroom-vs' },
  { id: 'compare', label: 'VS', shortLabel: 'VS', icon: ArrowLeftRight },
  { id: 'garage', label: 'Il Mio Garage', shortLabel: 'Garage', icon: Wrench, tourStep: 'garage-dyno' },
  { id: 'simulator', label: 'Simulator', shortLabel: 'Simulator', icon: Cpu, tourStep: 'simulator' },
  { id: 'wiki', label: 'Wiki Motori', shortLabel: 'Wiki', icon: Flame, tourStep: 'wiki-community' },
  { id: 'euro', label: 'Euro 0 → 7', shortLabel: 'Euro', icon: ShieldCheck },
  { id: 'community', label: 'Build & Mod', shortLabel: 'Build', icon: Users },
];

export function Navbar({
  activeRoute,
  onNavigate,
  garageCount,
  userDisplayName,
  isAuthenticated,
  onOpenAuth,
  onRestartTour,
  onStartSectionTour,
}: NavbarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [helpMenuOpen, setHelpMenuOpen] = useState(false);
  const helpMenuRef = useRef<HTMLDivElement>(null);
  const mobileHelpMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDrawerOpen(false);
    setHelpMenuOpen(false);
  }, [activeRoute]);

  useEffect(() => {
    const onHash = () => {
      setDrawerOpen(false);
      setHelpMenuOpen(false);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!helpMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const inDesktop = helpMenuRef.current?.contains(target) ?? false;
      const inMobile = mobileHelpMenuRef.current?.contains(target) ?? false;
      if (!inDesktop && !inMobile) {
        setHelpMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHelpMenuOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [helpMenuOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen]);

  const activeItem = NAV_ITEMS.find((item) => item.id === activeRoute) ?? NAV_ITEMS[0];

  const handleSelectRoute = (nextRoute: AppRoute) => {
    setDrawerOpen(false);
    onNavigate(nextRoute);
  };

  return (
    <>
      {/* Maschera superiore opaca + gradiente scuro dietro la navbar floating (z-[40]) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[39] h-24 bg-gradient-to-b from-[#08080b] via-[#08080b]/95 to-transparent sm:h-28"
      />

      <header
        className="pointer-events-none fixed inset-x-0 top-0 z-[40] px-3 pb-3 sm:px-6"
        style={{ paddingTop: 'calc(0.75rem + env(safe-area-inset-top, 0px))' }}
      >
        <div className="glass-hud pointer-events-auto mx-auto flex max-w-7xl items-center justify-between gap-2 rounded-2xl px-3 py-1.5 sm:px-4 sm:py-2">
          <button
            type="button"
            onClick={() => handleSelectRoute('showroom')}
            className="flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 text-left"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-black shadow-lg shadow-cyan-500/20">
              <Gauge className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display block text-base font-bold tracking-tight text-white">
                CarFix
              </span>
              <span className="font-mono-tech block text-[9px] uppercase tracking-[0.2em] text-cyan-300/90">
                By Simon Kola
              </span>
            </div>
          </button>

          {/* Navigazione Desktop (>= md) */}
          <nav aria-label="Navigazione principale" className="hidden items-center gap-0.5 md:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-tour-step={item.tourStep}
                  onClick={() => handleSelectRoute(item.id)}
                  className={`flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-2 py-2 text-xs font-medium whitespace-nowrap transition xl:px-2.5 ${
                    active
                      ? 'bg-white text-black shadow-md'
                      : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden xl:inline">{item.label}</span>
                  <span className="xl:hidden">{item.shortLabel}</span>
                  {item.id === 'garage' && !isAuthenticated && (
                    <Lock
                      aria-label="Garage protetto da accesso"
                      className={`h-3 w-3 shrink-0 ${active ? 'text-black/75' : 'text-amber-300/90'}`}
                    />
                  )}
                  {item.id === 'garage' && isAuthenticated && garageCount > 0 && (
                    <span
                      className={`font-mono-tech rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active ? 'bg-black text-white' : 'bg-cyan-500/20 text-cyan-300'
                      }`}
                    >
                      {garageCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Azioni Desktop: ? Popover Tour + Auth/Profilo + Portfolio */}
          <div className="hidden items-center gap-1.5 md:flex">
            <div ref={helpMenuRef} className="relative">
              <button
                type="button"
                data-navbar-help-btn="true"
                aria-label="Apri menu guide e tutorial"
                aria-expanded={helpMenuOpen}
                aria-haspopup="menu"
                title="Guide e Tutorial CarFix"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('carfix:close-active-tour'));
                  setHelpMenuOpen((v) => !v);
                }}
                className={`flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-xl border transition ${
                  helpMenuOpen
                    ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                    : 'border-white/15 bg-white/5 text-zinc-200 hover:border-cyan-400/50 hover:text-cyan-200'
                }`}
              >
                <HelpCircle className="h-4 w-4" />
              </button>

              {helpMenuOpen && (
                <div
                  role="menu"
                  data-navbar-help-popover="true"
                  className="glass-hud absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-cyan-400/30 bg-[#0b0d14]/95 p-1.5 shadow-2xl backdrop-blur-xl"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setHelpMenuOpen(false);
                      onStartSectionTour();
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-white transition hover:bg-cyan-500/15 hover:text-cyan-200"
                  >
                    <Map className="h-4 w-4 shrink-0 text-cyan-400" />
                    <div>
                      <span className="block">Guida di questa sezione</span>
                      <span className="font-mono-tech block text-[9px] font-normal text-zinc-400">
                        Mini-tour · {activeItem.label}
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setHelpMenuOpen(false);
                      onRestartTour();
                    }}
                    className="mt-0.5 flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-zinc-200 transition hover:bg-white/10 hover:text-white"
                  >
                    <Compass className="h-4 w-4 shrink-0 text-amber-300" />
                    <div>
                      <span className="block">Tour generale CarFix</span>
                      <span className="font-mono-tech block text-[9px] font-normal text-zinc-400">
                        Panoramica completa 5 step
                      </span>
                    </div>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenAuth}
              className={`flex min-h-[40px] max-w-[165px] cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                isAuthenticated
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                  : 'border-cyan-400/35 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25'
              }`}
            >
              {isAuthenticated ? (
                <>
                  <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  <span className="truncate">{userDisplayName}</span>
                </>
              ) : (
                <>
                  <LogIn className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                  <span>Accedi</span>
                </>
              )}
            </button>

            <a
              href="https://simonkolaaa.github.io/"
              target="_blank"
              rel="noreferrer"
              title="Portfolio di Simon Kola"
              className="font-mono-tech hidden min-h-[40px] items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-[11px] uppercase tracking-wider text-zinc-200 transition hover:border-cyan-400/50 hover:text-cyan-200 2xl:flex"
            >
              <Globe className="h-3.5 w-3.5 text-cyan-400" />
              Portfolio
            </a>
          </div>

          {/* Controlli Mobile (< md): badge sezione + ? popover + hamburger >= 44x44px */}
          <div ref={mobileHelpMenuRef} className="relative flex items-center gap-1.5 md:hidden">
            <span className="font-mono-tech max-w-[105px] truncate rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-200">
              {activeItem.shortLabel}
            </span>
            <button
              type="button"
              data-navbar-help-btn="true"
              aria-label="Apri menu guide e tutorial"
              aria-expanded={helpMenuOpen}
              onClick={() => {
                window.dispatchEvent(new CustomEvent('carfix:close-active-tour'));
                setHelpMenuOpen((v) => !v);
              }}
              className={`flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border transition ${
                helpMenuOpen
                  ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                  : 'border-white/15 bg-white/5 text-zinc-200 hover:border-cyan-400/50'
              }`}
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            {helpMenuOpen && (
              <div
                role="menu"
                data-navbar-help-popover="true"
                className="glass-hud absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-cyan-400/30 bg-[#0b0d14]/95 p-1.5 shadow-2xl backdrop-blur-xl"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setHelpMenuOpen(false);
                    onStartSectionTour();
                  }}
                  className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-white transition hover:bg-cyan-500/15 hover:text-cyan-200"
                >
                  <Map className="h-4 w-4 shrink-0 text-cyan-400" />
                  <div>
                    <span className="block">Guida di questa sezione</span>
                    <span className="font-mono-tech block text-[9px] font-normal text-zinc-400">
                      Mini-tour · {activeItem.label}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setHelpMenuOpen(false);
                    onRestartTour();
                  }}
                  className="mt-0.5 flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-zinc-200 transition hover:bg-white/10 hover:text-white"
                >
                  <Compass className="h-4 w-4 shrink-0 text-amber-300" />
                  <div>
                    <span className="block">Tour generale CarFix</span>
                    <span className="font-mono-tech block text-[9px] font-normal text-zinc-400">
                      Panoramica generale
                    </span>
                  </div>
                </button>
              </div>
            )}
            <button
              type="button"
              data-tour="mobile-menu-trigger"
              aria-label={drawerOpen ? 'Chiudi menu di navigazione' : 'Apri menu di navigazione'}
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setDrawerOpen((v) => !v)}
              className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:border-cyan-400/50 hover:bg-white/15"
            >
              {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Drawer Hamburger Mobile (< md) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm md:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu di navigazione"
            onClick={(e) => e.stopPropagation()}
            className="glass-hud ml-auto flex h-full w-[min(86vw,320px)] flex-col justify-between overflow-y-auto border-l border-white/15 px-4 shadow-2xl"
            style={{
              paddingTop: 'calc(1rem + env(safe-area-inset-top, 0px))',
              paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))',
            }}
          >
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-black">
                    <Gauge className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="font-display block text-base font-bold text-white">
                      CarFix
                    </span>
                    <span className="font-mono-tech block text-[9px] uppercase tracking-[0.2em] text-cyan-300">
                      Menu Sezioni
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Chiudi menu di navigazione"
                  onClick={() => setDrawerOpen(false)}
                  className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/5 text-zinc-200 hover:bg-white/15 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Account / Profilo nel drawer mobile */}
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenAuth();
                  }}
                  className={`flex min-h-[46px] w-full cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
                    isAuthenticated
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-cyan-400/40 bg-cyan-500/15 text-cyan-100'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {isAuthenticated ? (
                      <UserCheck className="h-4 w-4 shrink-0 text-emerald-300" />
                    ) : (
                      <LogIn className="h-4 w-4 shrink-0 text-cyan-300" />
                    )}
                    <span className="truncate">
                      {isAuthenticated ? userDisplayName : 'Accedi / Registrati'}
                    </span>
                  </span>
                  <span className="font-mono-tech text-[10px] uppercase opacity-75">
                    {isAuthenticated ? 'Profilo' : 'Opzionale'}
                  </span>
                </button>
              </div>

              <nav aria-label="Navigazione mobile" className="mt-3 flex flex-col gap-1.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeRoute === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectRoute(item.id)}
                      className={`flex min-h-[46px] w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2 text-left text-sm font-semibold transition ${
                        active
                          ? 'bg-white text-black shadow-md'
                          : 'border border-white/5 bg-white/5 text-zinc-200 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {item.id === 'garage' && !isAuthenticated && (
                        <Lock
                          aria-label="Garage protetto da accesso"
                          className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-black/75' : 'text-amber-300'}`}
                        />
                      )}
                      {item.id === 'garage' && isAuthenticated && garageCount > 0 && (
                        <span
                          className={`font-mono-tech rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            active ? 'bg-black text-white' : 'bg-cyan-500/20 text-cyan-300'
                          }`}
                        >
                          {garageCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
              <a
                href="https://simonkolaaa.github.io/"
                target="_blank"
                rel="noreferrer"
                className="font-mono-tech flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-3 py-2 text-xs uppercase tracking-wider text-cyan-200 hover:bg-cyan-500/20"
              >
                <Globe className="h-4 w-4 text-cyan-400" />
                Portfolio · Simon Kola
              </a>
              <a
                href="https://github.com/simonkolaaa"
                target="_blank"
                rel="noreferrer"
                className="font-mono-tech flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs uppercase tracking-wider text-zinc-200 hover:border-cyan-400/50 hover:text-cyan-200"
              >
                <Github className="h-4 w-4 text-cyan-400" />
                GitHub · Simon Kola
              </a>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
