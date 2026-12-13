# Quellenprüfung Gemeindevergleich – 13. Dezember 2026

## Bestätigte Kontrollwerte

In data/source_evidence.csv sind 50 unabhängig übertragene amtliche Kontrollwerte dokumentiert: 12 Einwohnerzahlen, 8 kantonale Jahresergebnisse und 8 Nettoschulden I sowie 22 kommunale Originalwerte. Die kantonalen Zahlen sind auf ganze Franken gerundet. Für Neuhausen 2024 besteht bei der Nettoschuld I eine Abweichung von CHF 1 (CSV −8’749’069, Kanton −8’749’070); bis zur Prüfung der ungerundeten Bilanz bleibt der CSV-Wert erhalten. Die Toleranz von CHF 1 gilt nur für diesen Kontrollwert.

## Thayngen

2024: CHF 10’722.23 Jahresergebnis im CSV stimmt gerundet mit der kantonalen Tabelle überein. Die [Finanzierungstabelle](https://sh.ch/CMS/get/file/a4292675-08fc-486a-9947-75df122d6c1f#page=14) weist eine Eigenkapitaleinlage von CHF 1 Mio. aus. Vor dieser Einlage beträgt das rechnerische Ergebnis CHF 1’010’722.23. Das Ergebnis im CSV bleibt unverändert.

2024 und 2025 verwenden dieselben kommunalen PDF-Seiten 20, 23 und 27. Das PDF war bei der Prüfung nicht abrufbar. Die Seiten können Vorjahreswerte enthalten; dies ist nicht bestätigt. Die bisherigen Verweise werden als Herkunftsnachweis beibehalten und die unabhängigen Kontrollquellen separat dokumentiert. Die Bilanz-Einzelpositionen, Bildungsaufwendungen und Finanzwerte 2025 gelten nicht als unabhängig bestätigt.

## Bildung

Der Bildungsnettoaufwand der Funktion 2 geteilt durch die Schülerzahl des im Rechnungsjahr beginnenden Schuljahrs ist kein Mass der reinen Unterrichtskosten. Wohnort und Schulstandort sowie Schulverbände sind zu unterscheiden. Neunkirch: fehlende gemeindespezifische Gesamttotale nicht als null interpretieren. Der Test erlaubt nun belegte Ergänzungen unabhängig von der Gemeinde. Keine Schätzwerte eingesetzt.

## Offene Arbeiten

- Kommunale Originalrechnungen und richtige Spalten, insbesondere Thayngen 2024/25, prüfen.
- Finanzwerte 2025 unabhängig gegenprüfen.
- Bilanz-Einzelpositionen, Funktion 2 und Schulstatistiken aller Gemeinden prüfen.
- Schüler nach Wohnort und Schulstandort getrennt erfassen; keine Mischquotienten.
- Ergebnis vor finanzpolitischen Reserven erst nach einheitlicher Prüfung aller Gemeinden ergänzen.
- PDF-Abruf, Archivierung und SHA-256-Prüfsummen sowie automatisierte Extraktion mit Layoutprüfung ergänzen.

Die automatische Prüfung gleicht die CSV gegen die manuell erfassten amtlichen Referenzwerte ab, lädt aber keine PDFs herunter. Ein bestandener Test bedeutet keine vollständige Originalbelegprüfung.

## Nachprüfung

Beringen: Die Rechnung 2025 wurde über das amtliche Dokumentenverzeichnis gefunden. PDF-Seiten 14, 17, 18, 22 und 42 bestätigen das Ergebnis 2025 und die Bilanz- und Bildungswerte 2024/25. Neuhausen: Originalwerte 2024/25 sind ebenfalls separat hinterlegt; der Bildungsnettoaufwand 2025 wurde um CHF 1 auf CHF 19’660’688 korrigiert. Für die übrigen Gemeinden bleiben die kommunalen Detailbelege offen. Der öffentlich sichtbare Schulvergleich erläutert nun den Unterschied zwischen Wohnort und Schulort.

GitHub Actions Run 49121934440 bestätigte die Konsistenzprüfung nach Einführung der ersten 39 Kontrollwerte; spätere Änderungen benötigen einen eigenen Testlauf.
