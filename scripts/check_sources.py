#!/usr/bin/env python3
"""Fetch official PDFs and verify availability, page bounds and document identity.

Requires pypdf. Numeric column checks are implemented for reviewed municipal layouts.
Run with --record to explicitly accept new documents or changed hashes.
"""
import argparse
import csv
import hashlib
import io
import json
import zipfile
import time
from urllib.error import URLError, HTTPError
from pathlib import Path
from urllib.parse import urldefrag, parse_qs
from urllib.request import Request, urlopen

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "data" / "source_hashes.json"

# Reviewed row labels and numeric column positions in the Thayngen originals.
# Indices are zero-based among the numeric amounts after the row label.
from decimal import Decimal
import re

def check_thayngen(reader, url, root):
    recent = "0e9aa6e8-8d73-4e86-bd4c-6ccd9ffe5790" in url
    years = (2025, 2024) if recent else (2023,)
    pages = {p: reader.pages[p-1].extract_text(extraction_mode="layout") or ""
             for p in ((20, 23, 27) if recent else (19, 22, 27))}
    result_page, balance_page = (20, 23) if recent else (19, 22)
    with (root / "data" / "gemeindevergleich.csv").open(encoding="utf-8", newline="") as f:
        expected = {int(r["jahr"]): r for r in csv.DictReader(f) if r["gemeinde"] == "Thayngen"}
    def amounts(page, pattern):
        matches = [line for line in pages[page].splitlines() if re.match(pattern, line, re.I)]
        if len(matches) != 1:
            raise ValueError(f"Ambiguous Thayngen row: {pattern} on page {page}")
        return [Decimal(s.replace("’", "").replace("'", "")) for s in
                re.findall(r"-?\d[\d'’]*\.\d{2}", matches[0])]
    for y in years:
        prior = y == 2024
        result = amounts(result_page, r"^\s*Gesamtergebnis Erfolgsrechnung nach Fonds\s" if recent else r"^\s*Gesamtergebnis Erfolgsrechnung\s")
        values = {"jahresergebnis_chf": result[2 if prior else 0]}
        for account, field in ((10, "finanzvermoegen_chf"), (14, "verwaltungsvermoegen_chf"),
                               (20, "fremdkapital_chf"), (29, "eigenkapital_chf")):
            values[field] = abs(amounts(balance_page, rf"^\s*{account}\s+")[1 if prior else 0])
        education = amounts(27, r"^\s*2\s+BILDUNG\s")
        offset = 4 if prior else 0
        values["bildungs_nettoaufwand_chf"] = education[offset] - education[offset+1]
        for field, actual in values.items():
            if actual != Decimal(expected[y][field]):
                raise ValueError(f"Thayngen {y} {field}: PDF {actual}, CSV {expected[y][field]}")
            print(f"VALUE OK: Thayngen {y} {field} {actual}")


def check_neuhausen(reader, url, root):
    year = int(re.search(r"Jahresrechnung%20(20\d{2})", url).group(1))
    with (root / "data" / "gemeindevergleich.csv").open(encoding="utf-8", newline="") as f:
        expected = next(r for r in csv.DictReader(f)
                        if r["gemeinde"] == "Neuhausen am Rheinfall" and int(r["jahr"]) == year)
    pages = {p: reader.pages[p-1].extract_text(extraction_mode="layout") or ""
             for p in (4, 5, 6, 16)}
    def first_amount(line):
        match = re.search(r"-?\d[\d'’]*(?:\.\d{2})?", line)
        if not match:
            raise ValueError(f"No amount in Neuhausen row: {line}")
        return Decimal(match.group().replace("'", "").replace("’", ""))
    def row_amount(page, pattern):
        matches = [m for line in pages[page].splitlines() if (m := re.match(pattern, line, re.I))]
        if len(matches) != 1:
            raise ValueError(f"Ambiguous Neuhausen row: {pattern} on page {page}")
        return first_amount(matches[0].string[matches[0].end():])
    values = {"jahresergebnis_chf": row_amount(4, r"^\s*Gesamtergebnis Erfolgsrechnung\s+")}
    for page, account, label, field in (
        (5, 10, "Finanzvermögen", "finanzvermoegen_chf"),
        (5, 14, "Verwaltungsvermögen", "verwaltungsvermoegen_chf"),
        (6, 20, "Fremdkapital", "fremdkapital_chf"),
        (6, 29, "Eigenkapital", "eigenkapital_chf")):
        values[field] = abs(row_amount(page, rf"^\s*{account}\s+{label}\s+"))
    education = re.search(r"^[ \t]*2\s+BILDUNG[ \t]+[^\n]*\n\s*Nettoergebnis\s+([^\n]+)", pages[16], re.M | re.I)
    if not education:
        raise ValueError("Neuhausen education net total not found")
    values["bildungs_nettoaufwand_chf"] = first_amount(education.group(1))
    for field, actual in values.items():
        if actual != Decimal(expected[field]):
            raise ValueError(f"Neuhausen {year} {field}: PDF {actual}, CSV {expected[field]}")
        print(f"VALUE OK: Neuhausen {year} {field} {actual}")



def check_beringen_neunkirch(reader, url, root):
    is_beringen = "beringen.ch/" in url
    name = "Beringen" if is_beringen else "Neunkirch"
    year = int(re.search(r"(?:Rechnung|Abschluss)%20(20\d{2})", url, re.I).group(1))
    if is_beringen:
        assets, liabilities, education = 17, 18, 22
        # The 2024 result is also checked in the 2025 original (prior-year column).
        result_page = 14 if year == 2025 else None
        if year == 2023:
            candidates = []
            for i, sheet in enumerate(reader.pages[:22], 1):
                layout = sheet.extract_text(extraction_mode="layout") or ""
                if re.search(r"^\s*Gesamtergebnis Erfolgsrechnung\s+", layout, re.M) and "Gestufter Erfolgsausweis" in layout:
                    candidates.append(i)
            if len(candidates) != 1:
                raise ValueError(f"Cannot uniquely locate Beringen 2023 result: {candidates}")
            result_page = candidates[0]
            print(f"Beringen 2023 result page: {result_page}")

    else:
        result_page, assets, liabilities, education = {
            2023: (16, 19, 20, 24), 2024: (15, 18, 19, 23),
            2025: (14, 17, 18, 22)}[year]
    with (root / "data" / "gemeindevergleich.csv").open(encoding="utf-8", newline="") as f:
        expected = {int(r["jahr"]): r for r in csv.DictReader(f) if r["gemeinde"] == name}
    def amounts(page, pattern):
        lines = (reader.pages[page-1].extract_text(extraction_mode="layout") or "").splitlines()
        matches = [line for line in lines if re.match(pattern, line, re.I)]
        if len(matches) != 1:
            raise ValueError(f"Ambiguous {name} row {pattern} on page {page}")
        return [Decimal(s.replace("'", "").replace("’", "")) for s in
                re.findall(r"-?\d[\d'’]*\.\d{2}", matches[0])]
    values = {}
    for page, label, field in (
        (assets, "Finanzvermögen", "finanzvermoegen_chf"),
        (assets, "Verwaltungsvermögen", "verwaltungsvermoegen_chf"),
        (liabilities, "Fremdkapital", "fremdkapital_chf"),
        (liabilities, "Eigenkapital", "eigenkapital_chf")):
        a = amounts(page, rf"^\s*Total {label}\s+")
        if len(a) != 4:
            raise ValueError(f"Unexpected balance column count for {name} {year} {label}")
        values[field] = a[3]
    a = amounts(education, r"^\s*2\s+BILDUNG\s+")
    values["bildungs_nettoaufwand_chf"] = a[0] - a[1]
    if result_page:
        if is_beringen and year == 2023:
            layout = reader.pages[result_page-1].extract_text(extraction_mode="layout") or ""
            matches = re.findall(r"^\s*Gesamtergebnis Erfolgsrechnung[^\n]*$", layout, re.M)
            if len(matches) != 1:
                raise ValueError("Ambiguous Beringen 2023 result row")
            a = [Decimal(s.replace("'", "").replace("’", "")) for s in re.findall(r"-?\d[\d'’]*(?:\.\d{2})?", matches[0])]
            if len(a) != 3:
                raise ValueError("Unexpected Beringen 2023 result column count")
        else:
            a = amounts(result_page, r"^\s*Gesamtergebnis Erfolgsrechnung\s+")
        # Neunkirch 2023 text extraction orders the three amounts as prior/current/budget.
        values["jahresergebnis_chf"] = a[1 if name == "Neunkirch" and year == 2023 else 0]
        if is_beringen and year == 2025:
            if a[-1] != Decimal(expected[2024]["jahresergebnis_chf"]):
                raise ValueError("Beringen 2024 prior-year result mismatch")
            print("VALUE OK: Beringen 2024 jahresergebnis_chf", a[-1])
    for field, actual in values.items():
        tolerance = Decimal("0.5") if is_beringen and year == 2023 and field == "jahresergebnis_chf" else Decimal("0")
        if abs(actual - Decimal(expected[year][field])) > tolerance:
            raise ValueError(f"{name} {year} {field}: PDF {actual}, CSV {expected[year][field]}")
        print(f"VALUE OK: {name} {year} {field} {actual}")



def check_school(archive, url, root):
    """Check class components and published totals against pinned school tables."""
    with (root / "data" / "klassenvergleich.csv").open(encoding="utf-8", newline="") as f:
        classes = [r for r in csv.DictReader(f) if r["quelle"] == url]
    if not classes:
        raise ValueError("School archive has no mapped comparison rows")
    with (root / "data" / "gemeindevergleich.csv").open(encoding="utf-8", newline="") as f:
        peers = {(r["jahr"], r["gemeinde"]): r for r in csv.DictReader(f)}
    tables = {}
    for name in archive.namelist():
        for key, prefix in (("kg", "Kindergarten"), ("pri", "Primar"), ("sec", "Sekundar"), ("special", "Sonderklassen")):
            if Path(name).name.startswith(prefix) and name.lower().endswith(".pdf"):
                if key in tables:
                    raise ValueError(f"Duplicate school table {key}")
                reader = PdfReader(io.BytesIO(archive.read(name)))
                if len(reader.pages) != 1:
                    raise ValueError(f"Unexpected school table page count {name}")
                tables[key] = reader.pages[0].extract_text(extraction_mode="layout") or ""
    if set(tables) != {"kg", "pri", "sec", "special"}:
        raise ValueError("Incomplete school archive")
    for r in classes:
        name, year = r["gemeinde"], r["jahr"]
        short = "Neuhausen" if name.startswith("Neuhausen") else name
        def school_rows(key):
            result = []
            for line in tables[key].splitlines():
                if re.match(r"^\s*" + re.escape(short) + r"(?:\s|\*)", line):
                    cells = re.split(r"\s{2,}", line.strip())[1:]
                    if cells and cells[0].isdigit():
                        result.append(cells)
            return result
        kg, pri, sec, special = (school_rows(k) for k in ("kg", "pri", "sec", "special"))
        if len(kg) != 1 or len(pri) != 1 or len(kg[0]) != 4 or len(pri[0]) not in (16, 17):
            raise ValueError(f"Unexpected primary school layout: {name} {year}")
        if len(sec) != (0 if name == "Neunkirch" and int(year) >= 2023 else 2):
            raise ValueError(f"Unexpected secondary school rows: {name} {year}")
        if len(special) != (0 if name == "Neunkirch" else 1):
            raise ValueError(f"Unexpected special school rows: {name} {year}")
        special_cells = [int(v) for v in special[0] if v.isdigit()] if special else []
        sp = special_cells[-4:-2] if short == "Neuhausen" else special_cells[-2:]
        if not special:
            sp = [0, 0]
        if len(sp) != 2:
            raise ValueError(f"Unexpected special school columns: {name} {year}")
        parts = {"kindergarten": int(kg[0][-1]), "primar": int(pri[0][-2]),
                 "real": int(sec[0][-2]) if sec else None,
                 "sekundar": int(sec[1][-2]) if sec else None, "sonderklassen": sp[1]}
        for key, value in parts.items():
            expected = int(r[key]) if r[key] else None
            if expected != value:
                raise ValueError(f"School {name} {year} {key}: PDF {value}, CSV {expected}")
        total = sum(parts.values()) if None not in parts.values() else None
        if total != (int(r["klassen_total"]) if r["klassen_total"] else None):
            raise ValueError(f"Class total mismatch: {name} {year}")
        peer = peers.get((year, name))
        if peer and sec:
            pupils = int(kg[0][2]) + int(pri[0][12]) + int(sec[0][6]) + int(sec[1][6]) + sp[0]
            if pupils != int(peer["schueler_total"]) or total != int(peer["klassen_total"]):
                raise ValueError(f"School totals mismatch: {name} {year}")
        print(f"SCHOOL VALUE OK: {name} {year} class components and available totals")



def check_reserves(reader, url, root):
    """Validate opening and closing balances of account 294 on reviewed pages."""
    with (root / "data" / "reserven.csv").open(encoding="utf-8", newline="") as f:
        rows = [r for r in csv.DictReader(f) if urldefrag(r["quelle"])[0] == url]
    for r in rows:
        year, name = int(r["jahr"]), r["gemeinde"]
        page = int(parse_qs(urldefrag(r["quelle"])[1])["page"][0])
        layout = reader.pages[page-1].extract_text(extraction_mode="layout") or ""
        account = "2940" if name == "Beringen" else "294"
        matches = [m for line in layout.splitlines()
                   if (m := re.match(rf"^\s*{account}\s+(?:Finanzpolitische Reserve(?:\s+2\))?|Reserven)\s+", line))]
        if len(matches) != 1:
            raise ValueError(f"Ambiguous reserve account: {name} {year} page {page}")
        tail = matches[0].string[matches[0].end():]
        amounts = [abs(Decimal(s.replace("'", "").replace("’", "")))
                   for s in re.findall(r"-?\d[\d'’]*(?:\.\d{2})?", tail)]
        if len(amounts) < 2:
            raise ValueError(f"Incomplete reserve row: {name} {year}")
        if name == "Thayngen":
            if year == 2024:
                end = amounts[1]
                # The preceding balance is in the separate 2023 original.
                start = None
            else:
                end, start = amounts[:2]
        else:
            start, end = amounts[0], amounts[-1]
        if end != Decimal(r["reserven_ende_chf"]) or (start is not None and start != Decimal(r["reserven_anfang_chf"])):
            raise ValueError(f"Reserve balance mismatch: {name} {year}: {start}, {end}")
        if name == "Neuhausen am Rheinfall":
            movement = amounts[1:-1]
            if year == 2023:
                movement += [Decimal(0)]
            if movement != [Decimal(r["einlagen_bestandsnachweis_chf"]), Decimal(r["entnahmen_bestandsnachweis_chf"])]:
                raise ValueError(f"Reserve movement mismatch: {name} {year}")
        print(f"RESERVE VALUE OK: {name} {year} closing balance and available opening/movement values")


def download_source(url):
    """Retry transient network errors without accepting changed document hashes."""
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers={"User-Agent": "Finanzmonitor-Beringen/1.0"}), timeout=60) as response:
                return response.read(100 * 1024 * 1024 + 1)
        except (URLError, TimeoutError) as exc:
            if isinstance(exc, HTTPError) and exc.code not in (408, 429, 500, 502, 503, 504):
                raise
            if attempt == 2:
                raise
            print(f"RETRY: {url}: {exc}")
            time.sleep(2 ** attempt)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--record", action="store_true", help="Record hashes after reviewing documents")
    args = parser.parse_args()
    old = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    sources = {}
    for filename in ("gemeindevergleich.csv", "source_evidence.csv", "schueler_wohnort.csv", "reserven.csv", "klassenvergleich.csv"):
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
            data = download_source(url)
            if len(data) > 100 * 1024 * 1024:
                raise ValueError("Document exceeds size limit")
            digest = hashlib.sha256(data).hexdigest()
            if zipfile.is_zipfile(io.BytesIO(data)):
                if pages:
                    raise ValueError("PDF page reference points to ZIP archive")
                with zipfile.ZipFile(io.BytesIO(data)) as archive:
                    members = archive.infolist()
                    if sum(m.file_size for m in members) > 250 * 1024 * 1024:
                        raise ValueError("Archive exceeds uncompressed size limit")
                    if archive.testzip() is not None:
                        raise ValueError("Corrupt ZIP archive")
                    names = sorted(m.filename for m in members if not m.is_dir())
                    if not names:
                        raise ValueError("Empty ZIP archive")
                    for name in names:
                        if not name.lower().endswith(".pdf"):
                            continue
                        reader = PdfReader(io.BytesIO(archive.read(name)))
                        for i, page in enumerate(reader.pages, 1):
                            print(f"BEGIN SCHOOL EXTRACT {url} {name} PAGE {i}")
                            print(page.extract_text(extraction_mode="layout") or "[no text]")
                            print("END SCHOOL EXTRACT")
                    if old.get(url, {}).get("sha256") == digest:
                        check_school(archive, url, ROOT)
                current[url] = {"sha256": digest, "format": "zip", "members": names}
                if old.get(url) != current[url] and not args.record:
                    errors.append(f"New or changed ZIP: {url}")
                print(f"ZIP OK: {digest} {url} {json.dumps(names, ensure_ascii=False)}")
                continue
            if not data.startswith(b"%PDF-"):
                raise ValueError("Unsupported document format")
            reader = PdfReader(io.BytesIO(data))
            count = len(reader.pages)
            if any(not 1 <= p <= count for p in pages):
                raise ValueError(f"Invalid page reference: {pages}; PDF has {count} pages")
            digest = hashlib.sha256(data).hexdigest()
            current[url] = {"sha256": digest, "pages": count}
            # Extract the referenced pages for human review; this is not a numeric verification.
            review_pages = set(pages)
            if any(host in url for host in ("beringen.ch/", "neuhausen.ch/", "neunkirch.ch/")):
                # Locate reserve-related rows throughout the accounts, including detailed ledgers.
                for i, sheet in enumerate(reader.pages, 1):
                    plain = sheet.extract_text() or ""
                    if any(term in plain.lower() for term in ("finanzpolitische reserv", "finanzpolitischen reserv", "29400", "3894", "4894")):
                        review_pages.add(i)
            for page in sorted(review_pages):
                if any(host in url for host in ("thayngen.ch/", "beringen.ch/", "neuhausen.ch/", "neunkirch.ch/")):
                    print(f"BEGIN EXTRACT {url} PAGE {page}")
                    print(reader.pages[page-1].extract_text(extraction_mode="layout") or "[no text]")
                    print("END EXTRACT")
            if "thayngen.ch/" in url and old.get(url) == current[url]:
                check_thayngen(reader, url, ROOT)
            if "neuhausen.ch/" in url and old.get(url) == current[url]:
                check_neuhausen(reader, url, ROOT)
            if ("beringen.ch/" in url or "neunkirch.ch/" in url) and old.get(url) == current[url]:
                check_beringen_neunkirch(reader, url, ROOT)
            if old.get(url) == current[url]:
                check_reserves(reader, url, ROOT)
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
