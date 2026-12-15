#!/usr/bin/env python3
"""Check that the published record is internally consistent.

Read-only. Exits 1 and prints each problem if any check fails:

1. Every *.json file in the repo parses.
2. SHA256SUMS matches the frozen spec and the archived run files.
3. NOISE.md and figures/mps-curve.svg are what bin/seat-spread.py
   generates from the panel files.
4. Each scored row in TRAJECTORY.md has the MPS recorded in the matching
   panel file (TRAJECTORY round N is rated by round-(N+1)-panel.json).
5. Relative links in the guide pages point to files that exist, and their
   #anchors to headings that exist.

    python3 bin/check-records.py
"""

from __future__ import annotations

import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RUN_DIR = ROOT / "runs" / "fable-5-ultra-2026-06-10"


def check_json() -> list[str]:
    bad = []
    for path in sorted(ROOT.rglob("*.json")):
        if ".git" in path.parts or "node_modules" in path.parts:
            continue
        try:
            json.loads(path.read_text(encoding="utf-8"))
        except (ValueError, UnicodeDecodeError) as exc:
            bad.append(f"{path.relative_to(ROOT)}: does not parse ({exc})")
    return bad


def check_sums() -> list[str]:
    bad = []
    for line in (ROOT / "SHA256SUMS").read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        digest, name = line.split(maxsplit=1)
        path = ROOT / name.lstrip("*")
        if not path.is_file():
            bad.append(f"SHA256SUMS: {name} is missing")
        elif hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            bad.append(f"SHA256SUMS: {name} has changed")
    return bad


def check_noise() -> list[str]:
    proc = subprocess.run(
        [sys.executable, "-I", str(ROOT / "bin" / "seat-spread.py"), "--check"],
        capture_output=True,
        text=True,
        check=False,
    )
    return (
        [] if proc.returncode == 0 else [proc.stderr.strip() or "NOISE.md check failed"]
    )


def check_trajectory() -> list[str]:
    bad = []
    seen = 0
    text = (ROOT / "TRAJECTORY.md").read_text(encoding="utf-8")
    for m in re.finditer(r"^\|\s*(\d+)\s*\|\s*([\d.]+)\s*\|", text, re.MULTILINE):
        rnd, mps = int(m.group(1)), float(m.group(2))
        panel = RUN_DIR / f"round-{rnd + 1}-panel.json"
        if not panel.exists():
            bad.append(f"TRAJECTORY.md round {rnd}: no {panel.name}")
            continue
        recorded = float(json.loads(panel.read_text(encoding="utf-8"))["round_mps"])
        if recorded != mps:
            bad.append(
                f"TRAJECTORY.md round {rnd}: {mps} but {panel.name} records {recorded}"
            )
        seen += 1
    if seen == 0:
        bad.append("TRAJECTORY.md: no scored rows found")
    return bad


LINKED_PAGES = ["README.md", "LOOP.md", "NOISE.md", "game/tests/README.md"]
LINK = re.compile(r"\]\(([^)\s]+)\)")


def slug(heading: str) -> str:
    """GitHub's heading anchor: lower case, punctuation dropped, spaces to -."""
    text = re.sub(r"[^\w\- ]", "", heading.strip().lower())
    return text.replace(" ", "-")


def anchors(path: Path) -> set[str]:
    text = path.read_text(encoding="utf-8")
    return {slug(m.group(1)) for m in re.finditer(r"^#+\s+(.+)$", text, re.MULTILINE)}


def check_links() -> list[str]:
    bad = []
    for page in LINKED_PAGES:
        src = ROOT / page
        for m in LINK.finditer(src.read_text(encoding="utf-8")):
            target = m.group(1)
            if re.match(r"[a-z]+:", target):
                continue  # external; not checked offline
            name, _, frag = target.partition("#")
            dest = (src.parent / name).resolve() if name else src
            if not dest.exists():
                bad.append(f"{page}: link to missing {name}")
            elif frag and dest.suffix == ".md" and frag not in anchors(dest):
                bad.append(f"{page}: no heading #{frag} in {dest.relative_to(ROOT)}")
    return bad


def main() -> int:
    checks = [
        ("json parses", check_json),
        ("checksums", check_sums),
        ("NOISE.md and curve current", check_noise),
        ("trajectory matches panels", check_trajectory),
        ("guide links resolve", check_links),
    ]
    failed = False
    for name, fn in checks:
        problems = fn()
        print(f"{'FAIL' if problems else 'ok  '} {name}")
        for p in problems:
            print(f"     {p}")
        failed = failed or bool(problems)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
