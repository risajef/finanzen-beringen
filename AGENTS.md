# Änderungen veröffentlichen

- Schließe Änderungen am Finanzmonitor mit einem Commit, einem Push zu GitHub und einem überprüften GitHub-Pages-Deploy ab. Wenn der Nutzer für eine konkrete Aufgabe etwas anderes vorgibt, gilt diese Vorgabe.
- Führe vor dem Commit `python3 scripts/check_data.py`, `node --check app.js` und `git diff --check` aus. Nimm nur Änderungen auf, die zur Aufgabe gehören.
- Der Workflow `.github/workflows/pages.yml` veröffentlicht Pushes nach `main`. Prüfe nach dem Push, dass der Workflow für den gepushten Commit erfolgreich war und die öffentliche Seite die Änderung ausliefert.
- Gib zum Abschluss den Commit und den Link zur veröffentlichten Seite an. Wenn GitHub einen Schritt blockiert, nenne den betroffenen Schritt und den aktuellen Stand.
