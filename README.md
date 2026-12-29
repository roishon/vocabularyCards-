# Vokabelkarten

Die Startansicht zeigt eine umdrehbare Beispielkarte. Die persönlichen Karten und der Lernfortschritt folgen in späteren Arbeitspaketen.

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
