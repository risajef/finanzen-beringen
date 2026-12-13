#!/usr/bin/env python3
"""Grundprüfung der veröffentlichten CSV-Dateien (ersetzt keine Prüfung von Originalbelegen)."""
import csv
import math
from collections import defaultdict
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
comparison = rows("gemeindevergleich.csv")

assert [int(r["jahr"]) for r in f] == list(range(2012, 2028))
assert len(tasks) == 160, f"Erwarte 160 Aufgabenpositionen, gefunden: {len(tasks)}"
assert len(set((r["jahr"], r["aufgabe"]) for r in tasks)) == len(tasks)
net_by_year = defaultdict(float)
for r in tasks:
    net_by_year[r["jahr"]] += num(r["nettoaufwand_chf"])
education = {r["jahr"]: r for r in tasks if r["aufgabe"] == "Bildung"}

for r in f:
    expense = num(r["gesamtaufwand_chf"])
    income = num(r["gesamtertrag_chf"])
    result = num(r["jahresergebnis_chf"])
    if None not in (expense, income, result):
        assert math.isclose(income - expense, result, rel_tol=0, abs_tol=1.5), ("Ergebnis", r["jahr"])
        assert math.isclose(net_by_year[r["jahr"]], -result, rel_tol=0, abs_tol=1.5), ("Aufgabenbereiche", r["jahr"])
    debt = num(r["fremdkapital_chf"])
    finance_assets = num(r["finanzvermoegen_chf"])
    net_debt = num(r["nettoschuld_i_chf"])
    if None not in (debt, finance_assets, net_debt):
        assert math.isclose(debt - finance_assets, net_debt, rel_tol=0, abs_tol=0.05), ("Nettoschuld I", r["jahr"])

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
    assert cost == num(education[year]["nettoaufwand_chf"]), ("Bildungsaufwand", year)
    if students and cost is not None:
        assert math.isclose(cost / students, num(r["kosten_pro_schueler_chf"]), rel_tol=0, abs_tol=0.02), year
    if count and cost is not None:
        assert math.isclose(cost / count, num(r["kosten_pro_klasse_chf"]), rel_tol=0, abs_tol=0.02), year

for year, expected in [(2024, (637, 35)), (2025, (638, 36))]:
    r = next(s for s in school if int(s["jahr"]) == year)
    assert (int(r["schueler_total"]), int(r["klassen_total"])) == expected
    assert "kantonale" in r["pruefstatus"]

names = {"Beringen", "Thayngen", "Neuhausen am Rheinfall", "Neunkirch"}
assert len(comparison) == 12
assert {(r["jahr"], r["gemeinde"]) for r in comparison} == {
    (str(year), name) for year in range(2023, 2026) for name in names
}
finance_by_year = {r["jahr"]: r for r in f}
budgets = rows("budgetvergleich.csv")
budget_years = [row["jahr"] for row in budgets]
assert budget_years == sorted(set(budget_years))
assert all(str(year) in budget_years for year in range(2018, 2026))
for row in budgets:
    year = row["jahr"]
    account = finance_by_year[year]
    assert account["art"] == "Rechnung" and num(account["jahresergebnis_chf"]) is not None, year
    assert math.isfinite(float(row["budget_chf"])) and row["quelle"].startswith("https://"), year
school_by_year = {r["jahr"]: r for r in school}
for r in comparison:
    year, name = r["jahr"], r["gemeinde"]
    financial_assets = num(r["finanzvermoegen_chf"])
    administrative_assets = num(r["verwaltungsvermoegen_chf"])
    liabilities = num(r["fremdkapital_chf"])
    equity = num(r["eigenkapital_chf"])
    net_debt = num(r["nettoschuld_i_chf"])
    assert math.isclose(financial_assets + administrative_assets, liabilities + equity, rel_tol=0, abs_tol=1.5), (year, name, "Bilanz")
    assert math.isclose(net_debt, liabilities - financial_assets, rel_tol=0, abs_tol=0.02), (year, name, "Nettoschuld I")
    assert num(r["einwohner"]) > 0
    assert math.isclose(num(r["nettoschuld_i_pro_einwohner_chf"]), net_debt / num(r["einwohner"]), rel_tol=0, abs_tol=0.01)
    assert all(r[f"{field}_quelle"].startswith("https://") for field in ("ergebnis", "bilanz", "bildungs", "einwohner"))
    for field in ("schueler_total", "klassen_total"):
        if r[field]:
            assert num(r[field]) > 0 and num(r[field]).is_integer(), (year, name, field)
            assert r["schulstatistik_quelle"].startswith("https://"), (year, name, field)
    assert bool(r["schulstatistik_quelle"]) == any(r[k] for k in ("schueler_total", "klassen_total")), (year, name)
    if name == "Beringen":
        for field in ("jahresergebnis_chf", "finanzvermoegen_chf", "verwaltungsvermoegen_chf",
                      "fremdkapital_chf", "eigenkapital_chf", "nettoschuld_i_chf"):
            assert num(r[field]) == num(finance_by_year[year][field]), (year, field)
        for field in ("bildungs_nettoaufwand_chf", "schueler_total", "klassen_total"):
            assert num(r[field]) == num(school_by_year[year][field]), (year, field)

print(f"OK: {len(f)} Finanzjahre, {len(budgets)} Budgetvergleiche, {len(tasks)} Nettoaufwandswerte, "
      f"{len(school)} Schuljahre, {len(comparison)} Gemeindeabschlüsse.")

# Independent, manually transcribed official reference figures (not a live PDF check).
evidence = rows("source_evidence.csv")
comparison_by_key = {(r["jahr"], r["gemeinde"]): r for r in comparison}
seen = set()
for e in evidence:
    key = (e["jahr"], e["gemeinde"], e["kennzahl"])
    assert key not in seen, key
    seen.add(key)
    actual = num(comparison_by_key[key[:2]][key[2]])
    expected = num(e["wert"])
    tolerance = num(e["toleranz"])
    assert 0 <= tolerance <= 1 and e["quelle"].startswith("https://"), key
    assert actual is not None and math.isclose(actual, expected, rel_tol=0, abs_tol=tolerance), (key, actual, expected, e["quelle"])
assert {(y, n, "einwohner") for y, n in comparison_by_key} <= seen
assert {(y, n, k) for y, n in comparison_by_key if y in ("2023", "2024")
        for k in ("jahresergebnis_chf", "nettoschuld_i_chf")} <= seen
financial_fields = ("jahresergebnis_chf", "finanzvermoegen_chf", "verwaltungsvermoegen_chf", "fremdkapital_chf", "eigenkapital_chf", "bildungs_nettoaufwand_chf")
assert {(y, n, k) for y, n in comparison_by_key for k in financial_fields} <= seen
assert {(y, n, k) for (y, n), r in comparison_by_key.items() for k in ("schueler_total", "klassen_total") if r[k]} <= seen
print(f"OK: {len(evidence)} amtliche Kontrollwerte (manuell erfasst).")

# Validate the separate residence series without treating a multi-year mean as annual data.
residence = rows("schueler_wohnort.csv")
assert len(residence) == len(names)
assert {r["gemeinde"] for r in residence} == names
for r in residence:
    assert (r["schuljahr_von"], r["schuljahr_bis"]) == ("2022/23", "2024/25")
    total = int(r["schueler_summe"])
    average = int(r["schueler_durchschnitt_gerundet"])
    assert total > 0 and abs(total / 3 - average) <= 0.5, r
    assert r["quelle"].startswith("https://"), r

# Cross-check class totals and population across the published comparison datasets.
classes = rows("klassenvergleich.csv")
class_keys = {(r["jahr"], r["gemeinde"]) for r in classes}
assert len(classes) == len(class_keys)
assert class_keys == {(str(y), n) for y in range(2020, 2026) for n in names}
for r in classes:
    parts = [num(r[k]) for k in ("kindergarten", "primar", "real", "sekundar", "sonderklassen")]
    assert all(v is None or (v >= 0 and v.is_integer()) for v in parts), r
    total = num(r["klassen_total"])
    if total is not None:
        assert None not in parts and total == sum(parts), r
    else:
        assert r["hinweis"] and None in parts, r
    peer = comparison_by_key.get((r["jahr"], r["gemeinde"]))
    if peer:
        assert total == num(peer["klassen_total"]), r
        assert num(r["einwohner"]) == num(peer["einwohner"]), r
    assert r["quelle"].startswith("https://") and r["einwohner_quelle"].startswith("https://"), r
print(f"OK: {len(residence)} Wohnortstatistiken, {len(classes)} Klassenvergleichszeilen.")

# Financial policy reserves: arithmetic and continuity, not an operating result.
from decimal import Decimal
reserves = rows("reserven.csv")
reserve_keys = {(r["jahr"], r["gemeinde"]): r for r in reserves}
assert len(reserves) == len(reserve_keys) == len(comparison_by_key)
assert reserve_keys.keys() == comparison_by_key.keys()
for key, r in reserve_keys.items():
    start, end, change, result, adjusted = (Decimal(r[k]) for k in (
        "reserven_anfang_chf", "reserven_ende_chf", "veraenderung_chf",
        "jahresergebnis_chf", "ergebnis_neutralisierte_bestandsveraenderung_chf"))
    assert start >= 0 and end >= 0 and end - start == change, key
    assert result == Decimal(comparison_by_key[key]["jahresergebnis_chf"]), key
    assert result + change == adjusted, key
    deposits = Decimal(r["einlagen_bestandsnachweis_chf"])
    withdrawals = Decimal(r["entnahmen_bestandsnachweis_chf"])
    assert deposits >= 0 and withdrawals >= 0 and deposits - withdrawals == change, key
    assert r["erfolgswirksamkeit_status"].strip(), key
    prior = reserve_keys.get((str(int(key[0])-1), key[1]))
    if prior:
        assert Decimal(prior["reserven_ende_chf"]) == start, key
    assert r["quelle"].startswith("https://"), key
print(f"OK: {len(reserves)} Reservebestände und rechnerisch neutralisierte Ergebnisse.")
