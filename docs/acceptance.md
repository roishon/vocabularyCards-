# Abnahme des Vokabelkarten-MVP

Die Fälle entsprechen den [Akzeptanzkriterien](requirements.md). Die Webspalte fasst automatisierte Prüfungen und Bedienung des Produktionsbuilds in Chromium zusammen. Die Tests unter Node verwenden fake-indexeddb und SQLite. Sie ersetzen keine Prüfung der nativen Apps.

| Fall | Geprüftes Verhalten | Web | Android | iOS |
| --- | --- | --- | --- | --- |
| AK-01 | Feste Zielsprache und weitere Übersetzungssprachen | bestanden | ungeprüft | ungeprüft |
| AK-02 | Flagge, Duplikatwarnung, Abbruch, Speichern und Suche | bestanden | ungeprüft | ungeprüft |
| AK-03 | Getrennte Stapel mit 100 Karten | bestanden | ungeprüft | ungeprüft |
| AK-04 | Neun Wortarten und erneutes Öffnen | bestanden | ungeprüft | ungeprüft |
| AK-05 | Korrektur, Löschabbruch und Neuberechnung historischer Werte | bestanden | ungeprüft | ungeprüft |
| AK-06 | Offline erstellen, lernen, neu starten und Statistik lesen | bestanden | ungeprüft | ungeprüft |
| AK-07 | Tageszahl, Durchschnitt und Verteilung | bestanden | ungeprüft | ungeprüft |
| AK-08 | Hebräisch und Dunkelmodus nach Neustart | bestanden | ungeprüft | ungeprüft |
| AK-09 | Karte ohne Wortart | bestanden | ungeprüft | ungeprüft |
| AK-10 | Zusatzfelder nur bei Verben, höchstens drei je Seite | bestanden | ungeprüft | ungeprüft |
| AK-11 | Reihenfolge der spanischen Verbformen | bestanden | ungeprüft | ungeprüft |
| AK-12 | Zusatzformen nur auf der Übersetzungsseite | bestanden | ungeprüft | ungeprüft |
| AK-13 | Kleine Stapel und Mindestabstand | bestanden | ungeprüft | ungeprüft |
| AK-14 | Erfolgsserie, Rücksetzung und Abschluss der Lernphase | bestanden | ungeprüft | ungeprüft |
| AK-15 | Unterschiedliche Karten pro Tag zählen | bestanden | ungeprüft | ungeprüft |
| AK-16 | Bewertungen 1 bis 3 als Fehler zählen | bestanden | ungeprüft | ungeprüft |
| AK-17 | Gemeinsame und gefilterte Statistik | bestanden | ungeprüft | ungeprüft |

## Prüfwege

- Mit Node.js 24 und `npm test` die Komponenten-, Fachlogik- und Speichertests ausführen. Die gemeinsamen Speichertests in `src/storage/contracts.test.ts` nutzen zusätzlich die SQLite-Engine von Node.
- Web über `npm run build` und `npm run preview` mit eigenem Testprofil starten. Bei 1100 Pixeln Karten mit Verbformen und doppeltem Zielwort anlegen, bearbeiten und löschen. Nach Aktivierung des Service Workers Server stoppen. Bei 360 Pixeln mit demselben Profil neu öffnen, weitere Karte anlegen und in beiden Richtungen bewerten. Statistik filtern, Hebräisch und Dunkelmodus wählen. Browser wieder schließen und bei 768 Pixeln Einstellungen und Verlauf kontrollieren.
- Für Android und iOS jeweils nach `npm run mobile:sync` lokal bauen und die Fälle auf einem Gerät oder Simulator prüfen. Besonders wichtig sind echter SQLite-Zugriff, Touch-Bedienung sowie Kaltstart ohne Netz nach vollständigem Beenden. Die Projekte sind synchronisiert. Native Builds und Gerätetests stehen aus.
