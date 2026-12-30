# Vokabelkarten

Beim ersten Start wählst du eine Zielsprache und die Sprachen für deine Übersetzungen. Die Zielsprache bleibt nach dem Speichern in diesem Browserprofil für diese Webadresse festgelegt. Über „Sprachen verwalten“ kannst du später weitere Übersetzungssprachen hinzufügen.

Die Beispielkarte verwendet die erste ausgewählte Übersetzungssprache. Eigene Karten und Lernfortschritt folgen in späteren Arbeitspaketen.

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

[Entwicklungsplan](docs/implementation-plan.md) · [Anforderungen](docs/requirements.md) · [Architektur](docs/architecture.md)
