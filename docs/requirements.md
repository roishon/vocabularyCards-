# Vokabelkarten – Anforderungen an das MVP

## Stand der Freigabe
Die Anforderungen an die erste Version sind fachlich freigegeben.

## Produktziel und Begriffe

Die Anwendung hilft beim Lernen fremdsprachiger Vokabeln. Wer eine Vokabel noch unsicher beherrscht, soll sie häufiger üben. Die Lernenden können sowohl das Verstehen als auch das aktive Erinnern trainieren.

| Begriff | Bedeutung |
| --- | --- |
| Zielsprache | Die Sprache, die der Benutzer lernen möchte. |
| Orgsprache | Eine Sprache, die der Benutzer bereits beherrscht. |
| Karte | Ein Wort in der Zielsprache und seine Übersetzung in genau einer Orgsprache. |
| Kartenstapel | Die gemeinsame Sammlung aller Karten. Für jede Spielrichtung gibt es eine eigene Reihenfolge. |
| Spielrichtung | Legt fest, welche Kartenseite zuerst erscheint. |

## Funktionale Anforderungen

### Einrichtung und Sprachen

| ID | Anforderung |
| --- | --- |
| FA-01 | Deutsch (DE), Spanisch (ES), Englisch (EN) und Hebräisch (HE) stehen zur Auswahl. Der Benutzer fügt die gewünschten Sprachen manuell hinzu. |
| FA-02 | Bei der Ersteinrichtung wählt der Benutzer genau eine Zielsprache. Diese bleibt im MVP fest. Weitere Orgssprachen kann er jederzeit hinzufügen. |
| FA-03 | Die Oberfläche unterstützt alle vier Sprachen. Die Anwendung erkennt die Gerätesprache automatisch. Der Benutzer kann die Sprache der Oberfläche unabhängig von der Zielsprache manuell ändern. |

### Kartenverwaltung

| ID | Anforderung |
| --- | --- |
| FA-05 | Der Benutzer kann jederzeit Karten in einem gemeinsamen Stapel erstellen, bearbeiten und löschen. Verschiedene Karten dürfen unterschiedliche Orgssprachen verwenden. |
| FA-06 | Jede Karte enthält ein Zielwort und eine Übersetzung in einer Orgsprache. Beide Seiten unterstützen Artikel und Wortart. Ein kleines Flaggensymbol kennzeichnet die jeweilige Sprache. |
| FA-25 | Beim Erstellen und Bearbeiten kann der Benutzer Synonyme zum Zielwort hinzufügen. Auf der Zielsprachenseite stehen alle Varianten zusammen. Ab zwei verschiedenen Zielwörtern zeigt die Orgsprache für jedes einen Punkt. Artikel, Verbformen und Übersetzungsvarianten zählen nicht mit. |
| FA-07 | Der Benutzer trägt Zielwort und Übersetzung selbst ein. Die Auswahl im Dropdown „Wortart“ ist freiwillig. Der Benutzer kann die Karte ohne Angabe der Wortart speichern. Zur Auswahl stehen Nomen (Substantiv), Verb, Adjektiv, Adverb, Pronomen, Präposition, Konjunktion, Artikel und Sonstiges. |
| FA-23 | Bei der Wortart „Verb“ enthält das Wortfeld die Grundform. Pro Kartenseite sind unabhängig voneinander bis zu drei zusätzliche Verbformen möglich, insgesamt also höchstens vier Formen einschließlich der Grundform. Der Benutzer wählt Person, Zeitform und Modus frei. Die Grundform steht oben, darunter folgt jede Zusatzform in Eingabereihenfolge auf einer eigenen Zeile. |
| FA-08 | Beim Erstellen einer Karte mit bereits vorhandenem Zielwort zeigt die Anwendung eine Warnung und die vorhandenen Übersetzungen. Der Benutzer kann trotzdem speichern oder abbrechen. |
| FA-09 | Die Kartenliste zeigt alle Karten. Die Suche filtert nach jedem Zeichen anhand von Wortanfängen auf beiden Seiten in allen Sprachen. Sie berücksichtigt Synonyme und Verbformen und ignoriert Groß- und Kleinschreibung. Ein ausgewählter Treffer öffnet die Karte zum Lernen und setzt sie in der aktiven Richtung nach vorn. |
| FA-10 | Neue Karten stehen in beiden Spielrichtungen an erster Stelle. Änderungen gelten für beide Richtungen und erhalten die jeweilige Position, die bisherigen Bewertungen und die Statistiken. |
| FA-11 | Erst nach ausdrücklicher Bestätigung löscht die Anwendung die Karte, ihren Lernfortschritt in beiden Richtungen und alle zugehörigen Bewertungen. Auch Statistiken für frühere Zeiträume berücksichtigen diese Bewertungen anschließend nicht mehr. Bei Abbruch bleiben alle Daten erhalten. |

### Lernen und Bewerten

| ID | Anforderung |
| --- | --- |
| FA-12 | Der Benutzer kann jederzeit per Schaltfläche zwischen Zielsprache → Orgsprache und Orgsprache → Zielsprache wechseln. Bei angezeigtem Zielwort zeigt eine Flagge die erwartete Orgsprache, bevor die Lösung sichtbar ist. |
| FA-13 | Jede Richtung hat eine eigene Reihenfolge und einen eigenen Lernfortschritt. Eine Bewertung wirkt sich nur auf die aktive Richtung aus. |
| FA-14 | Die Lernsession läuft ohne Zeit- oder Kartenlimit. Der Benutzer kann jederzeit aufhören und später mit den gespeicherten Reihenfolgen weiterlernen. Manuelles Mischen ist ausgeschlossen. |
| FA-15 | In beiden Spielrichtungen bewertet ausschließlich der Benutzer seine Antwort. Für beide Richtungen gelten dieselben Wiederholungsregeln. |
| FA-16 | Der Benutzer überlegt sich die Antwort, dreht die Karte durch Anklicken oder Antippen um und wählt nach dem Vergleich mit der Lösung eine Bewertung von 1 bis 5. |
| FA-20 | Nach der Bewertung ordnet die Anwendung die Karte gemäß den Wiederholungsregeln ein und setzt die Übung mit der nächsten Karte fort. |

### Lernstatistiken

| ID | Anforderung |
| --- | --- |
| FA-21 | Die Übersicht zeigt die Gesamtzahl der Karten, die Anzahl der heute mindestens einmal bewerteten unterschiedlichen Karten, die durchschnittliche Bewertung und die Häufigkeit jeder Bewertung von 1 bis 5. |
| FA-22 | Eine Grafik zeigt die Entwicklung der Bewertungen über die Zeit. Eine Übersicht nennt die Vokabeln mit den meisten Fehlversuchen. Jede Bewertung von 1, 2 oder 3 zählt als ein Fehlversuch. |
| FA-24 | Die Statistik zeigt standardmäßig beide Spielrichtungen zusammen. Der Benutzer kann die Auswertung auf eine der beiden Richtungen beschränken. Die Gesamtzahl der gespeicherten Karten bleibt unverändert. |

## Geschäftsregeln

### Lernphase für neue Karten

Jede neue Karte beginnt in jeder Spielrichtung eine eigene Lernphase. Während dieser Phase beträgt die Verschiebung höchstens zehn Karten. Kleinere reguläre Abstände bleiben erhalten.

Eine 4 oder 5 zählt als Erfolg. Bei einer 1, 2 oder 3 beginnt die Serie wieder bei null. Die dritte erfolgreiche Antwort in Folge wird noch mit der Zehnergrenze einsortiert. Ab dem nächsten Versuch gilt in dieser Richtung dauerhaft die reguläre Regel.

### Reguläre Wiederholung

Die Verschiebung gibt an, wie viele andere Karten vor der bewerteten Karte erscheinen sollen. Prozentwerte beziehen sich auf die Kartenanzahl des Stapels und werden auf ganze Karten abgerundet.

| Bewertung | Bedeutung | Neue Position | Beispiel bei 100 Karten |
| --- | --- | --- | --- |
| 1 | Falsch | Nach zwei anderen Karten | 3. Stelle |
| 2 | Geringe Übereinstimmung | Nach 20 % der Karten | 21. Stelle |
| 3 | Mittlere Übereinstimmung | Nach 50 % der Karten | 51. Stelle |
| 4 | Fast korrekt | Nach 80 % der Karten | 81. Stelle |
| 5 | Vollständig korrekt | Stapelende | 100. Stelle |

Vor der Wiederholung erscheinen mindestens zwei andere Karten, sofern vorhanden. Die Verschiebung beträgt höchstens die Anzahl der übrigen Karten. Bei zwei Karten wechseln sich beide ab. Eine einzelne Karte erscheint sofort wieder.

## Nichtfunktionale Anforderungen

| ID | Anforderung |
| --- | --- |
| NFA-01 | Die Anwendung ist im Browser auf Smartphone, Tablet und Computer sowie als mobile App für Android und iOS nutzbar. |
| NFA-02 | Karten, Reihenfolgen, Lernfortschritt, Statistiken und persönliche Einstellungen bleiben lokal über das Schließen hinaus erhalten. Die Nutzung erfordert weder Registrierung noch Anmeldung. Installationen führen unabhängige Datenbestände. |
| NFA-03 | Nach der Ersteinrichtung funktionieren Kartenverwaltung, beide Spielrichtungen, Selbstbewertung, Statistiken und lokale Speicherung vollständig offline. |
| NFA-04 | Hebräische Texte und die hebräische Oberfläche unterstützen die Schreibrichtung von rechts nach links, auch bei Karten mit unterschiedlichen Schreibrichtungen auf den beiden Seiten. |
| NFA-05 | Die Oberfläche ist minimalistisch und modern mit dezenten Animationen. Der Benutzer kann jederzeit zwischen hellem Hintergrund mit schwarzer Schrift und dunklem Hintergrund mit weißer Schrift wechseln. |
| NFA-06 | Entwicklung und Nutzung des Übungsprojekts dürfen keine zusätzlichen Kosten verursachen. |

## Akzeptanzkriterien

| ID | Prüfszenario und erwartetes Ergebnis | Bezug |
| --- | --- | --- |
| AK-01 | Nach der Einrichtung mit Spanisch als Zielsprache lassen sich Deutsch und Hebräisch als Orgssprachen hinzufügen. Ein Wechsel der Zielsprache wird nicht angeboten. | FA-01–02 |
| AK-02 | Für „Mesa“ → „Tisch“ erscheint vor dem Aufdecken die deutsche Flagge. Beim erneuten Anlegen von „Mesa“ mit „שולחן“ erscheint die Warnung mit „Tisch“. Nach Bestätigung sind beide Karten separat vorhanden und über ihre Übersetzungen auffindbar. | FA-05–09, FA-12 |
| AK-03 | Eine neue Karte steht in beiden Richtungen vorn. Bei 100 Karten verschiebt eine manuelle 1 sie nur in der aktiven Richtung an die dritte Stelle. Nach Richtungswechsel steht sie dort weiterhin vorn. | FA-10, FA-12–16, FA-20 |
| AK-04 | Beim Erstellen einer Karte enthält das Dropdown „Wortart“ genau die neun Optionen aus FA-07. Der Benutzer gibt „espejo“ und „Spiegel“ ein, wählt „Nomen (Substantiv)“ und speichert. Beim erneuten Öffnen ist „Nomen (Substantiv)“ ausgewählt. | FA-06–07 |
| AK-05 | Zwei Karten haben gestern jeweils eine Bewertung erhalten, die erste eine 1 und die zweite eine 5. Nach einer Korrektur der ersten Karte und einem abgebrochenen Löschvorgang bleiben Positionen, Bewertungen und der gestrige Durchschnitt von 3 erhalten. Nach bestätigter Löschung der ersten Karte fehlen beide Fortschrittseinträge und ihre Bewertung. Der gestrige Durchschnitt beträgt nun 5. | FA-10–11, FA-21–22 |
| AK-06 | Ohne Internetverbindung kann der Benutzer eine Karte manuell erstellen, in beiden Richtungen aufdecken und jeweils selbst mit 1 bis 5 bewerten. Nach erneutem Öffnen bleiben Fortschritt und Statistiken verfügbar. | FA-05–07, FA-12–16, FA-20–22, NFA-02–03 |
| AK-07 | Bei zwei Karten und je einer heutigen Bewertung von 1 und 5 zeigt die Übersicht zwei Karten, zwei heute geübte Karten, den Durchschnitt 3 und je eine Bewertung mit 1 und 5. | FA-21 |
| AK-08 | Nach dem Wechsel zu Hebräisch und zum Dunkelmodus erscheint die Oberfläche von rechts nach links mit weißer Schrift auf dunklem Hintergrund. Beide Einstellungen bleiben nach erneutem Öffnen erhalten. | FA-03, NFA-02, NFA-04–05 |
| AK-09 | Der Benutzer lässt die Wortart beim Erstellen leer. Die Karte lässt sich speichern und hat beim erneuten Öffnen weiterhin keine Wortart. | FA-07 |
| AK-10 | Nur bei der Wortart „Verb“ sind Felder für zusätzliche Verbformen sichtbar. Pro Seite lassen sich neben der Grundform null bis drei Zusatzformen speichern. Eine vierte Zusatzform ist ausgeschlossen. | FA-07, FA-23 |
| AK-11 | Der Benutzer trägt „ir“ als Grundform und „va“, „fui“, „vaya“ als Zusatzformen ein. Nach dem Speichern und erneuten Öffnen stehen alle vier Formen in dieser Reihenfolge untereinander. Auf der Übersetzungsseite steht nur „gehen“. | FA-23 |
| AK-12 | Der Benutzer trägt zusätzliche Verbformen nur auf der Übersetzungsseite ein. Nach dem Speichern und erneuten Öffnen bleiben sie erhalten. Auf der Zielwortseite steht nur die Grundform. | FA-23 |
| AK-13 | Bei fünf Karten ergeben die Bewertungen 1 bis 5 der Reihe nach Abstände von 2, 2, 2, 4 und 4 anderen Karten. Bei zwei Karten beträgt der Abstand immer 1, bei einer Karte immer 0. | FA-20 |
| AK-14 | Bei 100 Karten erhält eine neue Karte in einer Richtung die Bewertungen 5, 4, 2, 5, 5, 4, 5. Die 2 setzt die Serie zurück. Bei den ersten sechs Versuchen beträgt der Abstand jeweils zehn Karten. Erst die letzte 5 verschiebt die Karte ans Ende. In der Gegenrichtung gilt für die erste 5 weiterhin der Abstand von zehn Karten. | FA-13, FA-20 |
| AK-15 | Heute wurden „Mesa“ fünfmal, „Casa“ dreimal und „Espejo“ zweimal bewertet, teils in beiden Spielrichtungen. Die Tagesanzeige meldet drei geübte Karten. Alle zehn Bewertungen bleiben für die Bewertungsverteilung erhalten. | FA-21 |
| AK-16 | Eine Karte erhält in derselben Spielrichtung die Bewertungen 1, 2, 3, 4 und 5. Die Übersicht zählt genau drei Fehlversuche für diese Karte. | FA-22 |
| AK-17 | Für eine einzige Karte liegen heute zwei Bewertungen vor, eine 2 für Zielsprache → Orgsprache und eine 4 für die Gegenrichtung. Gemeinsam beträgt der Durchschnitt 3, gefiltert jeweils 2 oder 4. In allen drei Ansichten zählt die Karte heute einmal. | FA-21, FA-24 |
| AK-18 | Für „falten“ erscheinen zwei Punkte, wenn „doblar / plegar“ hinterlegt ist. Für „lustig“ mit „gracioso / cómico / chistoso“ erscheinen drei. Nach dem Umdrehen sind alle Zielwörter und keine Punkte sichtbar. | FA-25 |
| AK-19 | Die Eingabe „D“, „Do“, „dOB“ grenzt die Auswahl schrittweise ein. „doblar / plegar“ ist auch über „pleg“ und „FAL“ (falten) erreichbar. Nach der Auswahl kann der Benutzer die Karte aufdecken und bewerten. Die Gegenrichtung bleibt unverändert. | FA-09 |

## Produktionsversion für den Browser

Die Web-App lässt sich auf dem iPhone zum Home-Bildschirm hinzufügen. Nach der ersten vollständigen Installation ist die lokale Nutzung offline möglich. Eine manuelle JSON-Sicherung überträgt Karten, Lernfortschritt, Bewertungen, Einstellungen und verarbeitete Vokabel-IDs zwischen Browserprofilen. Der Import prüft die Sicherung und ersetzt den lokalen Stand erst nach Bestätigung in einer Transaktion.

## Abgrenzung und Ausblick

Sprachpakete, Offline-Wörterbücher, automatische Übersetzung, automatische Bewertung und Audioaussprache entfallen im MVP.

Zum MVP gehören weder mehrere benutzerdefinierte Stapel noch Filter oder Sortierfunktionen für die Kartenliste. Bilder, Beispielsätze, persönliche Notizen, Lernserien und die tägliche Lernzeit sind ebenfalls nicht vorgesehen. Die mitgelieferte spanisch-deutsche Wortliste wird bei passender Sprachauswahl einmal pro Eintrag automatisch übernommen.

Für eine spätere Version ist die Speicherung in der Cloud vorgesehen. Offen bleibt die Wahl zwischen einem Benutzerkonto mit Cloud-Speicherung und lokaler Speicherung mit optionaler Synchronisierung.
