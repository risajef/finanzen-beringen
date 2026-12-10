#!/usr/bin/env python3
"""Grundprüfung der veröffentlichten CSV-Dateien (ersetzt keine Prüfung von Originalbelegen)."""
import csv
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "data"

def rows(filename):
    with (ROOT / filename).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))

def num(value):
    return float(value) if value not in (None, "") else None

f = rows("finanzen.csv")
tasks = rows("nettoaufwand.csv")
school = rows("bildung.csv")

assert [int(r["jahr"]) for r in f] == list(range(2012, 2028))
assert len(tasks) == 160, f"Erwarte 160 Aufgabenpositionen, gefunden: {len(tasks)}"
assert len(set((r["jahr"], r["aufgabe"]) for r in tasks)) == len(tasks)

for r in f:
    expense = num(r["gesamtaufwand_chf"])
    income = num(r["gesamtertrag_chf"])
    result = num(r["jahresergebnis_chf"])
    if None not in (expense, income, result):
        assert math.isclose(income - expense, result, abs_tol=1.5), ("Ergebnis", r["jahr"])
    debt = num(r["fremdkapital_chf"])
    finance_assets = num(r["finanzvermoegen_chf"])
    net_debt = num(r["nettoschuld_i_chf"])
    if None not in (debt, finance_assets, net_debt):
        assert math.isclose(debt - finance_assets, net_debt, abs_tol=0.05), ("Nettoschuld I", r["jahr"])

pupil_fields = ("kindergarten_schueler", "primarschule_schueler", "realschule_schueler",
                "sekundarschule_schueler", "sonderklassen_schueler")
class_fields = ("kindergarten_klassen", "primarschule_klassen", "realschule_klassen",
                "sekundarschule_klassen", "sonderklassen")

for r in school:
    year = r["jahr"]
    students = num(r["schueler_total"])
    if students is not None:
        assert students == sum(num(r[k]) or 0 for k in pupil_fields), year
    count = num(r["klassen_total"])
    if count is not None:
        assert count == sum(num(r[k]) or 0 for k in class_fields), year
    cost = num(r["bildungs_nettoaufwand_chf"])
    if students and cost is not None:
        assert math.isclose(cost / students, num(r["kosten_pro_schueler_chf"]), abs_tol=0.02), year
    if count and cost is not None:
        assert math.isclose(cost / count, num(r["kosten_pro_klasse_chf"]), abs_tol=0.02), year

for year, expected in [(2024, (637, 35)), (2025, (638, 36))]:
    r = next(s for s in school if int(s["jahr"]) == year)
    assert (int(r["schueler_total"]), int(r["klassen_total"])) == expected
    assert "kantonale" in r["pruefstatus"]

print(f"OK: {len(f)} Finanzjahre, {len(tasks)} Nettoaufwandswerte, {len(school)} Schuljahre.")
