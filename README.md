# Finanzmonitor Beringen

Offene Finanzdaten und interaktives Dashboard für die Gemeinde Beringen (SH).

Die Webseite ist als statische **GitHub Page** konzipiert: [Finanzmonitor öffnen](https://risajef.github.io/finanzen-beringen/). Sie wird über die GitHub-Actions-Datei `.github/workflows/pages.yml` veröffentlicht, sobald in **Settings → Pages → Build and deployment → Source: GitHub Actions** gewählt ist.

## Ansichten

- Jahresergebnisse und Bilanzentwicklung 2012–2027 (Rechnung/Budget deutlich gekennzeichnet)
- Nettoaufwand nach den zehn HRM-Aufgabenbereichen als interaktives Zeitreihendiagramm
- Nettoaufwand Bildung pro Schüler und pro Schulklasse
- Anzahl Schüler und Klassen nach Stufe (Kindergarten, Primar, Real, Sekundar, Sonderklassen)
- Links zu den kantonalen Statistiken, Gemeinderechnungen, Budget und Finanzplan

## Dateien

| Datei | Inhalt |
| --- | --- |
| `index.html`, `app.js`, `styles.css` | GitHub-Pages-Dashboard ohne Framework |
| `data/finanzen.csv` | Gesamtertrag, Aufwand, Jahresergebnis, Vermögen, Schulden, Einwohner |
| `data/nettoaufwand.csv` | Die zehn Aufgabenbereiche pro Jahr |
| `data/bildung.csv` | Schüler, Klassen und berechnete Bildungskennzahlen |
| `data/quellen.json` | Links zu Originaldokumenten und Prüfhinweise |
| `scripts/check_data.py` | Automatische Datenkonsistenzprüfung |

## Schulkosten verstehen

`Kosten pro Schüler = Nettoaufwand des Aufgabenbereichs Bildung im Kalenderjahr / Anzahl Schüler des Schuljahres, das im selben Kalenderjahr beginnt`.

`Kosten pro Klasse = derselbe Nettoaufwand / Anzahl Klassen`.

Dieser Quotient umfasst den **gesamten** kommunalen Aufgabenbereich Bildung, einschliesslich schulnaher Ausgaben, und ist keine amtliche Kostenrechnung einer einzelnen Schulklasse. Kalenderjahr und Schuljahr sind nicht deckungsgleich. Die Zahlen sind ein Indikator zum Zeitvergleich.

**Amtlich veröffentlichte kantonale Erhebungsdaten:**
- 2023/24: 633 Schüler, 34 Klassen (6 Kindergarten, 15 Primar, 6 Real, 6 Sekundar, 1 Sonderklasse).
- 2024/25: 637 Schüler, 35 Klassen (6 Kindergarten, 16 Primar, 6 Real, 6 Sekundar, 1 Sonderklasse).
- 2025/26: 638 Schüler, 36 Klassen (6 Kindergarten, 16 Primar, 6 Real, 6 Sekundar, 2 Sonderklassen).

Quellen: [Verwaltungsbericht Kanton SH 2023](https://sh.ch/CMS/get/file/0be8ea6d-76bf-41cf-852f-9c7cba9dbb63#page=47), [Verwaltungsbericht Kanton SH 2024](https://sh.ch/CMS/get/file/6d1ea56c-8e0f-41bc-a099-a96c443f2103#page=27), [Verwaltungsbericht 2025](https://sh.ch/CMS/get/file/3f9aec19-acc8-4db8-928d-82e5f88e453f#page=45).

Die früheren Schülerzahlen 2018–2022 sind vorerst aus der ursprünglichen Google-Tabelle übernommen; Klassenanzahlen fehlen, bis sie pro Jahr mit amtlichen Quellen belegt werden können.

## Qualität und Herkunft

- Grundlage ist die Google-Tabelle [Bilanz](https://docs.google.com/spreadsheets/d/1fozR4aMDk4EUMdLx-J3-uOmvE3E-w45Ybo3PBJK0X50/edit) sowie mehrere Gemeinderechnungen aus Google Drive.
- Die für 2020–2025 publizierten **Bilanz-Kernzahlen** wurden mit den Originalrechnungen abgeglichen. Die vollständige visuelle Einzelprüfung sämtlicher PDFs und Aufgabenwerte ist **noch offen**.
- Der Nettoaufwand je Aufgabenbereich ist aus der Tabelle übernommen und muss zum Teil noch einzeln überprüft werden.
- Die Umstellung auf HRM2 2020 schränkt die Vergleichbarkeit zu älteren Jahreszahlen ein.
- Die kantonalen Klassenzahlen sind laut Kanton vor BFS-Validierung ohne Gewähr. Ihre Klassen entsprechen nicht zwingend Vollzeitpensen.
- Google-Drive-Kopien der Jahresrechnungen können eine Anmeldung erfordern.

## Entwicklung

Mit `python3 scripts/check_data.py` prüfst du grundlegende Rechenidentitäten und Datenstrukturen. Dies ersetzt keine fachliche Revision der Quellendokumente.

Das Dashboard benötigt einen Webserver, weil CSV-Dateien mit `fetch` geladen werden. Für die lokale Vorschau: `python3 -m http.server 8000`, dann `http://localhost:8000` öffnen.

**Stand der Daten: 10. Dezember 2026. Keine amtliche Veröffentlichung.**

### Originalstatistiken 2020/21–2025/26
Alle sechs Jahrgänge aus dem kantonalen Schulstatistik-Archiv wurden für Beringen abgeglichen. Klassentotale: 31, 33, 34, 34, 35, 36. `data/klassenvergleich.csv` enthält zusätzlich die vier Gemeinden; Neunkirch ab 2023 ohne Gesamtzahl wegen GOSU, Neuhausen ohne separat ausgewiesene Einführungsklassen für Fremdsprachige.
