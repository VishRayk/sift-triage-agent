"""Build the submission zip: the project folder without node_modules, .eve, .output, .env.local (and runtime data).
Run from anywhere:  python3 scripts/make-submission-zip.py   →  ../sift-submission.zip
"""
import os
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT.parent / "sift-submission.zip"
SKIP_DIRS = {"node_modules", ".eve", ".output", ".vercel", ".nitro", "data", "out", ".eval-data", "__pycache__", ".git"}
SKIP_FILES = {".env.local", ".env", ".DS_Store"}

count = 0
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for name in filenames:
            if name in SKIP_FILES or (name.startswith(".env") and name != ".env.example"):
                continue
            path = Path(dirpath) / name
            z.write(path, Path("sift") / path.relative_to(ROOT))
            count += 1
print(f"wrote {OUT} ({count} files)")
with zipfile.ZipFile(OUT) as z:
    bad = [n for n in z.namelist() if any(part in SKIP_DIRS for part in Path(n).parts) or n.endswith(".env.local")]
    assert not bad, f"forbidden files in zip: {bad[:5]}"
print("checked: no node_modules / .eve / .output / .env.local inside")
