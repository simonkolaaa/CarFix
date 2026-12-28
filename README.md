# CarFix · By Simon Kola

Showroom 3D con **135 configurazioni raggruppate per `chassisId`** (*GLB locale* → *Sketchfab verificato dietro Consent Gate* → *Studio Foto HD*), **Modalità VS testa-a-testa**, **Calcolatore Costo Reale Italia** (Bollo, Superbollo e Carburante), **Garage 3D con Banco Prova Dyno, Piano Manutenzione con km reali intervento & Cloud Sync Supabase**, **Engine Bay Simulator** (*Vista Vano Motore* | **Viewer 3D CAD alluminio spazzolato** su sfondo scuro `#0a0f18` con 18 `.glb` Draco locali per tutti i layout motore e componenti, comprese 5 scansioni laser Artec 3D CC BY 4.0, e diagnosi dinamiche per motore/alimentazione), **Wiki Motori & Affidabilità** (65 schede tecniche IT/EU), **Guida Euro 0→7 con Filtro Alimentazione globale, Profilo Inquinamento e Minimappa Italia ZTL 2026 in SVG locale**, **Community reale** e **Tutorial guidato `driver.js`**.

Sito / Demo: **[https://simonkolaaa.github.io/CarFix/](https://simonkolaaa.github.io/CarFix/)** · Portfolio: **[simonkolaaa.github.io](https://simonkolaaa.github.io/)** · Licenza: [MIT](LICENSE)

## Com'è fatto

```text
[Intro WebGL + GuidedTour driver.js]
           |
           v
[Showroom 3D (chassisId + KPI above-the-fold)] <--> [Modalità VS + Costo Reale Italia]
           |
   +-------+--------------------+--------------------+
   v                            v                    v
[Garage 3D + Dyno + Sync] [Simulator CAD 3D + Diagnosi] [Wiki Motori & Euro 0→7 ZTL SVG]
```

- **Local-First libero + Il Mio Garage & Community protetti da Account (Supabase UE Francoforte)**: Showroom 3D, VS, Costo Reale, Simulator CAD, Wiki Motori ed Euro 0→7 sono al **100% utilizzabili da ospite**. L’accesso gratuito (**Email + Google + GitHub OAuth**) sblocca **Il Mio Garage** (con `VehiclePicker`, Piano Manutenzione a 7 categorie con **km reali intervento** e modifica rapida di km/costo, Dyno Stock vs Mod e Cloud Sync su `carfix_user_state`) e Build/Upvote/Commenti live nella Community, con cancellazione account GDPR (`delete_my_account`).
- **Tutorial contestuali `driver.js`**: oltre al **Tour Generale** al primo ingresso, ogni sezione dispone di un **mini-tour dedicato** (salvato in `carfix_section_tour_<id>`), rilanciabile in qualsiasi momento dal micro-popover `?` in navbar (*Guida di questa sezione* | *Tour generale CarFix*).
- **GDPR & ePrivacy**: Consent Gate preventivo per Sketchfab (zero `<iframe>` prima del consenso), **font 100% self-hosted** (`@fontsource/*`), cache API locale in **IndexedDB** (TTL/LRU), Privacy Policy aggiornata e `Cancella tutti i dati locali`.
- **Architettura 3D pulita per `chassisId`** ([docs/3d-models-audit.md](docs/3d-models-audit.md)): priorità `public/models/<chassisId>.glb` → singolo UID Sketchfab verificato (rimossi modelli rotti/smontati e Panda 141 errata) → **Fallback Studio Foto HD** con pulsante diretto al Motore 3D.
- **3 Espansioni Tecniche + Engine CAD 3D Fedele & Euro 0→7**: **Modalità VS** con `VehiclePicker` ordinato, **Calcolatore Costo Reale Italia** (Bollo per kW/Euro, Superbollo >185 kW con riduzioni 60/30/15/0%, carburante e lavori probabili), **Viewer 3D CAD in alluminio spazzolato** nel Simulator su sfondo studio scuro (`#0a0f18`) con 18 `.glb` Draco locali mappati per `engineLayout` esatto (`L3`, `L4`, `L5`, `L6`, `V6`, `V8`, `V10`, `V12`, `W16`, `Boxer4`, `Flat6`, `EV`, zero motori da moto, zero componenti finti sugli aspirati né testi hardcoded `"4 Cilindri"`, dettaglio in [docs/engine-cad-assets.md](docs/engine-cad-assets.md)), e **Guida Euro 0→7** con filtro alimentazione globale (`Benzina | Diesel | GPL/Metano | Ibrido | Elettrico`), **Profilo Inquinamento** comparativo e **Minimappa Italia ZTL 2026** in SVG 100% locale.

## Setup e sviluppo locale

Richiede **Node.js 22+** e **npm**.

### 1. Configurazione opzionale (`.env`)
Copia `.env.example` in `.env` solo se vuoi collegare il tuo progetto Supabase (altrimenti l’app parte in modalità Local-First senza errori):
- `VITE_SUPABASE_URL`: URL del progetto Supabase UE (`eu-central-1`).
- `VITE_SUPABASE_ANON_KEY`: chiave pubblica `anon` di Supabase.

### 2. Comandi principali
```bash
npm install     # installa dipendenze
npm test        # esegue gli unit test Vitest (30 test)
npm run dev     # avvia la demo locale Vite
npm run build   # compila TypeScript e genera ./dist per GitHub Pages
```

## Messa in produzione (Deploy)

Il deploy su **GitHub Pages** è automatico a ogni push sul branch `main` tramite [.github/workflows/deploy.yml](.github/workflows/deploy.yml) (unit test Vitest -> build Vite con secrets `VITE_SUPABASE_*` -> **smoke test E2E Playwright** in `tests/e2e-smoke.mjs` -> deploy `./dist`) su **[https://simonkolaaa.github.io/CarFix/](https://simonkolaaa.github.io/CarFix/)**.
