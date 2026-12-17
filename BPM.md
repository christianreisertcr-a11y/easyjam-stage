# EasyJam Stage 0.3.9 · Tempo und Live-Klick

## In fünf Minuten ausprobieren

1. Unter Windows im neuen Projekt **EasyJam starten.cmd** doppelklicken. Das Konsolenfenster offen lassen. Bei Bedarf [lokal öffnen](http://127.0.0.1:8039/). Node.js wird benötigt. Die lokale Adresse hat einen eigenen Datenbestand. Ein Backup der bisherigen Version einlesen oder einen Testordner importieren.
2. Unter **Bibliothek → BPM-Verwaltung** einen Titel öffnen. Song-BPM und bei Bedarf abweichende Live-BPM eintragen. 30 bis 300 ganze BPM sind möglich. Taktart wählen und **Bestätigen & speichern** antippen.
3. Alternativ mindestens viermal gleichmäßig auf **TAP** tippen. **Als Songtempo** übernimmt den Messwert und speichert auch die weiteren Eingaben im Formular. Ein bereits bestätigtes abweichendes Songtempo muss beim Tap-Übernehmen ausdrücklich ersetzt werden. Die Messung nutzt bis zu neun Intervalle, verwirft Abstände außerhalb von 22 Prozent um den Median sowie zu schnelle Mehrfachtipps und beginnt nach über 2,2 Sekunden Pause neu.
4. Set öffnen, **Live starten** und oben **♩** antippen. Das Live-Tempo hat Vorrang. Start erfolgt nur per Tastendruck. Den Bereich schließen und weiterspielen. Zum Stoppen unten die rote Taste mit Schlagnummer und BPM antippen. Die Anzeige blinkt auf jedem Hauptschlag. Beim Verlassen von Live oder Wechsel in den Hintergrund endet der Klick.
5. Die Eingabe oben im Live-Panel, Plus, Minus und TAP ändern das laufende Tempo vorübergehend. Zum Speichern im Bereich **Songtempo** auf **Klick → Song** oder **Klick → Live** und anschließend auf **Bestätigen & speichern** tippen. Ein leeres Live-Feld entfernt die Abweichung. Vor dem Schließen des Panels oder Songwechsel gewünschte Änderungen speichern.
6. Im Bereich **Songtempo** über **＋ Abschnitt** z. B. Intro und Refrain mit eigenen BPM anlegen und speichern. Die Tasten erscheinen im Live-Panel. Ein Wechsel gilt ab dem nächsten Hauptschlag. **Basis** kehrt zum gespeicherten Live- oder Songtempo zurück. Bei fehlendem Grundtempo zuerst einen Abschnitt wählen.

## Persönliche Einstellungen

Unter **Klick & Songwechsel** Klang, Pegel, Akzent, Unterteilung, Vorzähler und Songwechsel auswählen. Holz, Ping und Tick werden auf dem Gerät erzeugt. Der Vorzähler läuft ein oder zwei volle Takte, danach läuft der Klick weiter. Die Anzeige markiert das Einzählen. Beim nächsten Start gelten die aktuellen Vorzähler-Einstellungen.

| Takt | BPM beziehen sich auf | Hauptschläge pro Takt |
| --- | --- | --- |
| 2/4, 3/4, 4/4, 5/4, 7/4 | Viertel | 2, 3, 4, 5, 7 |
| 6/8 und 12/8 | punktierte Viertel | 2 und 4 |

Für Achtel bei 6/8 oder 12/8 **3 Klicks** pro Beat wählen. Alle Unterteilungen sind gleichmäßig. Die Standardvorgabe für neue Songs ist 4/4. Die Taktart und die Bezugseinheit von Angaben in Dateien bitte selbst kontrollieren.

- **Stoppen** ist voreingestellt. Beim Titelwechsel wird der nächste Wert geladen.
- **Neues Songtempo** lässt einen aktiven Klick ab dem nächsten Beat weiterlaufen. Ohne Zieltempo stoppt er. Ändert sich die Anzahl der Hauptschläge, beginnt der neue Takt auf der Eins.
- **Tempo halten** behält beim laufenden Klick auch die bisherige Taktart. Ein gestoppter Klick startet bei keinem Wechsel selbstständig.
- **Nur visuell** vor Start benötigt keine Audiofreigabe. Der Bildschirmpuls folgt der monotonen Browserzeit und kann bei hoher Grafiklast einzelne Bilder überspringen. Beim Umschalten vom rein visuellen Start auf Ton ist ein neuer Start nötig.

[Gemeinsame BPM-Liste laden und ergänzen](BPM-Liste.md)

## Gemeinsame Songdateien und lokale Recherche

Euer iCloud-Ablauf bleibt gleich. Um ein Tempo weiterzugeben, eine eigene Zeile wie **BPM: 124** ins geteilte TXT- oder RTF-Chordsheet schreiben, auf die iCloud-Aktualisierung warten und auf jedem iPad wie bisher abgleichen. Dateinamen möglichst unverändert lassen. Umbenennungen können beim Ordnerabgleich als zusätzliche Dateien erscheinen. Eingaben in EasyJam und persönliche Einstellungen bleiben auf dem jeweiligen Gerät. Keine Konten, Cloud-Schreibzugriffe oder automatische Geräte-Synchronisierung.

- Beim Einlesen sucht EasyJam nach expliziten Angaben wie **124 BPM**, **Tempo: 124** oder **♩ = 124**. Auch Dateinamen gehen ein. Für PDFs und Bilder wird nur der Name geprüft. Keine Audioanalyse, Texterkennung im Bild oder Suche im Netz.
- **Automatisch** kennzeichnet einen einzelnen lokalen Hinweis. Er kann bereits euer Arrangement beschreiben. Er ist kein Nachweis für das Tempo einer bestimmten Studioaufnahme. Bei mehreren Werten, gekennzeichneten Medleys, Hitmixen und besonderen Fassungen bleiben Vorschläge zur Auswahl offen. Ohne Hinweis bleibt das Feld leer.
- Die Bibliothek filtert nach Set, Suchtext und Status. **Lokal suchen** prüft die Dateien einer Gruppe erneut. **Fehlende BPM suchen** prüft alle offenen Songs der gesamten Bibliothek einschließlich der ausgefilterten. Abbrechen behält die bis dahin geprüften Ergebnisse. Bei identischen Dateien kommen in der Regel keine neuen Treffer hinzu.
- Einmal bestätigte Angaben bleiben beim Ordnerabgleich erhalten. Neue Vorschläge lassen sich im Song ansehen und ausdrücklich übernehmen. Ein vollständiger Backup-Import ersetzt wie bisher den Bestand einschließlich persönlicher Einstellungen.
- EasyJam verwendet die bestehenden Songschlüssel je Set und verknüpft sie über eine zusätzliche Tempo-ID. Die erste Zuordnung berücksichtigt die vorhandene Namensnormalisierung, Nummerierung, Sonderzeichen, Kopie-Suffixe und eindeutige Titel- und Interpretenfelder wie **Title:** und **Artist:**. Titel mit und ohne Interpretenfeld können getrennt bleiben. Bei fehlenden Metadaten können gleichnamige Stücke zusammenfallen. In der BPM-Verwaltung unter **Zugeordnete Dateien** einzelne Dateien trennen. Die bisherige Einstellung wird kopiert. Ein automatisches Zusammenführen unterschiedlich benannter Titel erfolgt aus Vorsicht nur bei entsprechend übereinstimmenden Metadaten. Numerische Titel und individuelle Fassungen immer prüfen.
- Als zusätzliche Quelle verlangt [GetSongBPM](https://getsongbpm.com/api) Registrierung, Schlüssel und Rückverlinkung. Ein gemeinsamer Schlüssel wäre in der öffentlichen PWA lesbar. [Spotify](https://developer.spotify.com/blog/2024-11-27-changes-to-the-web-api) schränkt Audio Features für neue Anwendungen ein. Beide entfallen. Weitere Quellen können in der Recherchelogik von **tempo.js** ergänzt werden. Ein Zugriff auf externe Dienste ist in dieser Version nicht erforderlich.

## Technik

Die Datenbank **easyjam-stage-035** bleibt bestehen. Die optionale Erweiterung des Schemas 2 trennt **songs[k].tempoId**, gemeinsame **tempos** und persönliche **metroPrefs**. Beim Upgrade werden alte Daten validiert und die Ergänzungen in derselben revisionsgeprüften IndexedDB-Transaktion gespeichert. Die bisherige Rücksicherung bleibt beim Upgrade bestehen. Die Kandidatenliste und ihre Signatur speichern auch leere Ergebnisse. Die lokale Erkennung prüft Eingaben beim Validieren erneut. Die Signatur verhindert ein erneutes Anwenden unveränderter Vorschläge. Der vollständige JSON-Export umfasst alle Felder.

**metronome.js** verwaltet Bedienung, Startfreigabe, Stopp, Sichtbarkeit, Audiozustand, optionalen Screen Wake Lock und eine exklusive Sperre zwischen Fenstern, wenn Web Locks verfügbar ist. Nur ein Fenster für den Bühnenbetrieb verwenden. **click-worklet.js** rendert im [AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet) auf der Audio-Zeitbasis. Der erste Schlag liegt 40 ms nach Initialisierung des Prozessors. Der nächste Klick wird in Samplepositionen mit Nachkommastellen vorausgeplant. Die Rundung erfolgt erst beim Abspielen. Die Klicks haben eine kurze Hüllkurve, einen gemeinsamen Monoausgang und eine Ausblendung beim Stopp. Timer steuern Anzeige, Überwachung und Aufräumen. Bei einer Audio-Unterbrechung wird gestoppt und auf den nötigen Neustart hingewiesen. Browser ohne AudioWorklet können den rein visuellen Modus verwenden. Für Ton ist HTTPS oder localhost erforderlich.

## Veröffentlichung vorbereiten

Vor dem Wechsel auf jedem iPad ein persönliches Backup exportieren. In GitHub Desktop **Repository → Show in Explorer** öffnen. Bei der bestehenden Pages-Quelle **/docs** den Inhalt des neuen Projektordners in das Repository kopieren, sodass **docs/index.html** direkt darin liegt. Gleichnamige Projektdateien ersetzen und die versteckte **.git**-Struktur behalten. Keine Testdaten oder privaten Backups übernehmen. In GitHub Desktop die Änderungen prüfen, dann selbst committen und pushen. Alternativ enthält das Pages-ZIP nur den Inhalt von **docs** für den bestehenden Veröffentlichungsordner. Die Adresse beibehalten. Nach vollständigem Deployment in der App die Updateprüfung und den Neustart ausführen. **Offline bereit** und Version 0.3.9 prüfen.


## Testbericht der Vorversion 0.3.8 vom 17.12.2026

Geprüfter Build **8ba6ccb80fcb8e08**. Lokal über HTTP auf der Loopback-Adresse unter dem Unterpfad /EasyJamStage/ mit Playwright, Chrome 158 und Playwright-WebKit 27.2 unter Windows. Keine Veröffentlichung.

| Test | Ergebnis |
| --- | --- |
| Upgrade 0.3.7 → 0.3.8 | Beide Browser bestanden. Bestehende Songdaten, Notizen, Stiftpunkte, Zoom und Favorit nach Update und Offline-Neustart verglichen. Neue Tempoeinträge im Speicher geprüft. |
| Bestehende Regressionstests | Beide bestanden. 216 Songs aus 22 Sets, Ordner- und ZIP-Abgleich einschließlich Fehlerfälle, Zuordnung der Tabs, ältere Backups, Rücksicherung, Notizen, Zoom, PDF-Export, konkurrierende Fenster und Speicherfehler. Prüfung auf unvollständiges und vollständiges Folgeupdate zusätzlich in Chrome. |
| BPM-Verwaltung | Beide bestanden. Ergänzende Testdaten für eindeutige und mehrdeutige Werte, Filter, Abbruch, Einzelbearbeitung, gemeinsame Werte, Trennung, Export, erneuter Import mit abweichender Quellangabe, Schutz der Bestätigung und Offline-Neustart. |
| Live | Chrome mit echtem Web-Audio-Kontext und geladenem Worklet offline, wiederholtem Start/Stopp, simuliertem Suspendieren und Neustart bestanden. Windows-WebKit bietet in diesem Test keine AudioContext-Schnittstelle. Fehlermeldung und visueller Ersatzbetrieb bestanden. Beide mit Abschnittswechsel, drei Wechseloptionen, Scroll- und Zoomaktionen bei laufender Anzeige sowie einzeiliger Leiste bei 768 und 1024 Pixeln Breite. |
| Zeitbasis | Node-Test des tatsächlichen Prozessors mit simulierten 128-Sample-Blöcken. Je 30 Minuten bei 44,1 und 48 kHz, 137 BPM, drei Unterteilungen. Je 12.330 Klicks für 4.110 Hauptschläge, Abweichung vom Soll maximal rund ein Sample. Vorzähler, neuer Beatabstand bei 98 BPM, Stopp, Tap-Ausreißer und Pausen bestanden. |

Die Zeitmessung belegt die Berechnung im Prozessor. Adapterlatenz, hörbare Qualität, thermische Last, störungsfreie Hardwareausgabe und Laufzeit auf dem iPad sind damit noch offen.

Zur Wiederholung mit verfügbaren Playwright-Abhängigkeiten und dem nebenliegenden Testmaterial im Projektordner in PowerShell ausführen.

~~~powershell
node build.cjs
node tests/timing.cjs
node tests/upgrade.cjs
node tests/browser.cjs
$env:STAGE_TEMPO = "1"
node tests/browser.cjs
$env:STAGE_TEMPO = $null
~~~

## Vor dem ersten Auftritt am echten iPad prüfen

- [ ] Safari und installierte Home-Bildschirm-App getrennt prüfen. Nach dem Update im verwendeten Speicherbereich die bisherigen Daten kontrollieren. WLAN ausschalten, App schließen, erneut öffnen und Klick offline starten.
- [ ] Ein Test-Chordsheet in iCloud aktualisieren. Ordner erneut abgleichen und bestätigte Werte sowie lokale Notizen kontrollieren. Bei einer Testdatei mehrere BPM-Angaben ausprobieren.
- [ ] Am vorgesehenen Adapter mit niedrigem Pegel beginnen. Den Klick auf den gewünschten In-Ear-Wegen und seine Abwesenheit auf der Saalanlage kontrollieren. Start, Stopp, Akzent, Vorzähler und alle drei Klänge anhören.
- [ ] Mindestens eine komplette Setlänge mit Klick spielen. Gleichzeitig scrollen, mit zwei Fingern zoomen, mit Apple Pencil schreiben, Ausrichtung wechseln und einen Medley-Wechsel auslösen. Auf hörbare Lücken oder Knackser achten.
- [ ] Automatische Bildschirmsperre, App-Wechsel, Audio-Unterbrechung und Adapterwechsel testen. Nach jeder Unterbrechung die Ausgabe und den Stopp prüfen. Der Browser kann nicht jeden Wechsel des physischen Ausgangs melden.
- [ ] Erst nach erfolgreicher Probe das iPad als einzige Klickquelle verwenden.

