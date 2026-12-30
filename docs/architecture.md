# Architektur der Vokabelkarten – bestätigter Zwischenstand

## 1. Grundarchitektur

Das MVP läuft vollständig offline auf dem jeweiligen Gerät. Es gibt kein Backend und keine Synchronisierung. Entwicklung und Nutzung des Übungsprojekts dürfen keine zusätzlichen Kosten verursachen.

Für eine spätere Phase ist ein Backend mit Java, Spring Boot, Gradle, Spring Data JPA, PostgreSQL und Flyway vorgesehen. Eine REST-API soll die Synchronisierung zwischen Geräten ermöglichen.

## 2. Oberfläche

Web, Android und iOS teilen sich eine Codebasis mit React und TypeScript. Capacitor bindet die mobilen Plattformen an.

## 3. Lokale Datenhaltung

Die Webanwendung verwendet IndexedDB, die mobilen Apps verwenden SQLite. Repository-Interfaces trennen die Geschäftslogik von der jeweiligen Datenbank.

Im Browser implementiert `IndexedDbRepositories` die vier Repository-Schnittstellen über Dexie und die lokale IndexedDB-Datenbank `vocabulary-cards`. Die Methode `transaction` fasst zusammengehörige Schreibvorgänge zusammen. Fehler müssen den Callback verlassen, damit alle Änderungen zurückgerollt werden. Der Callback darf nur auf Datenbankoperationen warten.

## 4. Schichten und Datenmodelle

React-Komponenten übernehmen Darstellung und Eingaben. Services enthalten die Geschäftslogik und greifen über Repositories auf die Daten zu. Das MVP verwendet gemeinsame TypeScript-Domänenmodelle ohne separate DTO-Schicht. DTOs und Mapper können später an der REST-Schnittstelle ergänzt werden.
Repository-Klassen implementieren ihre Schnittstellen explizit mit `implements`. Sie erhalten den Speicher über den Konstruktor. Services erhalten ihre Abhängigkeiten ebenfalls über den Konstruktor und verwenden die Repository-Interfaces.

## 5. Domänenmodell

### 5.1 Karte und Kartenseiten

Eine Karte (`Card`) hat zwei Seiten (`CardSide`) für Zielwort und Übersetzung. Die optionale Wortart (`wordType`) gehört zur Karte. Der Benutzer wählt sie einmal für beide Seiten aus. Bei der Wortart „Verb“ kann er die Verbformen je Seite unabhängig voneinander angeben.

### 5.2 Verbformen

Bei Verben enthält `CardSide.word` die Grundform. Das optionale Feld `CardSide.verbForms` enthält bis zu drei zusätzliche Formen in Eingabereihenfolge. Die Positionen sind an keine grammatische Person, Zeitform oder Verbform gebunden. Beispiel für insgesamt vier Zeilen ist `word = "ir"` mit `verbForms = ["va", "fui", "vaya"]`.

### 5.3 Lernfortschritt je Spielrichtung

Jede Karte hat genau zwei `CardProgress`-Einträge, je einen für `TARGET_TO_ORIGIN` und `ORIGIN_TO_TARGET`. Der zusammengesetzte Schlüssel besteht aus `cardId` (string) und `direction` (Direction).

Jeder Eintrag enthält die Stapelposition `position` (number). Der Zähler `consecutiveSuccesses` (number) speichert die Erfolgsserie der Lernphase je Richtung und bleibt nach deren Abschluss auf 3. Bis zur ersten Bewertung in dieser Richtung bleiben `lastRating` (number, 1 bis 5) und `lastReviewedAt` (Date) leer. Eine Bewertung aktualisiert nur die aktive Spielrichtung.

### 5.4 Lernversuche

Für jeden bewerteten Lernversuch wird ein neuer `Review`-Eintrag mit eigener `id` (string), `cardId` (string), `direction` (Direction), `rating` (number, 1 bis 5) und `reviewedAt` (Date) gespeichert. Eine Karte kann beliebig viele Lernversuche haben, anfangs keinen.

Während `CardProgress` den aktuellen Lernstand abbildet, liefern die einzelnen Lernversuche die Historie für die Statistiken. Eine neue Bewertung lässt frühere Einträge unverändert.

### 5.5 Persönliche Einstellungen

Pro Installation wird ein einziges `Settings`-Objekt lokal gespeichert.

| Feld | Typ | Bedeutung |
| --- | --- | --- |
| `targetLanguage` | `Language` | Bei der Einrichtung festgelegte Zielsprache |
| `originLanguages` | `Language[]` | Aktivierte Orgssprachen |
| `uiLanguage` | `Language` | Sprache der Oberfläche, zunächst automatisch erkannt und manuell änderbar |
| `theme` | `Theme` | Helle oder dunkle Darstellung |
| `learningDirection` | `Direction` | Zuletzt verwendete Spielrichtung, die beim nächsten Öffnen wieder aktiv ist |

`Language` umfasst `DE`, `EN`, `ES` und `HE`. Für `Theme` stehen `LIGHT` und `DARK` zur Auswahl.

## 6. Datenbankdesign

### 6.1 Karten und Kartenseiten

SQLite und später PostgreSQL speichern Karten und Kartenseiten in zwei Tabellen.

| Tabelle | Primärschlüssel | Weitere Spalten |
| --- | --- | --- |
| `cards` | `id` | `word_type`, `created_at`, `updated_at` |
| `card_sides` | `id` | `card_id`, `side_type`, `language`, `word`, `article`, `verb_form_1`, `verb_form_2`, `verb_form_3` |

`card_sides.card_id` verweist auf `cards.id`. Jede Karte hat eine Seite vom Typ `TARGET` und eine vom Typ `ORIGIN`. Beide Seiten sind erforderlich. `UNIQUE (card_id, side_type)` verhindert doppelte Seiten desselben Typs. Wortart, Artikel und zusätzliche Verbformen sind optional.

In IndexedDB liegen `targetSide` und `originSide` als verschachtelte Objekte im Kartendatensatz. Das Repository kapselt die Unterschiede zwischen beiden Speicherformen.

### 6.2 Lernfortschritt je Spielrichtung

Die SQLite-Tabelle `card_progress` enthält pro Karte einen Eintrag je Spielrichtung. Der Primärschlüssel ist `(card_id, direction)`.

| Spalte | SQLite-Typ | Regeln |
| --- | --- | --- |
| `card_id` | TEXT | `NOT NULL REFERENCES cards(id) ON DELETE CASCADE` |
| `direction` | TEXT | `NOT NULL`, entweder `TARGET_TO_ORIGIN` oder `ORIGIN_TO_TARGET` |
| `position` | INTEGER | `NOT NULL CHECK (position >= 1)` |
| `consecutive_successes` | INTEGER | `NOT NULL DEFAULT 0 CHECK (consecutive_successes BETWEEN 0 AND 3)` |
| `last_rating` | INTEGER | `CHECK (last_rating BETWEEN 1 AND 5)`, anfangs `NULL` |
| `last_reviewed_at` | TEXT | Anfangs `NULL` |

Der Index `idx_progress_direction_position` auf `(direction, position)` unterstützt die Suche nach der nächsten Karte. Beim Löschen einer Karte entfallen beide Fortschrittseinträge.

### 6.3 Bewertungshistorie

Die SQLite-Tabelle `reviews` enthält einen Eintrag je bewertetem Lernversuch.

| Spalte | SQLite-Typ | Regeln |
| --- | --- | --- |
| `id` | TEXT | `PRIMARY KEY NOT NULL` |
| `card_id` | TEXT | `NOT NULL REFERENCES cards(id) ON DELETE CASCADE` |
| `direction` | TEXT | `NOT NULL`, entweder `TARGET_TO_ORIGIN` oder `ORIGIN_TO_TARGET` |
| `rating` | INTEGER | `NOT NULL CHECK (rating BETWEEN 1 AND 5)` |
| `reviewed_at` | TEXT | `NOT NULL` |

Beim Löschen einer Karte entfernt SQLite alle zugehörigen Bewertungen beider Richtungen über den Fremdschlüssel. Die Fremdschlüsselprüfung muss je Verbindung aktiv sein. In IndexedDB löscht das Repository die Bewertungen zusammen mit Karte und Lernfortschritt in einer Transaktion. Historische Statistiken beruhen auf den verbleibenden Bewertungen.

### 6.4 Persönliche Einstellungen

Die SQLite-Tabelle `settings` enthält nach der Einrichtung einen Datensatz pro Installation.

| Spalte | SQLite-Typ | Regeln |
| --- | --- | --- |
| `id` | INTEGER | `PRIMARY KEY CHECK (id = 1)` |
| `target_language` | TEXT | `NOT NULL` |
| `origin_languages` | TEXT | `NOT NULL`, JSON-Array der aktivierten Sprachcodes, z. B. `["DE", "EN", "HE"]` |
| `ui_language` | TEXT | `NOT NULL` |
| `theme` | TEXT | `NOT NULL` |
| `learning_direction` | TEXT | `NOT NULL` |

Das SQLite-Repository wandelt `originLanguages` beim Speichern in JSON-Text und beim Lesen zurück in ein Array. In IndexedDB bleibt das Array Teil des Einstellungsobjekts.

## 7. Wiederholungsalgorithmus

### 7.1 Abstand bis zur Wiederholung

Für einen nicht leeren Stapel zählt `n` alle Karten einschließlich der gerade bewerteten Karte. Für die Bewertungen 1 bis 5 ist der Ausgangswert jeweils 2, 20 % von n, 50 % von n, 80 % von n oder n − 1. Der Abstand in anderen Karten beträgt `min(n - 1, max(2, floor(Ausgangswert)))`. Die Regel gilt für beide Spielrichtungen getrennt.

### 7.2 Lernphase neuer Karten

Für jede Karte und Spielrichtung gilt bis einschließlich zum dritten Erfolg in Folge der Abstand `min(10, regulärer Abstand)`. Maßgeblich ist der Stand vor der aktuellen Bewertung.

### 7.3 Erfolgsserie

Die Serie beginnt bei null. Eine 4 oder 5 erhöht sie um eins, eine 1 bis 3 setzt sie während der Lernphase zurück. Bei drei endet die Lernphase in dieser Richtung dauerhaft. Ab der nächsten Bewertung gilt Abschnitt 7.1 ohne zusätzliche Begrenzung. Bewertungen in der Gegenrichtung verändern die Serie nicht.

### 7.4 Aktualisierung der Reihenfolge im MVP

Die Positionen sind fortlaufende ganze Zahlen ab 1. Für den berechneten Abstand `d` erhält die erste Karte Position `d + 1`. Die bisherigen Positionen 2 bis `d + 1` rücken um eins vor. Alle übrigen Positionen bleiben unverändert.

In der aktiven Richtung werden der neue Lernversuch, die Positionsänderungen und der aktualisierte Lernstand einschließlich Erfolgszähler in einer gemeinsamen lokalen Transaktion gespeichert. Bei einem Fehler bleibt der vorherige Stand erhalten.

Neue Karten werden in beiden Richtungen an Position 1 eingefügt. Beim Löschen rücken die nachfolgenden Karten in jeder Richtung um eins vor. Bei leerem Stapel findet keine Bewertung statt.

## 8. Teststrategie

- **Unit-Tests mit Vitest** prüfen die Geschäftslogik unabhängig vom DOM. Schwerpunkte sind Kartenverwaltung, Wiederholungsregeln und Statistiken.
- **Ausgewählte Komponententests mit React Testing Library** prüfen Formulare und Interaktionen wie das Aufdecken und Bewerten einer Karte. Bei asynchronen Änderungen warten die Tests auf das sichtbare Ergebnis.
- **Manuelle End-to-End-Tests** prüfen vollständige Abläufe anhand der Akzeptanzkriterien in `docs/requirements.md`, einschließlich Offline-Nutzung und erneutem Öffnen der Anwendung.

Playwright bleibt eine Option für eine spätere Automatisierung.

## 9. Lernstatistiken

### 9.1 Heute geübte Karten

Die Tagesanzeige zählt jede `cardId` aus den heutigen Bewertungen über beide Spielrichtungen hinweg genau einmal. Für Durchschnitt und Bewertungsverteilung zählt weiterhin jede Bewertung.

### 9.2 Häufig falsch beantwortete Vokabeln

Für jede Karte zählt die Statistik alle Lernversuche mit `rating` von 1 bis 3 als Fehlversuche. Bewertungen von 4 und 5 bleiben bei dieser Zählung unberücksichtigt.

### 9.3 Filter nach Spielrichtung

Die gemeinsame Übersicht wertet alle Lernversuche aus. Bei Auswahl einer Spielrichtung werden die Lernversuche vor der Berechnung anhand von `Review.direction` gefiltert. Für die Tagesanzeige zählt jede Karte in der gewählten Ansicht höchstens einmal. Die Gesamtzahl der gespeicherten Karten ist vom Filter unabhängig.

## 10. Offline-Betrieb und mobile Laufzeit

Im Web erstellt der Produktionsbuild aus den gebündelten Dateien eine lokale Cache-Liste. Der Service Worker bedient ausschließlich die bekannten App-Dateien. Nutzerdaten bleiben in IndexedDB. Capacitor liefert die Oberfläche aus dem installierten App-Paket und verwendet den SQLite-Treiber auf dem Gerät.

Der SQLite-Speicher führt Aufträge auf einer Verbindung nacheinander aus. Innerhalb einer Transaktion verwenden alle beteiligten Repositories dieselbe Verbindung. Die Verschiebung der dazwischenliegenden Karten erfolgt über ein gemeinsames UPDATE je Spielrichtung.

## Fortsetzung

Die Architekturplanung für das MVP ist abgeschlossen. Den aktuellen Umsetzungsstand enthält der [Entwicklungsplan](implementation-plan.md). Jeweils einen Punkt diskutieren und vor dem nächsten Punkt die Zustimmung abwarten. Bei der späteren Implementierung neue React-Konzepte kurz mit Bezug zu Java erklären.
