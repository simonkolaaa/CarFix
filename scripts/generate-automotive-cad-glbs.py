#!/usr/bin/env python3
"""
Genera modelli CAD automobilistici 3D puliti in formato .glb Draco in public/models/engine-cad/
per tutte le architetture motore (L3, L5, L6, V8, V10, V12, W16, Boxer4, Flat6, EV) e i componenti
mancanti (turbo, intercooler, battery-12v), così nessun motore è motociclistico e nessuno usa
embed Sketchfab a sfondo bianco. I 5 scan laser Artec 3D (inline-4, v6, timing, intake-maf,
injectors-coils) restano intatti.
"""

import math
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import trimesh
from trimesh import creation, transformations as tf

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "public" / "models" / "engine-cad"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def moved(mesh: trimesh.Trimesh, tx=0.0, ty=0.0, tz=0.0, rx=0.0, ry=0.0, rz=0.0) -> trimesh.Trimesh:
    m = mesh.copy()
    if rx or ry or rz:
        m.apply_transform(tf.euler_matrix(rx, ry, rz))
    if tx or ty or tz:
        m.apply_translation([tx, ty, tz])
    return m


def add_pulley_front(parts: list, z_front: float, scale: float = 1.0):
    # Carter distribuzione frontale
    parts.append(moved(creation.box([0.52 * scale, 0.72 * scale, 0.08]), 0, 0.02 * scale, z_front + 0.04))
    # Puleggia albero motore (harmonic balancer)
    crank = creation.cylinder(radius=0.14 * scale, height=0.07, sections=36)
    parts.append(moved(crank, 0, -0.22 * scale, z_front + 0.10))
    # Due pulegge camme superiori
    for sx in (-0.13 * scale, 0.13 * scale):
        cam = creation.cylinder(radius=0.10 * scale, height=0.06, sections=32)
        parts.append(moved(cam, sx, 0.24 * scale, z_front + 0.10))
    # Puleggia alternatore + pompa acqua
    parts.append(moved(creation.cylinder(radius=0.075 * scale, height=0.06, sections=24), 0.26 * scale, -0.02 * scale, z_front + 0.10))
    parts.append(moved(creation.cylinder(radius=0.07 * scale, height=0.06, sections=24), -0.24 * scale, -0.06 * scale, z_front + 0.10))


def add_flywheel_rear(parts: list, z_rear: float, scale: float = 1.0):
    # Campana frizione & volano posteriore automobilistico
    bell = creation.cylinder(radius=0.31 * scale, height=0.14, sections=40)
    parts.append(moved(bell, 0, -0.14 * scale, z_rear - 0.07))
    ring = creation.cylinder(radius=0.34 * scale, height=0.04, sections=44)
    parts.append(moved(ring, 0, -0.14 * scale, z_rear - 0.15))


def build_inline_engine(cylinders: int) -> trimesh.Trimesh:
    """Motore automobilistico in linea (L3, L5, L6) con numero ESATTO di cilindri, collettori e bobine."""
    parts = []
    pitch = 0.27
    length = cylinders * pitch + 0.22
    half_l = length / 2.0

    # Basamento monoblocco in ghisa/alluminio + nervature strutturali
    parts.append(moved(creation.box([0.46, 0.44, length]), 0, -0.04, 0))
    # Coppa olio inferiore (sump) + flangia bullonata
    parts.append(moved(creation.box([0.48, 0.05, length + 0.04]), 0, -0.28, 0))
    parts.append(moved(creation.box([0.40, 0.22, length * 0.86]), 0, -0.40, -0.04))
    # Testata DOHC 16V/12V + coperchio punterie
    parts.append(moved(creation.box([0.50, 0.22, length + 0.02]), 0, 0.27, 0))
    parts.append(moved(creation.box([0.42, 0.11, length - 0.04]), 0, 0.43, 0))
    # Tappo olio motore sul coperchio punterie
    parts.append(moved(creation.cylinder(radius=0.055, height=0.05, sections=24), 0.06, 0.51, half_l - 0.18, rx=math.pi / 2))

    # Plenum aspirazione automobilistico (lato destro +X) e collettore scarico (lato sinistro -X)
    parts.append(moved(creation.cylinder(radius=0.11, height=length * 0.88, sections=28), 0.46, 0.25, 0))
    # Corpo farfallato anteriore
    parts.append(moved(creation.cylinder(radius=0.085, height=0.14, sections=24), 0.46, 0.25, half_l + 0.02))
    # Collettore scarico unificato verso basso (lato -X)
    parts.append(moved(creation.cylinder(radius=0.08, height=length * 0.82, sections=24), -0.42, 0.18, 0))
    parts.append(moved(creation.cylinder(radius=0.075, height=0.40, sections=24), -0.44, -0.04, -0.05, rx=math.pi / 2))

    # Singoli cilindri: boss esterni, bobine individuali, condotti aspirazione e scarico ESATTI
    z_start = -((cylinders - 1) * pitch) / 2.0
    for i in range(cylinders):
        z = z_start + i * pitch
        # Canna cilindro esterna accennata sul monoblocco
        parts.append(moved(creation.cylinder(radius=0.12, height=0.40, sections=24), 0, -0.02, z, rx=math.pi / 2))
        # Bobina accensione individuale COP sul coperchio punterie
        parts.append(moved(creation.box([0.09, 0.08, 0.09]), 0, 0.52, z))
        # Condotto aspirazione dedicato (runner)
        parts.append(moved(creation.cylinder(radius=0.052, height=0.28, sections=20), 0.31, 0.30, z, ry=math.pi / 2, rz=-0.18))
        # Condotto scarico dedicato
        parts.append(moved(creation.cylinder(radius=0.048, height=0.24, sections=20), -0.30, 0.23, z, ry=math.pi / 2, rz=0.18))

    # Filtro olio + alternatore automobilistico sul lato blocco
    parts.append(moved(creation.cylinder(radius=0.07, height=0.18, sections=24), 0.29, -0.10, half_l * 0.35, ry=math.pi / 3))
    parts.append(moved(creation.cylinder(radius=0.11, height=0.18, sections=28), 0.30, -0.04, half_l - 0.12))

    add_pulley_front(parts, half_l, scale=0.95)
    add_flywheel_rear(parts, -half_l, scale=0.95)
    return trimesh.util.concatenate(parts)


def build_v_engine(cylinders: int, is_w16: bool = False) -> trimesh.Trimesh:
    """Motore automobilistico a V (V8, V10, V12) o W16 con bancate simmetriche e cilindri esatti."""
    parts = []
    per_bank = cylinders // 2 if not is_w16 else 8
    pitch = 0.24 if per_bank <= 5 else 0.21
    length = per_bank * pitch + 0.28
    half_l = length / 2.0
    bank_angle = math.radians(42 if not is_w16 else 38)

    # Basamento centrale + coppa olio larga
    parts.append(moved(creation.box([0.54, 0.38, length]), 0, -0.10, 0))
    parts.append(moved(creation.box([0.58, 0.05, length + 0.04]), 0, -0.31, 0))
    parts.append(moved(creation.box([0.48, 0.20, length * 0.88]), 0, -0.43, -0.02))

    # Due bancate a V (testate, coperchi punterie, bobine, scarichi laterali)
    z_start = -((per_bank - 1) * pitch) / 2.0
    for side in (-1, 1):
        ang = side * bank_angle
        bx = side * 0.26
        by = 0.16
        # Blocco bancata + testata DOHC + coperchio valvole
        parts.append(moved(creation.box([0.34, 0.42, length]), bx, by, 0, rz=-ang))
        parts.append(moved(creation.box([0.36, 0.16, length + 0.02]), side * 0.38, 0.30, 0, rz=-ang))
        parts.append(moved(creation.box([0.30, 0.10, length - 0.04]), side * 0.46, 0.39, 0, rz=-ang))
        # Collettore di scarico laterale esterno
        parts.append(moved(creation.cylinder(radius=0.075, height=length * 0.88, sections=24), side * 0.62, 0.10, 0))

        for i in range(per_bank):
            z = z_start + i * pitch
            # Bobine/iniettori lungo ciascuna bancata
            parts.append(moved(creation.box([0.075, 0.075, 0.075]), side * 0.50, 0.45, z, rz=-ang))
            # Runner aspirazione nella V centrale
            parts.append(moved(creation.cylinder(radius=0.042, height=0.28, sections=16), side * 0.16, 0.37, z, ry=math.pi / 2, rz=side * 0.35))
            # Runner scarico esterno
            parts.append(moved(creation.cylinder(radius=0.042, height=0.20, sections=16), side * 0.52, 0.14, z, ry=math.pi / 2))

    # Plenum aspirazione centrale doppio nella V (V8 / V10 / V12 / W16)
    parts.append(moved(creation.box([0.32, 0.16, length * 0.86]), 0, 0.46, 0))
    for side in (-1, 1):
        parts.append(moved(creation.cylinder(radius=0.09, height=length * 0.84, sections=24), side * 0.12, 0.48, 0))
        parts.append(moved(creation.cylinder(radius=0.075, height=0.14, sections=20), side * 0.12, 0.48, half_l + 0.02))

    if is_w16:
        # Quad-turbo posteriori tipici W16
        for sx in (-0.34, 0.34):
            for sz in (-half_l + 0.18, -half_l + 0.48):
                parts.append(moved(creation.cylinder(radius=0.11, height=0.13, sections=24), sx, 0.54, sz, ry=math.pi / 2))

    add_pulley_front(parts, half_l, scale=1.15)
    add_flywheel_rear(parts, -half_l, scale=1.15)
    return trimesh.util.concatenate(parts)


def build_boxer_engine(cylinders: int) -> trimesh.Trimesh:
    """Motore automobilistico Boxer / Flat (Boxer4, Flat6) a cilindri contrapposti orizzontali 180°."""
    parts = []
    per_bank = cylinders // 2
    pitch = 0.28
    length = per_bank * pitch + 0.24
    half_l = length / 2.0

    # Basamento centrale piatto diviso in due semicarter
    parts.append(moved(creation.box([0.44, 0.34, length]), 0, 0, 0))
    parts.append(moved(creation.box([0.38, 0.14, length * 0.82]), 0, -0.23, 0))

    # Bancate contrapposte a 180° (sinistra e destra)
    z_start = -((per_bank - 1) * pitch) / 2.0
    for side in (-1, 1):
        parts.append(moved(creation.box([0.34, 0.30, length]), side * 0.38, 0.02, 0))
        # Coperchio punterie DOHC laterale verticale
        parts.append(moved(creation.box([0.11, 0.36, length + 0.02]), side * 0.60, 0.02, 0))
        # Collettore scarico inferiore
        parts.append(moved(creation.cylinder(radius=0.06, height=length * 0.85, sections=20), side * 0.44, -0.24, 0))
        for i in range(per_bank):
            z = z_start + i * pitch
            # Condotto aspirazione a ragno verso il plenum centrale superiore
            parts.append(moved(creation.cylinder(radius=0.048, height=0.34, sections=18), side * 0.26, 0.25, z, ry=math.pi / 2, rz=side * 0.55))
            parts.append(moved(creation.box([0.07, 0.07, 0.07]), side * 0.67, 0.02, z))

    # Plenum aspirazione centrale rialzato sopra il basamento
    parts.append(moved(creation.box([0.36, 0.14, length * 0.80]), 0, 0.35, 0))
    parts.append(moved(creation.cylinder(radius=0.08, height=0.18, sections=24), 0, 0.35, -half_l + 0.02))

    add_pulley_front(parts, half_l, scale=0.95)
    add_flywheel_rear(parts, -half_l, scale=0.95)
    return trimesh.util.concatenate(parts)


def build_ev_drive_unit() -> trimesh.Trimesh:
    """Unità propulsiva elettrica automobilistica PMSM + Inverter SiC + Riduttore coassiale."""
    parts = []
    # Statore cilindrico motore PMSM alettato (asse trasversale X come sugli assali EV)
    stator = creation.cylinder(radius=0.32, height=0.78, sections=48)
    parts.append(moved(stator, -0.18, 0, 0, ry=math.pi / 2))
    # Alette radiali di raffreddamento/rinforzo sullo statore
    for i in range(10):
        x = -0.52 + i * 0.075
        parts.append(moved(creation.cylinder(radius=0.35, height=0.02, sections=48), x, 0, 0, ry=math.pi / 2))

    # Scatola riduttore monomarcia + differenziale integrato a destra (+X)
    parts.append(moved(creation.cylinder(radius=0.29, height=0.34, sections=36), 0.38, -0.06, 0.06, ry=math.pi / 2))
    parts.append(moved(creation.cylinder(radius=0.10, height=1.36, sections=24), 0.08, -0.08, 0.14, ry=math.pi / 2))
    # Flange semiassi sinistra/destra
    parts.append(moved(creation.cylinder(radius=0.14, height=0.06, sections=28), -0.60, -0.08, 0.14, ry=math.pi / 2))
    parts.append(moved(creation.cylinder(radius=0.14, height=0.06, sections=28), 0.76, -0.08, 0.14, ry=math.pi / 2))

    # Modulo Inverter SiC 400/800V integrato superiormente con connettori HV
    parts.append(moved(creation.box([0.74, 0.22, 0.56]), -0.02, 0.36, 0))
    for rx in (-0.28, -0.14, 0.0, 0.14, 0.28):
        parts.append(moved(creation.box([0.04, 0.04, 0.52]), rx, 0.49, 0))
    # Connettori alta tensione + scatola HVIL
    parts.append(moved(creation.box([0.18, 0.12, 0.22]), 0.44, 0.34, 0.10))
    parts.append(moved(creation.cylinder(radius=0.045, height=0.16, sections=20), 0.55, 0.34, 0.05, ry=math.pi / 2))
    parts.append(moved(creation.cylinder(radius=0.045, height=0.16, sections=20), 0.55, 0.34, 0.15, ry=math.pi / 2))

    return trimesh.util.concatenate(parts)


def build_turbocharger() -> trimesh.Trimesh:
    """Turbocompressore automobilistico (chiocciola fredda, core CHRA, chiocciola calda, attuatore VNT/wastegate)."""
    parts = []
    # Core centrale CHRA raffreddato olio/acqua
    parts.append(moved(creation.cylinder(radius=0.18, height=0.34, sections=32), 0, 0, 0, ry=math.pi / 2))
    # Flangia mandata/scarico olio superiore e inferiore
    parts.append(moved(creation.box([0.12, 0.10, 0.14]), 0, 0.20, 0))
    parts.append(moved(creation.box([0.12, 0.10, 0.14]), 0, -0.20, 0))

    # Chiocciola compressore fredda (torus + imbocco conico + uscita compressa)
    comp_scroll = creation.torus(major_radius=0.30, minor_radius=0.13, major_sections=40, minor_sections=24)
    parts.append(moved(comp_scroll, 0.28, 0, 0, ry=math.pi / 2))
    parts.append(moved(creation.cylinder(radius=0.17, height=0.22, sections=32), 0.42, 0, 0, ry=math.pi / 2))
    # Uscita tangenziale aria compressa
    parts.append(moved(creation.cylinder(radius=0.11, height=0.38, sections=24), 0.28, 0.30, 0.18))
    # Girante compressore stilizzata visibile in ingresso
    parts.append(moved(creation.cone(radius=0.13, height=0.16, sections=24), 0.46, 0, 0, ry=-math.pi / 2))

    # Chiocciola turbina calda (lato scarico -X) + flangia collettore T3/V-band
    hot_scroll = creation.torus(major_radius=0.26, minor_radius=0.11, major_sections=36, minor_sections=22)
    parts.append(moved(hot_scroll, -0.26, 0, 0, ry=math.pi / 2))
    parts.append(moved(creation.cylinder(radius=0.15, height=0.20, sections=32), -0.40, 0, 0, ry=math.pi / 2))
    parts.append(moved(creation.box([0.24, 0.22, 0.06]), -0.26, -0.28, 0.10, rx=math.pi / 2))

    # Attuatore pneumatico / elettronico Wastegate-VNT + astina di comando
    parts.append(moved(creation.cylinder(radius=0.10, height=0.18, sections=24), 0.18, 0.36, -0.18, ry=math.pi / 2))
    parts.append(moved(creation.cylinder(radius=0.018, height=0.46, sections=12), -0.05, 0.32, -0.18, ry=math.pi / 2, rz=-0.16))

    return trimesh.util.concatenate(parts)


def build_intercooler() -> trimesh.Trimesh:
    """Intercooler frontale aria-aria bar-and-plate con masse radianti e vaschette laterali."""
    parts = []
    # Core centrale con 14 barre orizzontali alettate
    parts.append(moved(creation.box([1.32, 0.56, 0.18]), 0, 0, 0))
    for i in range(11):
        y = -0.25 + i * 0.05
        parts.append(moved(creation.box([1.34, 0.018, 0.22]), 0, y, 0))
    # Vaschette laterali (end tanks) rastremate + bocchettoni ingresso/uscita 63mm
    for side in (-1, 1):
        parts.append(moved(creation.box([0.22, 0.56, 0.20]), side * 0.77, 0, 0))
        parts.append(moved(creation.cylinder(radius=0.095, height=0.26, sections=28), side * 0.96, -0.10, 0, ry=math.pi / 2))
        # Staffe di fissaggio superiori e inferiori
        parts.append(moved(creation.box([0.08, 0.10, 0.06]), side * 0.52, 0.33, 0))
        parts.append(moved(creation.box([0.08, 0.10, 0.06]), side * 0.52, -0.33, 0))

    return trimesh.util.concatenate(parts)


def build_battery_12v() -> trimesh.Trimesh:
    """Batteria automobilistica 12V AGM con nervature laterali, coperchio sigillato e poli +/-."""
    parts = []
    # Scocca principale + base di fissaggio inferiore
    parts.append(moved(creation.box([0.96, 0.64, 0.58]), 0, 0, 0))
    parts.append(moved(creation.box([1.02, 0.07, 0.64]), 0, -0.30, 0))
    # Coperchio superiore sigillato AGM + 6 tappi celle ispezione
    parts.append(moved(creation.box([1.00, 0.10, 0.62]), 0, 0.35, 0))
    for i in range(6):
        x = -0.35 + i * 0.14
        parts.append(moved(creation.cylinder(radius=0.042, height=0.03, sections=18), x, 0.41, -0.06, rx=math.pi / 2))
    # Nervature laterali
    for i in range(5):
        x = -0.36 + i * 0.18
        parts.append(moved(creation.box([0.03, 0.54, 0.62]), x, 0, 0))
    # Polo positivo (+) e negativo (-) con collarini
    for sx in (-0.34, 0.34):
        parts.append(moved(creation.cylinder(radius=0.055, height=0.04, sections=20), sx, 0.42, 0.17, rx=math.pi / 2))
        parts.append(moved(creation.cylinder(radius=0.036, height=0.11, sections=20), sx, 0.47, 0.17, rx=math.pi / 2))
    return trimesh.util.concatenate(parts)


BUILDERS = {
    "l3.glb": lambda: build_inline_engine(3),
    "l5.glb": lambda: build_inline_engine(5),
    "l6.glb": lambda: build_inline_engine(6),
    "v8.glb": lambda: build_v_engine(8),
    "v10.glb": lambda: build_v_engine(10),
    "v12.glb": lambda: build_v_engine(12),
    "w16.glb": lambda: build_v_engine(16, is_w16=True),
    "boxer4.glb": lambda: build_boxer_engine(4),
    "flat6.glb": lambda: build_boxer_engine(6),
    "ev.glb": build_ev_drive_unit,
    "turbo.glb": build_turbocharger,
    "intercooler.glb": build_intercooler,
    "battery-12v.glb": build_battery_12v,
}


def normalize_and_export(mesh: trimesh.Trimesh, out_glb: Path, tmp_dir: Path) -> None:
    mesh.visual = trimesh.visual.ColorVisuals(mesh=mesh)
    bounds = mesh.bounds
    center = (bounds[0] + bounds[1]) / 2.0
    mesh.apply_translation(-center)
    max_dim = float(np.max(mesh.extents))
    if max_dim > 0:
        mesh.apply_scale(2.55 / max_dim)
    _ = mesh.vertex_normals

    raw_glb = tmp_dir / f"raw_{out_glb.name}"
    mesh.export(str(raw_glb))

    npx_bin = "npx.cmd" if os.name == "nt" else "npx"
    res = subprocess.run(
        [
            npx_bin,
            "--yes",
            "@gltf-transform/cli",
            "draco",
            str(raw_glb),
            str(out_glb),
            "--method",
            "edgebreaker",
        ],
        capture_output=True,
        text=True,
    )
    if res.returncode != 0 or not out_glb.exists():
        shutil.copy2(raw_glb, out_glb)


def main() -> None:
    with tempfile.TemporaryDirectory(prefix="carfix_gen_cad_") as tmp:
        tmp_path = Path(tmp)
        for name, fn in BUILDERS.items():
            mesh = fn()
            out_file = OUT_DIR / name
            normalize_and_export(mesh, out_file, tmp_path)
            kb = out_file.stat().st_size / 1024.0
            print(f"GENERATED {name}: {len(mesh.faces):,} faces -> {kb:.1f} KB")


if __name__ == "__main__":
    main()
