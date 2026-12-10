# Finanzmonitor Beringen

Offenes, unabhängiges Datenprojekt zur Entwicklung der Gemeindefinanzen von Beringen (SH).

Enthält ein statisches Dashboard (ohne Build-Schritt) und maschinenlesbare CSV-Daten für Jahresergebnis, Bilanz, Nettoaufwand nach HRM-Aufgabenbereich und Schulkostenkennzahlen.

## Daten und Transparenz
Die Ausgangsdaten stammen aus der persönlichen Tabelle «Bilanz» und wurden teilweise mit den Jahresrechnungen der Gemeinde Beringen abgeglichen. **Nicht alle Werte sind vollständig geprüft**: Bitte jeweils `pruefstatus` beachten. Finanzplan- und Budgetwerte sind keine Rechnungsergebnisse. Ab 2020 gilt HRM2; ältere Aufgabenpositionen sind nur eingeschränkt vergleichbar.

- `data/finanzen.csv`: Jahresergebnisse, Bilanz, Einwohner und Status.
- `data/nettoaufwand.csv`: HRM-Aufgabenbereiche. Positive Zahlen = Nettoaufwand, negative Zahlen = Nettoertrag.
- `data/bildung.csv`: Schülerinnen/Schüler, Klassen und abgeleitete Bildungsausgaben je Schüler/Klasse. Schülerzahl aus Schuljahr YYYY/YYYY+1, Bildungskosten aus Kalenderjahr YYYY. Das ist eine **Näherung**, keine amtliche Vollkostenrechnung je Schulklasse.
- `data/quellen.json`: Dokumentlinks und Hinweise zur Provenienz.
- `scripts/validate.py`: Grundprüfungen auf Datentypen, Konsistenz und fehlende Quellverweise.

## Webseite
`index.html` ist für GitHub Pages vorbereitet. In **Settings → Pages → Deploy from a branch → main / (root)** aktivieren. Danach unter `https://risajef.github.io/finanzen-beringen/` erreichbar, sobald GitHub Pages die Veröffentlichung bestätigt. Die GitHub-Einstellung wird durch dieses Repository nicht automatisch verändert.

## Wichtige Einschränkungen
Die vollständige visuelle Prüfung der Original-PDFs steht noch aus. Die Tabelle Neunkirch ist nicht enthalten. Insbesondere die Klassenanzahl 2024/25 ist eine **Planungszahl** (6 Kindergarten-, 17 Primar-, 12 Oberstufenklassen) aus einer Gemeinderatsvorlage vom 12.02.2024 und kein verifizierter Ist-Bestand. Klassendaten für andere Jahre werden nicht erfunden.

Einzelne Quellenlinks zeigen auf Google-Drive-Kopien und sind möglicherweise nicht öffentlich zugänglich. Amtlich publizierte Originale werden bevorzugt, wo bekannt.

**Stand der Datengrundlage: 10. Dezember 2026. Keine amtliche Publikation.**
