# Vokabelkarten

Beim ersten Start wählst du eine Zielsprache und die Sprachen für deine Übersetzungen. Die Zielsprache bleibt nach dem Speichern in diesem Browserprofil für diese Webadresse festgelegt. Über „Sprachen verwalten“ kannst du später weitere Übersetzungssprachen hinzufügen.

Wähle mindestens eine Übersetzungssprache, um über „+ Neue Karte“ eine Vokabel zu speichern. Gib das Zielwort und die Übersetzung ein. Artikel und Wortart sind optional. Die Daten bleiben im aktuellen Browserprofil in IndexedDB.

## Spanisch lernen mit deutschen Übersetzungen

Wenn Spanisch als Zielsprache und Deutsch als Übersetzungssprache eingerichtet sind, liest die App beim Start und beim Speichern der Sprachen die [Seed-Datei](src/data/spanish-german.json). Unter „Karten“ siehst du den ganzen Stapel. „Lernen“ zeigt jeweils eine Karte. Drehe sie um und bewerte deine Antwort, um die nächste Karte zu sehen.

Neue Einträge stehen in Dateireihenfolge vorne. Bereits vorhandene Wortpaare werden übersprungen. Die App merkt sich verarbeitete IDs auch nach dem Löschen einer Karte. Bearbeitete Karten und bisherige Bewertungen bleiben erhalten. Bei Erweiterungen der Datei benötigen neue Karten jeweils eine neue, eindeutige ID.

## Karten und Lernen

- **Karten** zeigt den Stapel. Die Suche findet Wörter, Übersetzungen und zusätzliche Verbformen. Bei einem doppelten Zielwort kannst du die Karte trotzdem speichern. Beim Löschen entfallen auch die zugehörigen Bewertungen.
- **Lernen** zeigt vor der ersten eigenen Karte ein Beispiel. Drehe eine eigene Karte um und bewerte deine Antwort von 1 bis 5. Mit ⇄ wechselst du zwischen zwei unabhängigen Lernreihenfolgen.
- **Statistik** zeigt Tageswerte, Bewertungsverteilung und häufige Fehler. Der Filter schränkt die Auswertung auf eine Spielrichtung ein.

Bei der Wortart „Verb“ kannst du je Seite zusätzlich zur Grundform bis zu drei Formen eingeben. Die Eingabereihenfolge bleibt erhalten.

## Sprache und Darstellung

Beim ersten Start verwendet die App die erste unterstützte Sprache des Browsers. Ohne Treffer startet sie auf Deutsch. Über das Sprachmenü im Kopfbereich wechselst du zwischen Deutsch, Englisch, Spanisch und Hebräisch. Sonne und Mond schalten zwischen heller und dunkler Darstellung um. Die Zielsprache der Karten bleibt unverändert.

## Veröffentlichung und Installation auf dem iPhone

1. Im öffentlichen GitHub-Repository unter **Settings → Pages → Build and deployment → Source** einmalig **GitHub Actions** wählen. Die Website und die mitgelieferte Wortliste sind öffentlich.
2. Nach dem Merge auf `main` führt der Workflow **Publish Vokabelkarten** mit Node.js 24 die Tests und den Build aus und veröffentlicht ausschließlich `dist/`. Bei Bedarf lässt sich der Workflow unter **Actions** für `main` erneut starten.
3. Sobald der Deploy-Job erfolgreich ist, die dort angezeigte Adresse in Safari öffnen. Die Standardadresse ist [roishon.github.io/vocabularyCards-/](https://roishon.github.io/vocabularyCards-/).
4. **Teilen → Zum Home-Bildschirm** wählen, gegebenenfalls **Als Web-App öffnen** aktivieren und **Hinzufügen** tippen.
5. Die App über ihr neues Symbol starten und beim ersten Start online bleiben, bis die Karten geladen und die Dateien zwischengespeichert sind. Die App einmal im Flugmodus erneut öffnen, um die Offline-Nutzung zu prüfen.

Für Updates die App mit Internetverbindung öffnen, alle offenen Instanzen und Tabs der App schließen und erneut starten. Der Service Worker tauscht den Cache nach der vollständigen Installation der neuen Version aus.

## Datensicherung im Browser und in der Web-App

1. In der bisherigen App auf das Download-Symbol in der Kopfzeile tippen. **Backup erstellen → JSON-Datei herunterladen** wählen. Die Datei enthält persönliche Daten im Klartext und gehört weder ins Repository noch in das öffentliche Webverzeichnis.
2. Die Datei zum Beispiel per AirDrop in die Dateien-App des iPhones übertragen.
3. Auf dem iPhone die installierte Web-App über das Symbol öffnen. Die Sicherung lässt sich bereits vor der Sprachwahl über **Datensicherung → Backup auswählen** einlesen.
4. Zeitpunkt, Sprache, Karten- und Bewertungszahl prüfen. **Daten ersetzen** überschreibt den gesamten lokalen Stand. Vorher bei Bedarf ein eigenes Backup erstellen und weitere Tabs schließen.

Die Datei enthält Karten, Einstellungen, beide Lernreihenfolgen, Bewertungen und die bereits verarbeiteten Seed-IDs. Bei ungültigen Dateien oder fehlgeschlagenem Schreiben bleibt der bisherige Stand bestehen. Browserprofile, Webadressen und die installierte Web-App können getrennte Datenbestände haben. Es gibt keine automatische Synchronisierung. Regelmäßige Backups schützen vor Datenverlust beim Löschen der App oder der Website-Daten.

## Entwicklung

Mit Node.js 24 und npm im Projektverzeichnis ausführen.

```sh
npm ci
npm run dev
```

In Codespaces im Reiter **Ports** den von Vite angezeigten Port (normalerweise 5173) im Browser öffnen. Mit Strg+C den Server beenden.

## Prüfung

- `npm test` startet Vitest einmalig.
- `npm run typecheck` prüft die TypeScript-Typen.
- `npm run build` prüft die Typen und erstellt die Produktionsversion unter `dist/`.
- `npm run preview` zeigt den letzten Build im Browser.

## Offline-Test im Browser

Mit `npm run build` und anschließend `npm run preview` die Produktionsversion auf localhost öffnen. Für eine andere Adresse ist HTTPS erforderlich. Nach der ersten vollständigen Installation des Service Workers kann der Browser die App auch bei gestopptem Server unter derselben Adresse öffnen. Der Entwicklungsserver registriert keinen Service Worker. Verschiedene Ports haben getrennte Browserdaten.

## Android und iOS

Nach `npm ci` den Befehl `npm run mobile:sync` ausführen. Er erstellt das Webpaket und kopiert es in beide Capacitor-Projekte. Dann mit `npx cap open android` in Android Studio oder `npx cap open ios` auf einem Mac in Xcode öffnen. Der lokale Test erfordert keine Veröffentlichung im Store. Beide Apps verwenden SQLite. Der JSON-Export und die Wiederherstellung stehen im Browser und in der installierten Web-App zur Verfügung. Die nativen SQLite-Apps haben keine Synchronisierung oder Datensicherung. Beim Löschen der App-Daten gehen die lokalen Karten verloren.

Die [Abnahmematrix](docs/acceptance.md) zeigt den Prüfstand je Plattform.

[Entwicklungsplan](docs/implementation-plan.md) · [Anforderungen](docs/requirements.md) · [Architektur](docs/architecture.md)
