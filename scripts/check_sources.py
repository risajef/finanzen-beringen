#!/usr/bin/env python3
"""Fetch official PDFs and verify availability, page bounds and document identity.

Requires pypdf. Does NOT verify numeric values or column assignment.
Run with --record to explicitly accept new documents or changed hashes.
"""
import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
from urllib.parse import urldefrag, parse_qs
from urllib.request import Request, urlopen

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "data" / "source_hashes.json"

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--record", action="store_true", help="Record hashes after reviewing documents")
    args = parser.parse_args()
    old = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    sources = {}
    for filename in ("gemeindevergleich.csv", "source_evidence.csv"):
        with (ROOT / "data" / filename).open(encoding="utf-8", newline="") as f:
            for row in csv.DictReader(f):
                for key, value in row.items():
                    if value and (key.endswith("_quelle") or key == "quelle"):
                        url, fragment = urldefrag(value)
                        pages = parse_qs(fragment).get("page", [])
                        sources.setdefault(url, set()).update(int(p) for p in pages)
    current = {}
    errors = []
    for url, pages in sorted(sources.items()):
        try:
            with urlopen(Request(url, headers={"User-Agent": "Finanzmonitor-Beringen/1.0"}), timeout=30) as response:
                data = response.read(100 * 1024 * 1024 + 1)
            if len(data) > 100 * 1024 * 1024 or not data.startswith(b"%PDF-"):
                raise ValueError("Not a PDF or exceeds size limit")
            count = len(PdfReader(io.BytesIO(data)).pages)
            if any(not 1 <= p <= count for p in pages):
                raise ValueError(f"Invalid page reference: {pages}; PDF has {count} pages")
            digest = hashlib.sha256(data).hexdigest()
            current[url] = {"sha256": digest, "pages": count}
            if old.get(url) != current[url] and not args.record:
                errors.append(f"New or changed PDF: {url}")
            print(f"PDF OK: {count} pages {digest} {url}")
        except Exception as exc:
            errors.append(f"{url}: {exc}")
    if args.record:
        # Keep previously reviewed identities for temporarily unavailable sources.
        merged = {url: old[url] for url in sources if url in old}
        merged.update(current)
        MANIFEST.write_text(json.dumps(merged, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    for error in errors:
        print("ERROR:", error)
    return int(bool(errors))

if __name__ == "__main__":
    raise SystemExit(main())
