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

Nach `npm ci` den Befehl `npm run mobile:sync` ausführen. Er erstellt das Webpaket und kopiert es in beide Capacitor-Projekte. Dann mit `npx cap open android` in Android Studio oder `npx cap open ios` auf einem Mac in Xcode öffnen. Der lokale Test erfordert keine Veröffentlichung im Store. Beide Apps verwenden SQLite. Es gibt keine Synchronisierung oder Datensicherung. Beim Löschen der App-Daten gehen die lokalen Karten verloren.

Die [Abnahmematrix](docs/acceptance.md) zeigt den Prüfstand je Plattform.

[Entwicklungsplan](docs/implementation-plan.md) · [Anforderungen](docs/requirements.md) · [Architektur](docs/architecture.md)
