# Entwicklungsplan für das Vokabelkarten-MVP

**Stand** — AP 02 bis AP 17 umgesetzt. Für AP 18 bis AP 20 fehlen noch die nativen Tests. Das Abrechnungskontingent aus AP 01 ist weiterhin ungeprüft.

Die [Anforderungen](requirements.md) definieren die Akzeptanzkriterien (AK). Die [Architektur](architecture.md) beschreibt die Datenmodelle, Speicherregeln und Tests. Die Reihenfolge unten ist ein Vorschlag. Zuerst entsteht eine im Browser nutzbare Lernanwendung, dann folgen die mobilen Apps mit derselben Geschäftslogik.

## Arbeitsweise

- Jeweils ein Arbeitspaket (AP) umsetzen. Zum Abschluss den angegebenen Prüffall ausführen und das Ergebnis festhalten. Erst nach erfolgreicher Prüfung das Paket abhaken.
- Geschäftslogik mit Vitest prüfen, ausgewählte Interaktionen mit React Testing Library. Vollständige Nutzerabläufe manuell testen. Bei asynchronen Aktionen auf das sichtbare Ergebnis warten.
- Neue React-Konzepte am konkreten Code kurz erklären. Wo hilfreich, den Bezug zu Java herstellen.
- Keine zusätzlichen Kosten verursachen. Vor dem Einsatz von Werkzeugen, Diensten oder Build-Umgebungen die Kosten prüfen. Backend, Cloud-Synchronisierung und Veröffentlichung in App-Stores sind keine Arbeitspakete des MVP.

## Prüfstand am 30.12.2026

- AP 01: Im Linux-Codespace stehen Node.js 24.22.2, npm 11.19.1 und Git 2.56.0 bereit. Das verfügbare Codespaces-Kontingent und kostenfreie Android- und iOS-Testmöglichkeiten sind noch ungeklärt.
- AP 02: Typprüfung, Produktionsbuild und Vitest-Komponententest bestanden. In Chromium ließ sich die Beispielkarte bei 360 und 1280 Pixeln Breite per Klick aufdecken und mit der Eingabetaste zurückdrehen. Kein horizontaler Überlauf.
- AP 03: Typprüfung und Produktionsbuild bestanden. Vier Speichertests und der bestehende Komponententest bestanden. Die Tests prüfen beide Kartenseiten, getrennten Lernfortschritt, Bearbeiten, Löschen mit Bewertungshistorie und isolierte Einstellungen. Der Testspeicher ist flüchtig.
- AP 04: Vier IndexedDB-Tests mit fake-indexeddb und alle sechs bestehenden Tests bestanden. Typprüfung und Produktionsbuild bestanden. Zusätzlich im Chromium-Testprofil über die Repository-Klassen geprüft, dass Karte und Einstellungen nach Browserneustart erhalten bleiben und ein Abbruch auch Positionsänderungen zurückrollt.
- AP 05: AK-01 im Chromium-Profil geprüft. Spanisch bleibt nach einem Neustart festgelegt, Deutsch und nachträglich hinzugefügtes Hebräisch bleiben aktiv. Die Oberfläche wurde bei 1100 und 360 Pixeln Breite geprüft. Alle 13 Tests und der Produktionsbuild bestanden.
- AP 06: AK-08 mit Chromium bei 1100 und 360 Pixeln geprüft. Die hebräische Oberfläche und der Dunkelmodus bleiben nach dem Neustart erhalten. Das spanische Wort und die hebräische Übersetzung haben jeweils die passende Schreibrichtung. Alle 18 Tests und der Produktionsbuild bestanden.
- AP 07: AK-04 und AK-09 mit und ohne Wortart in Chromium geprüft (1100 und 360 Pixel). Nach erneutem Öffnen zeigt die Vorschau die zuletzt erstellte Karte. Der IndexedDB-Test prüft die erste Position in beiden Spielrichtungen. Alle 21 Tests und der Produktionsbuild bestanden.
- AP 08–16: In Chromium mit 1100, 360 und 768 Pixeln getestet. Die App ließ sich nach dem Abschalten des Servers zweimal neu öffnen. Kartenverwaltung, Lernen in beiden Richtungen und Statistiken funktionierten offline.
- AP 17: Beide Capacitor-Projekte mit SQLite-Plugin synchronisiert. Die gemeinsamen Repository-Tests bestanden mit IndexedDB und Node-SQLite. Der native Plugin-Aufruf ist noch ungeprüft.
- AP 18–20: Im Codespace fehlen Android-SDK, Emulator, Xcode und iOS-Simulator. [Abnahme pro Plattform](acceptance.md).

## 1. Grundlage und Einrichtung

- [ ] **AP 01 – Lokale Entwicklungsumgebung prüfen.** Vorhandene Werkzeuge für Node.js, npm und Git erfassen. Verfügbarkeit kostenfreier lokaler Android- und iOS-Testumgebungen einschließlich Mac mit Xcode früh klären. Bei Codespaces verfügbare Kontingente und Abrechnung prüfen. **Prüfung:** Dokumentieren, welche Plattformen ohne Zusatzkosten gebaut und getestet werden können. Offene Plattformprüfungen sichtbar lassen.
- [x] **AP 02 – React und TypeScript starten.** Als Build-Werkzeug Vite vorsehen. Eine Startansicht und die Testumgebung einrichten. **Prüfung:** Die Ansicht öffnet sich im Browser. Typprüfung, Produktionsbuild und ein Komponententest laufen erfolgreich.
- [x] **AP 03 – Domänenmodelle und Speicherzugriff definieren.** Modelle aus Architekturabschnitt 5, Repository-Interfaces und eine einfache In-Memory-Implementierung für Tests erstellen. **Prüfung:** Eine Karte mit zwei Seiten speichern und laden. Ihre beiden Fortschrittseinträge lassen sich unabhängig ändern.
- [x] **AP 04 – IndexedDB anbinden.** Lokale Datenbestände und gemeinsame Transaktionen für zusammengehörige Änderungen einrichten. **Prüfung:** Testkarte und Einstellungen bleiben nach erneutem Öffnen erhalten. Ein absichtlich abgebrochener Schreibvorgang hinterlässt keine Teiländerungen.
- [x] **AP 05 – Ersteinrichtung umsetzen.** Zielsprache einmalig festlegen, Orgssprachen hinzufügen und Einstellungen lokal speichern. **Prüfung:** Spanisch wählen, Deutsch und Hebräisch hinzufügen, neu öffnen und die feste Zielsprache prüfen (AK-01).
- [x] **AP 06 – Oberfläche lokalisieren.** Deutsch, Englisch, Spanisch und Hebräisch, automatische Sprachwahl, manuelle Auswahl, Hell- und Dunkelmodus sowie Schreibrichtung je Text unterstützen. **Prüfung:** Hebräische Oberfläche mit spanischem Zielwort auf schmalem und breitem Bildschirm testen. Darstellung und Auswahl überstehen einen Neustart (AK-08).

## 2. Karten verwalten

- [x] **AP 07 – Erste Karte speichern.** Beide Seiten mit Sprache, Wort und optionalem Artikel erfassen. Das optionale Dropdown enthält die neun Wortarten. Neue Karten in beiden Richtungen vorne einfügen. **Prüfung:** Karten mit und ohne Wortart speichern und erneut öffnen. Die zuletzt erstellte Karte steht in beiden Richtungen vorn (AK-04, AK-09).
- [x] **AP 08 – Verbformen ergänzen.** Nur bei „Verb“ je Seite bis zu drei zusätzliche Formen zulassen. **Prüfung:** Eingabegrenze, Reihenfolge und unabhängige Eingabe auf beiden Seiten mit den Beispielen aus AK-10, AK-11 und AK-12 prüfen.
- [x] **AP 09 – Liste, Suche und Duplikatwarnung umsetzen.** In Zielwörtern und Übersetzungen suchen. Bei gleichem Zielwort vorhandene Übersetzungen zeigen. **Prüfung:** „Mesa“ zweimal anlegen, einmal abbrechen, dann mit anderer Übersetzung bestätigen. Beide Karten sind einzeln auffindbar. Die Flagge aus AK-02 folgt in AP 12.
- [x] **AP 10 – Bearbeiten und Löschen umsetzen.** Änderungen erhalten Positionen und Historie. Bestätigtes Löschen entfernt Karte, beide Fortschritte und alle Bewertungen gemeinsam. **Prüfung:** Mit vorhandenen Testbewertungen Bearbeiten, Abbrechen und Löschen prüfen. Stapelpositionen bleiben lückenlos. Die Statistik aus AK-05 folgt in AP 14.

## 3. Lernen

- [x] **AP 11 – Wiederholungsregeln testen und umsetzen.** Abstand und Erfolgsserie als reine Funktionen ohne React oder Datenbank entwickeln. **Prüfung:** Kleine Stapel, Rücksetzung der Serie und die Zehnergrenze einschließlich des dritten Erfolgs testen. Auch nach einer späteren 1 bleibt die Lernphase beendet (AK-13, AK-14).
- [x] **AP 12 – Karte anzeigen und aufdecken.** Richtung wechseln und speichern, erwartete Orgsprache vor dem Aufdecken per Flagge anzeigen, Karte durch Klick oder Antippen umdrehen. **Prüfung:** AK-02 vollständig durchspielen. Bei leerem Stapel ist keine Bewertung möglich.
- [x] **AP 13 – Selbstbewertung speichern.** Nach dem Aufdecken die Werte 1 bis 5 anbieten. Bewertung, Fortschritt und neue Reihenfolge atomar speichern und die nächste Karte laden. **Prüfung:** Eine 1 verschiebt die erste Karte bei 100 Karten nur in der aktiven Richtung auf Platz drei. Fortsetzen nach Neustart und Abbruch einer fehlerhaften Transaktion prüfen (AK-03, AK-14).

## 4. Statistiken und Offline-Betrieb

- [x] **AP 14 – Kennzahlen berechnen.** Gesamtzahl, heute geübte unterschiedliche Karten, Durchschnitt, Verteilung und Fehlversuche je Karte berechnen. **Prüfung:** Mit festem Testdatum die Beispiele für Löschung, Durchschnitt, wiederholte Übungen und Bewertungen von 1 bis 3 nachstellen (AK-05, AK-07, AK-15, AK-16).
- [x] **AP 15 – Statistikansicht erstellen.** Zeitverlauf, häufig falsch beantwortete Vokabeln und Richtungsfilter ergänzen. **Prüfung:** Eine Karte mit 2 und 4 in verschiedenen Richtungen ergibt gemeinsam 3. Beim Filtern zählt sie weiterhin einmal. Die Gesamtzahl der Karten bleibt gleich (AK-17).
- [x] **AP 16 – Webanwendung offline öffnen.** Anwendungsdateien einschließlich lokaler Übersetzungen nach dem ersten Laden über einen Service Worker verfügbar halten. **Prüfung:** Produktionsbuild einmal öffnen, Netzwerk deaktivieren, Browser schließen und erneut starten. Karte erstellen, beide Richtungen üben und nach weiterem Neustart Statistiken prüfen (AK-06).

## 5. Mobile Apps und Abnahme

- [x] **AP 17 – SQLite und Capacitor verbinden.** Die Tabellen aus Architekturabschnitt 6 anlegen. Fremdschlüssel pro Verbindung aktivieren. Dieselben fachlichen Repository-Tests wie für IndexedDB ausführen. **Prüfung:** JSON-Sprachliste, getrennte Fortschritte, Abbruch einer Bewertung und vollständiges Löschen mit Historie auf SQLite prüfen.
- [ ] **AP 18 – Android prüfen.** Die App lokal auf einem vorhandenen Gerät oder Emulator starten. **Prüfung:** Offline-Kaltstart, Touch-Bedienung, Richtungswechsel, hebräische Texte und persistente Daten testen (AK-06, AK-08).
- [ ] **AP 19 – iOS prüfen.** Die App lokal mit Xcode im Simulator oder auf einem verfügbaren Gerät starten. **Prüfung:** Dieselben Abläufe wie auf Android nach vollständigem Schließen der App wiederholen (AK-06, AK-08).
- [ ] **AP 20 – MVP abnehmen.** Alle 17 Akzeptanzkriterien auf Web, Android und iOS durchgehen. Im Browser zusätzlich Smartphone-, Tablet- und Desktop-Ansichten prüfen. **Prüfung:** Je Plattform und AK das Ergebnis als bestanden, fehlgeschlagen oder ungeprüft dokumentieren. Fehlende Testumgebungen als offene Punkte ausweisen.
