# CarFix · Engine CAD 3D Assets (`public/models/engine-cad/`)

Tutti i 12 frazionamenti motore automobilistici (`L3`..`EV`) e tutti gli 8 gruppi componente sono serviti al **100% da file `.glb` Draco locali** renderizzati da `EngineCadViewer.tsx` in React Three Fiber su sfondo scuro studio `#0a0f18` con materiale CAD alluminio spazzolato (`metalness: 0.88`, `roughness: 0.24`).

- **Zero motori da moto** (rimosso definitivamente il precedente embed 3 cilindri motociclistico su `L3`).
- **Zero embed Sketchfab a sfondo bianco/grigio chiaro** nel Simulator.

> **Attribuzione CC BY 4.0**: i 5 scan laser ad alta risoluzione (`inline-4.glb`, `v6.glb`, `timing.glb`, `intake-maf.glb`, `injectors-coils.glb`) derivano da scansioni ufficiali [Artec 3D](https://www.artec3d.com/3d-models) rilasciate con licenza **Creative Commons Attribution 4.0 (CC BY 4.0)**.

---

## 1. Architetture Motore (`1. Monoblocco`) — 100% Locale Draco

| Architettura | File `.glb` locale | Origine | Note |
| :--- | :--- | :--- | :--- |
| **L3** (3 cilindri in linea) | `l3.glb` | CAD Automobilistico Draco (`generate-automotive-cad-glbs.py`) | 3 cilindri, 3 bobine/condotti, collettori auto, zero parti moto |
| **L4** (4 cilindri in linea) | `inline-4.glb` | **Artec 3D** [`four-cylinder-engine`](https://www.artec3d.com/3d-models/four-cylinder-engine) (0.94 MB) | Ruotato orizzontale naturale, usato solo su L4 |
| **L5** (5 cilindri in linea) | `l5.glb` | CAD Automobilistico Draco | 5 cilindri in linea esatti |
| **L6** (6 cilindri in linea) | `l6.glb` | CAD Automobilistico Draco | 6 cilindri in linea esatti |
| **V6** (V6 / VR6) | `v6.glb` | **Artec 3D** [`car-engine`](https://www.artec3d.com/3d-models/car-engine) (1.02 MB) | Usato esclusivamente su V6 / VR6 |
| **V8** (V8 / V8 Biturbo) | `v8.glb` | CAD Automobilistico Draco | 2 bancate da 4 cilindri, plenum centrale nella V |
| **V10** (V10) | `v10.glb` | CAD Automobilistico Draco | 2 bancate da 5 cilindri |
| **V12** (V12) | `v12.glb` | CAD Automobilistico Draco | 2 bancate da 6 cilindri |
| **W16** (W16 Quad-Turbo) | `w16.glb` | CAD Automobilistico Draco | 16 cilindri + 4 turbine posteriori |
| **Boxer4** (Flat-4) | `boxer4.glb` | CAD Automobilistico Draco | 4 cilindri contrapposti orizzontali 180° |
| **Flat6** (Flat-6) | `flat6.glb` | CAD Automobilistico Draco | 6 cilindri contrapposti orizzontali 180° |
| **EV** (Unità PMSM) | `ev.glb` | CAD Automobilistico Draco | Statore PMSM alettato + Inverter SiC + riduttore coassiale |

## 2. Singoli Componenti (`2..8`) — 100% Locale Draco

| Componente | File `.glb` locale | Origine |
| :--- | :--- | :--- |
| `2. Distribuzione` | `timing.glb` | **Artec 3D** [`crankshaft-hd`](https://www.artec3d.com/3d-models/crankshaft-hd) (0.83 MB) |
| `3. Turbina` (sovralimentati) | `turbo.glb` | CAD Automobilistico Draco (chiocciola fredda/calda + CHRA + wastegate) |
| `4. Aspirazione / MAF` & `7. Scarico / EGR` | `intake-maf.glb` | **Artec 3D** [`bmw-manifold`](https://www.artec3d.com/3d-models/bmw-manifold) (0.86 MB) |
| `5. Intercooler` / `Radiatore` | `intercooler.glb` | CAD Automobilistico Draco (bar-and-plate alettato + vaschette laterali) |
| `6. Bobine / Iniettori` | `injectors-coils.glb` | **Artec 3D** [`engine-piston`](https://www.artec3d.com/3d-models/engine-piston) (0.99 MB) |
| `8. Batteria 12V` | `battery-12v.glb` | CAD Automobilistico Draco (scocca AGM nervata + poli +/-) |

---

## 3. Comandi rigenerazione asset
```bash
python scripts/fetch-cad-models.py              # rigenera i 5 scan Artec 3D (CC BY 4.0)
python scripts/generate-automotive-cad-glbs.py  # rigenera i 13 CAD automobilistici Draco
```
