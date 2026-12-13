# Quellenprüfung Gemeindevergleich – 13. Dezember 2026

## Prüfstand

77 amtliche Kontrollwerte in [source_evidence.csv](data/source_evidence.csv). Der Abgleich besteht in [GitHub Actions Nr. 41](https://github.com/risajef/finanzen-beringen/actions/runs/49127679505). Die Prüfsummen von 14 PDFs und drei ZIP-Archiven sind in [source_hashes.json](data/source_hashes.json) festgehalten. Ein Hash bestätigt die Dokumentidentität, nicht die richtige Interpretation der Tabelle.

## Finanzwerte

- Thayngen 2023–2025: Ergebnisse, vier Bilanzpositionen und Bildungsnettoaufwand bestätigt. Die Jahresrechnung 2025 enthält sowohl Rechnung 2025 als auch Rechnung 2024; identische Quellenverweise sind korrekt. [Extrahierte Tabellen](https://github.com/risajef/finanzen-beringen/actions/runs/49126996009/job/151120985932).
- Beringen, Neuhausen und Neunkirch 2024/25: Ergebnisse (2024 teilweise kantonal gerundet), Bilanzpositionen und Bildungsnettoaufwand gegengeprüft.
- Neuhausen 2025: Bildungsnettoaufwand um CHF 1 auf CHF 19’660’688 korrigiert.
- Neuhausen 2024: Kantonal publizierte Nettoschuld I CHF −8’749’070 gegenüber CSV CHF −8’749’069. Rundungsabweichung; die CSV bleibt bis zur Prüfung der ungerundeten Bilanz unverändert.
- Einwohnerzahlen 2023–2025 aller vier Gemeinden bestätigt.

## Finanzpolitische Reserven

Thayngen: Die Veränderung der Reserven (Bilanzkonto 294) beträgt 2023 −150’000, 2024 +1’000’000 und 2025 −641’349.02 CHF (Bestände positiv dargestellt). Das rechnerische Ergebnis nach Neutralisierung dieser Veränderungen beträgt 8’959.12, 1’010’722.23 und −625’144.64 CHF. 2025 stehen ausserordentlichem Aufwand von 1’500’000 CHF ausserordentliche Erträge von 2’141’349.02 CHF gegenüber. Für eine einheitliche Kennzahl sind die zugehörigen Erfolgsrechnungskonten (insbesondere 3894/4894) zu prüfen; Bestandsveränderungen allein sind kein genereller Ersatz.

## Bildung

Der Bildungsnettoaufwand der Funktion 2 geteilt durch die Schülerzahl des im Rechnungsjahr beginnenden Schuljahres ist kein Mass reiner Unterrichtskosten. Die Website erläutert die Einschränkungen. Wohnort und Schulstandort werden getrennt dargestellt. [Wohnortstatistik](data/schueler_wohnort.csv): Dreijahresdurchschnitt 2022/23–2024/25, nicht als Jahreswert verwendbar. Neunkirchs fehlende Gesamttotale wegen GOSU sind nicht null.

## Automatische Prüfung

- `python3 scripts/check_data.py`: interne Konsistenz und manuell erfasste Kontrollwerte.
- `python3 -m pip install pypdf` und `python3 scripts/check_sources.py`: Dokumentabruf, PDF-Seiten, ZIP-Integrität, SHA-256 und Textauszüge zur fachlichen Prüfung.
- `--record` nur nach bewusster Prüfung neuer bzw. geänderter Dokumente verwenden.
- Der separate Workflow source-audit.yml stellt Prüfprotokolle als Artefakte bereit. Der Lauf nach Hinterlegung aller 17 Prüfsummen und Erweiterung der Extraktion ist noch nicht bestätigt.

## Noch offen

- Einzelwerte der Schulstatistik 2023–2025 anhand der extrahierten Tabellen überprüfen, ältere Schuljahre ergänzend prüfen.
- Jährliche Wohnortzahlen beschaffen, falls verfügbar.
- Finanzpolitische Reserven anhand der Erfolgsrechnungskonten aller Gemeinden verifizieren und vergleichbar darstellen.
- Noch fehlende Einzelbelege 2023 für Beringen, Neuhausen und Neunkirch prüfen.
- Automatisierte layout- und spaltengenaue Betragsprüfung implementieren; Textauszüge allein gelten nicht als automatischer Nachweis.
