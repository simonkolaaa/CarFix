#!/usr/bin/env python3
"""
Download automatico e pipeline di ottimizzazione CAD (.OBJ/.STL -> .GLB Draco)
dal catalogo gratuito Artec 3D (licenza CC BY 4.0) per CarFix EngineCadViewer.
"""

import os
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

import numpy as np
import requests
import trimesh

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "public" / "models" / "engine-cad"
OUT_DIR.mkdir(parents=True, exist_ok=True)

TARGETS = [
    {
        "out": "inline-4.glb",
        "page": "https://www.artec3d.com/3d-models/four-cylinder-engine",
        "fallback_zip": "https://prod-cdn.artec3d.com/content-hub-3dmodels/four-cylinder-engine.zip?VersionId=1oixxzc4qoUKKagUTKHe2SBXUN6pm8lB",
        "initial_faces": 150000,
    },
    {
        "out": "v6.glb",
        "page": "https://www.artec3d.com/3d-models/car-engine",
        "fallback_zip": "https://prod-cdn.artec3d.com/content-hub-3dmodels/car_engine_obj.zip?VersionId=OT0GgrVxRswGYIjNcu9Tr17azajxAyWs",
        "initial_faces": 160000,
    },
    {
        "out": "intake-maf.glb",
        "page": "https://www.artec3d.com/3d-models/bmw-manifold",
        "fallback_zip": "https://prod-cdn.artec3d.com/content-hub-3dmodels/bmw_manifold_obj.zip?VersionId=t.go4dPoIRSKAeJbqicitKZUjtfSl6Mx",
        "initial_faces": 145000,
    },
    {
        "out": "timing.glb",
        "page": "https://www.artec3d.com/3d-models/crankshaft-hd",
        "fallback_zip": "https://prod-cdn.artec3d.com/content-hub-3dmodels/crankshaft-hd-obj.zip?VersionId=z0Nj..twcXzhwMmw94oS_cehPECWqK0k",
        "initial_faces": 155000,
    },
    {
        "out": "injectors-coils.glb",
        "page": "https://www.artec3d.com/3d-models/engine-piston",
        "fallback_zip": "https://prod-cdn.artec3d.com/content-hub-3dmodels/piston.zip?VersionId=2jDe_09QN.2o.itXdYMHV6p1eyy99vBi",
        "initial_faces": 150000,
    },
]

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36"
}

MIN_MB = 0.80
MAX_MB = 2.45


def find_zip_url(page_url: str, fallback_zip: str) -> str:
    try:
        r = requests.get(page_url, headers=HEADERS, timeout=20)
        if r.status_code == 200:
            zips = re.findall(
                r'https?://prod-cdn\.artec3d\.com/[^\s"\'<>]+\.zip(?:\?[^\s"\'<>]*)?',
                r.text,
                re.I,
            )
            # Prefer OBJ archive when multiple formats are listed
            for z in zips:
                if "obj" in z.lower():
                    return z
            if zips:
                return zips[0]
    except Exception as exc:
        print(f"  [warn] Page fetch failed ({exc}), using verified CDN link")
    return fallback_zip


def download_file(url: str, dest: Path) -> None:
    with requests.get(url, headers=HEADERS, stream=True, timeout=120) as r:
        r.raise_for_status()
        with open(dest, "wb") as f:
            for chunk in r.iter_content(chunk_size=1024 * 256):
                if chunk:
                    f.write(chunk)


def extract_mesh_file(zip_path: Path, extract_dir: Path) -> Path:
    with zipfile.ZipFile(zip_path, "r") as zf:
        candidates = [
            n
            for n in zf.namelist()
            if n.lower().endswith((".obj", ".stl", ".ply")) and not n.startswith("__MACOSX")
        ]
        if not candidates:
            raise RuntimeError(f"No .obj/.stl/.ply found inside {zip_path.name}")
        # Prefer OBJ then STL
        candidates.sort(key=lambda x: (0 if x.lower().endswith(".obj") else 1 if x.lower().endswith(".stl") else 2, len(x)))
        chosen = candidates[0]
        zf.extract(chosen, path=extract_dir)
        return extract_dir / chosen


def normalize_mesh(raw_path: Path) -> trimesh.Trimesh:
    loaded = trimesh.load(str(raw_path), force="mesh", process=True, skip_materials=True)
    if isinstance(loaded, trimesh.Scene):
        mesh = trimesh.util.concatenate(tuple(loaded.geometry.values()))
    else:
        mesh = loaded

    # Strip textures/colors so CAD brushed aluminum PBR applies cleanly
    mesh.visual = trimesh.visual.ColorVisuals(mesh=mesh)

    # Center pivot at origin and normalize max dimension to 2.6 units
    bounds = mesh.bounds
    center = (bounds[0] + bounds[1]) / 2.0
    mesh.apply_translation(-center)
    extents = mesh.extents
    max_dim = float(np.max(extents))
    if max_dim > 0:
        mesh.apply_scale(2.6 / max_dim)

    return mesh


def compress_draco(raw_glb: Path, out_glb: Path) -> bool:
    npx_bin = "npx.cmd" if os.name == "nt" else "npx"
    cmd = [
        npx_bin,
        "--yes",
        "@gltf-transform/cli",
        "draco",
        str(raw_glb),
        str(out_glb),
        "--method",
        "edgebreaker",
        "--quantize-position",
        "14",
        "--quantize-normal",
        "10",
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print(f"  [warn] gltf-transform draco failed: {res.stderr.strip()[:200]}")
        return False
    return out_glb.exists() and out_glb.stat().st_size > 0


def export_in_budget(mesh: trimesh.Trimesh, out_glb: Path, initial_faces: int, work_dir: Path) -> None:
    orig_faces = len(mesh.faces)
    target_faces = min(orig_faces, initial_faces)
    raw_glb = work_dir / f"raw_{out_glb.name}"
    draco_glb = work_dir / f"draco_{out_glb.name}"

    for attempt in range(4):
        if target_faces < orig_faces:
            work_mesh = mesh.simplify_quadric_decimation(face_count=int(target_faces))
        else:
            work_mesh = mesh.copy()

        # Recompute smooth vertex normals cleanly
        _ = work_mesh.vertex_normals
        work_mesh.export(str(raw_glb))

        used_draco = compress_draco(raw_glb, draco_glb)
        candidate = draco_glb if used_draco else raw_glb
        size_mb = candidate.stat().st_size / (1024 * 1024)
        print(
            f"  attempt {attempt + 1}: faces={len(work_mesh.faces):,} "
            f"{'draco' if used_draco else 'raw'} -> {size_mb:.2f} MB"
        )

        if MIN_MB <= size_mb <= MAX_MB:
            shutil.copy2(candidate, out_glb)
            return

        if size_mb > MAX_MB:
            ratio = (1.65 / size_mb) * 0.92
            target_faces = max(18000, int(len(work_mesh.faces) * ratio))
        else:
            # Too small (< 0.80 MB): increase faces up to original if possible
            if len(work_mesh.faces) >= orig_faces:
                # If Draco compressed below 0.8 MB even at full detail, use raw if in range, else keep Draco
                raw_mb = raw_glb.stat().st_size / (1024 * 1024)
                if MIN_MB <= raw_mb <= MAX_MB:
                    shutil.copy2(raw_glb, out_glb)
                    print(f"  -> kept crisp non-Draco GLB ({raw_mb:.2f} MB)")
                else:
                    shutil.copy2(candidate, out_glb)
                    print(f"  -> kept full-detail Draco GLB ({size_mb:.2f} MB)")
                return
            ratio = min(2.4, 1.35 / max(size_mb, 0.15))
            target_faces = min(orig_faces, int(len(work_mesh.faces) * ratio))

    # Fallback after 4 attempts: copy last valid candidate
    final_src = draco_glb if draco_glb.exists() else raw_glb
    shutil.copy2(final_src, out_glb)


def main() -> None:
    print(f"Target output dir: {OUT_DIR}")
    with tempfile.TemporaryDirectory(prefix="carfix_artec_") as tmp:
        tmp_path = Path(tmp)
        for item in TARGETS:
            out_file = OUT_DIR / item["out"]
            print(f"\n=== Processing {item['out']} ===")
            zip_url = find_zip_url(item["page"], item["fallback_zip"])
            zip_path = tmp_path / f"{out_file.stem}.zip"
            print(f"  Downloading {zip_url.split('?')[0]} ...")
            download_file(zip_url, zip_path)
            extract_dir = tmp_path / out_file.stem
            extract_dir.mkdir(parents=True, exist_ok=True)
            mesh_path = extract_mesh_file(zip_path, extract_dir)
            print(f"  Extracted {mesh_path.name}; normalizing & centering ...")
            mesh = normalize_mesh(mesh_path)
            print(f"  Original mesh: {len(mesh.vertices):,} verts, {len(mesh.faces):,} faces")
            export_in_budget(mesh, out_file, item["initial_faces"], tmp_path)
            # Immediately remove bulky temp zip + extracted OBJ to keep disk lean
            zip_path.unlink(missing_ok=True)
            shutil.rmtree(extract_dir, ignore_errors=True)
            final_mb = out_file.stat().st_size / (1024 * 1024)
            print(f"  SAVED {out_file.name}: {final_mb:.2f} MB")

    print("\nAll Artec 3D CAD assets generated cleanly!")


if __name__ == "__main__":
    main()
