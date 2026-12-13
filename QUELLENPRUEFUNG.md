# Quellenprüfung Gemeindevergleich – 13. Dezember 2026

## Ergebnis und Umfang

Die finanziellen Ausgangswerte in gemeindevergleich.csv für Beringen, Thayngen, Neuhausen am Rheinfall und Neunkirch (2023–2025) wurden mit den Originalrechnungen abgeglichen. [Quellenprüflauf Nr. 19](https://github.com/risajef/finanzen-beringen/actions/runs/49129461976): 72 VALUE OK, 16 PDF OK, 6 ZIP OK, keine Fehler. [Konsistenzprüfung Nr. 64](https://github.com/risajef/finanzen-beringen/actions/runs/49130323768) erfolgreich, einschliesslich Vollständigkeit der Kontrollwerte und Reservearithmetik.

- [110 amtliche Kontrollwerte](data/source_evidence.csv): 72 Finanzwerte, 12 Einwohnerzahlen, 8 kantonale Nettoschulden und 18 Schüler-/Klassentotale.
- [22 SHA-256-Prüfsummen](data/source_hashes.json): 16 PDFs und 6 ZIP-Archive. Die Hashes belegen die Dokumentidentität, nicht allein die sachliche Richtigkeit.
- Die sechs finanziellen Ausgangsgrössen pro Abschluss werden direkt anhand der geprüften PDF-Layouts abgeglichen. Abgeleitete Nettoschulden und Pro-Kopf-Werte werden rechnerisch geprüft.
- Der Umfang ist der Gemeindevergleich und die ergänzenden Klassen- und Reservedaten, nicht eine vollständige Originalprüfung sämtlicher historischer Beringer Finanzjahre, Budgets oder Finanzpläne.

## Festgestellte Fehler und Korrekturen

| Befund | Massnahme |
|---|---|
| Neuhausen Bildungsnettoaufwand 2023: 16’874’537 statt 16’874’538 CHF | Publiziertes Nettoergebnis übernommen ([S. 16](https://neuhausen.ch/fileupload/Jahresrechnung%202023%20genehmigte%20Version.pdf#page=16)). |
| Neuhausen Bildungsnettoaufwand 2025: 19’660’687 statt 19’660’688 CHF | Publiziertes Nettoergebnis übernommen ([S. 16](https://neuhausen.ch/fileupload/Jahresrechnung%202025.pdf#page=16)). |
| Thayngen 2024 und 2025 identische Quellenverweise | Kein Fehler: Die Jahresrechnung 2025 enthält beide Rechnungsspalten auf S. 20, 23 und 27. |
| Beringen 2023 Parser las 124’425.81 CHF aus Vorjahresspalte | Korrigiert. Rechnung 2023 publiziert 151’917 CHF gerundet, CSV 151’917.38 CHF; Toleranz 0.50 CHF. |
| Neuhausen 2024 Nettoschuld I kantonal −8’749’070 CHF gegenüber CSV −8’749’069 CHF | Abweichung von 1 CHF bei gerundeten Ausgangswerten dokumentiert; keine unbelegte Änderung. |

## Bildung

Schüler- und Klassentotale 2023–2025 für Beringen, Thayngen und Neuhausen wurden anhand der vier PDF-Tabellen pro Schuljahr kontrolliert. Klassenzahlen nach Schulstufe 2020–2025 wurden ebenfalls abgeglichen. Neunkirchs fehlende Oberstufentotale sind durch GOSU begründet und werden nicht als null behandelt. Neuhausens Einführungsklassen werden nicht zusätzlich gezählt.

Der Bildungsnettoaufwand der Funktion 2 umfasst mehr als Unterrichtskosten; das Kalenderjahr wird durch die Schülerzahl des beginnenden Schuljahres geteilt. [Wohnortstatistik](data/schueler_wohnort.csv) separat: Dreijahresdurchschnitt 2022/23–2024/25. Eine geeignete jährliche Wohnortreihe wurde bislang nicht belegt; keine Schätzung oder Vermischung mit Schulortzahlen.

## Finanzpolitische Reserven

[Reservedaten](data/reserven.csv): Konto 294, Anfangs- und Schlussbestände, Einlagen, Entnahmen und rechnerisch neutralisierte Bestandsveränderung für alle zwölf Abschlüsse. Neuhausen 2025: Einlagen 38 Mio. CHF, Entnahmen 4.6982 Mio. CHF, Nettozunahme 33.3018 Mio. CHF. Thayngen 2025: Einlagen 1.5 Mio. CHF und Entnahmen 2’141’349.02 CHF.

Die Kennzahl Jahresergebnis plus Bestandsveränderung ist ausdrücklich **kein operatives Ergebnis**. Neuhausens Einlagen sind als Aufwand belegt; die Erfolgswirksamkeit einzelner Entnahmen und die detaillierten Gegenkonten Thayngens sind nicht vollständig nachgewiesen. Die Unsicherheit steht im CSV. Die Kennzahl wird daher nicht als abschliessend verifiziertes Ergebnis vor erfolgswirksamen Reservebuchungen bezeichnet.

## Reproduzierbarkeit

- `python3 scripts/check_data.py`: Konsistenz, vollständige Kontrollwerte, Klassen- und Wohnortdaten, Reservearithmetik.
- `python3 -m pip install pypdf`, danach `python3 scripts/check_sources.py`: Abruf, Seitenreferenzen, ZIP-Integrität, SHA-256 und 72 direkte finanzielle Betragsprüfungen.
- `--record` nur nach bewusster Kontrolle neuer oder geänderter Dokumente.
- Die Schulstatistik wird zusätzlich direkt aus den sechs ZIP-Archiven geprüft: [Quellenprüflauf Nr. 20](https://github.com/risajef/finanzen-beringen/actions/runs/49130618060) bestätigt 24 von 24 Gemeinde-/Schuljahresdatensätzen einschliesslich der Klassenkomponenten und verfügbaren Schülertotale. Der integrierte [Quellenprüflauf Nr. 22](https://github.com/risajef/finanzen-beringen/actions/runs/49130984827) ist vollständig erfolgreich: 72 finanzielle Betragsprüfungen, 24 Schulstatistikdatensätze, 12 Reservebestandsprüfungen, 16 PDFs und 6 ZIP-Archive. Der vorherige Lauf Nr. 21 scheiterte an Zeitüberschreitungen beim Abruf der Neunkircher PDFs, nicht an festgestellten Betragsabweichungen. Die Wiederholungslogik behebt den vorübergehenden Abruffehler im Lauf Nr. 22.

## Verbleibende Grenzen

Jährliche Wohnortzahlen und detaillierte Erfolgsrechnungskonten einzelner Reserveentnahmen bleiben offen. Die automatisierte Reservebestandsprüfung ist abgeschlossen; sie bestätigt Bestandswerte und verfügbare Bewegungswerte, nicht die Erfolgswirksamkeit jeder Buchung. Die geprüften finanziellen Ausgangswerte des Gemeindevergleichs sind abgeschlossen. Die Prüfung ist keine amtliche Revision.
