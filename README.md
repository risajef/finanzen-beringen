# Finanzmonitor Beringen

Offene Finanzdaten und interaktives Dashboard für Beringen (SH). Die statische [GitHub Page](https://risajef.github.io/finanzen-beringen/) wird über `.github/workflows/pages.yml` veröffentlicht.

## Daten und Ansichten

| Datei | Inhalt |
| --- | --- |
| `data/finanzen.csv` | Rechnungsergebnisse 2012–2025, Bilanzpositionen und Schulden, Budgets 2026–2027 |
| `data/nettoaufwand.csv` | Nettoaufwand für die zehn funktionalen Aufgabenbereiche |
| `data/bildung.csv` | Schüler, Klassen und Bildungsaufwand in Beringen für 2018/19–2025/26 |
| `data/gemeindevergleich.csv` | Ergebnis, vier Bilanzpositionen, Nettoschuld I und Bildungsaufwand 2023–2025 für Beringen, Thayngen, Neuhausen am Rheinfall und Neunkirch |
| `data/klassenvergleich.csv` | Klassenzahlen und kantonale Einwohnerzahlen der vier Gemeinden für den Vergleich pro 1’000 Einwohner, 2020/21–2025/26 |
| `data/budgetvergleich.csv` | Budgetierte Jahresergebnisse 2018–2025 mit Originalbelegen. Die Rechnungsergebnisse stammen aus `data/finanzen.csv`. |
| `data/finanzplan.csv` | Beringer Finanzplan 2027–2030 mit Budgetstand 2026 |
| `data/source_evidence.csv` | Unabhängig aus amtlichen kantonalen Tabellen übertragene Kontrollwerte mit PDF-Seite und Toleranz |
| `data/reserven.csv` | Finanzpolitische Reservebestände und rechnerisch neutralisierte Bestandsveränderungen |
| `data/schueler_wohnort.csv` | Separate mehrjährige Wohnortstatistik |
| `data/source_hashes.json` | SHA-256 der 22 geprüften Quelldokumente |
| `data/quellen.json` | Links zu den amtlichen Publikationen |

Rechnungen ab 2020 und Budgets stammen aus den Gemeindepublikationen. Für die historischen Abschlüsse dienen kantonale Grunddaten und Funktionstabellen als Quellen. Die Zeilen verweisen auf die verwendeten Originalseiten. Der Wechsel von HRM1 zu HRM2 im Jahr 2020 schränkt die Vergleichbarkeit ein. Die HRM1-Werte für Eigenkapital und Nettoschuld haben eigene Spalten. Beringen fusionierte 2013 mit Guntmadingen.

Nettoschuld I entspricht dem Fremdkapital abzüglich Finanzvermögen. Für den Gemeindevergleich werden die amtlichen kantonalen Einwohnerzahlen zum Jahresende verwendet. Für Beringen 2025 weist die [kantonale Statistik](https://sh.ch/CMS/get/file/45b10759-22a9-4270-b924-4cf08d6a7ff7#page=1) 5’402 Einwohner aus. Die [Gemeinderechnung](https://www.beringen.ch/uploads/files/pdf/Beringen%20Online/Dokumente/Finanzen%20Dokumente/Rechnung%202025.pdf#page=52) verwendet 5’399. In Neuhausen sind Teile der Rechnungsübersicht auf ganze Franken gerundet.

Für die inflationsbereinigte Ansicht werden die amtlichen Jahresmittel des Landesindexes der Konsumentenpreise auf 2025 = 100 umgerechnet. Die Gemeindevergleiche sind nominal. [BFS-Datensatz](https://statistik.admin.ch/de/asset/37071049)

## Schulkosten verstehen

Der Bildungsaufwand entspricht dem Saldo der Funktion 2 «Bildung» in der Erfolgsrechnung. Die Kennzahlen pro Schüler und pro Klasse teilen den Aufwand des Kalenderjahrs durch die Zahl der Schüler beziehungsweise Klassen im darin beginnenden Schuljahr. Der Aufwand umfasst auch Gebäude, Beiträge an Verbände und weitere Bildungsleistungen. Die Schulstatistik ordnet die Zahlen nach Schulort oder Schulorganisation zu. Dadurch können Gastschüler und verbandsübergreifende Kosten die Quotienten beeinflussen. [Kantonales Schulstatistik-Archiv](https://schule.sh.ch/CMS/Webseite/Schulportal-Kanton-Schaffhausen/Schulorganisation/Sch-lerinnen-und-Sch-ler/Sch-lerstatistik-5811319-DE.html)

Der Vergleich pro Einwohner deckt alle vier Gemeinden ab. Für Neunkirch fehlen ab dem Beitritt zur Gemeinsamen Oberstufe Unterklettgau im Schuljahr 2023/24 die gemeindespezifischen Gesamttotale. Bei Neuhausen bleiben separat ausgewiesene Einführungsklassen für Fremdsprachige ausserhalb des Totals. Die Daten für Beringen 2018/19 und 2019/20 stammen aus den kantonalen Verwaltungsberichten. [Verwaltungsbericht 2018](https://sh.ch/CMS/get/file/982836a2-8fbb-4f1e-8d09-cea590739627#page=41) · [Verwaltungsbericht 2019](https://sh.ch/CMS/get/file/7df474aa-2d9b-4068-991d-e2911ec54ffa#page=45)

## Entwicklung

Konsistenzprüfung und Abgleich mit manuell erfassten amtlichen Kontrollwerten mit `python3 scripts/check_data.py`. Die separate Originalbelegprüfung läuft mit `python3 -m pip install pypdf` und `python3 scripts/check_sources.py`. Sie prüft 72 Finanzwerte direkt in den PDFs sowie Seitenreferenzen und Dokumentprüfsummen. Siehe [Quellenprüfbericht](QUELLENPRUEFUNG.md). Für die lokale Vorschau den Webserver mit `python3 -m http.server 8000` starten und `http://localhost:8000` öffnen.

**Datenstand 13. Dezember 2026. Unabhängige Auswertung amtlicher Daten.**
