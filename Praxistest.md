# EasyJam Stage 0.4.1 · Prüfung vor Veröffentlichung

**Lokal getestet** mit Playwright in Chrome 158 und WebKit 27.2 auf Windows. Browserfenster mit Touch-Emulation. Für den WebKit-Ordnerdialog wurden relative Pfade im Test bereitgestellt. Kein physisches iPad und kein Zugriff auf den iCloud-Account.

| Prüfung | Beobachtung |
| --- | --- |
| Ordner und Abgleich | 22 Sets, 216 von 218 Dateien ausgewählt. Identischer Abgleich und Änderung in einem Unterordner geprüft. |
| Importdatei | Rund 1,81 MB. Export aller 216 Songs und Import in einen zweiten leeren Browserkontext. Setnamen, Reihenfolge, Songnamen, Datenlängen und BPM verglichen. |
| Persönliche Daten | Abweichende Live-BPM, Umnummerierung, bearbeitete Tabs, Notizen, Stift und Zoom geprüft. Song- und BPM-Auswahl getrennt getestet. Ältere Auswahl, Abbruch, ungültige Daten und Offline-Neustart geprüft. |
| Tabs | Sechs PDF-Sammlungen, 42 von 45 Abschnitten automatisch zugeordnet. Drei Vorschläge manuell bestätigt. Getrennte Version, geteilte Bearbeitung, identische Text-Tabs und Mehrfachauswahl geprüft. |
| OCR | Cordula Grün zeigt e, B und G über zwei umgebrochene Systeme. Einzelne Bünde unsicher, Browser liefern teilweise unterschiedliche Ziffern. Immer am Bild prüfen. Korrektur im Editor und Erhalt des Originals getestet. |
| PDF | Sammel-PDF für Notizen heruntergeladen und PDF-Kennung kontrolliert. Export mit und ohne Stift, Zoom und Favoriten getestet. |
| Live | Start direkt per Taste, Vorlauf am Song, Tempowechsel, Akkordbeispiele und Songwechsel geprüft. Messung der Navigationshöhe bei 768 und 1024 Pixeln ergab 59 Pixel. |
| Update | Migration 0.4.0 → 0.4.1 mit gespeichertem Testbestand, danach Offline-Neustart in beiden Browsern. Unvollständige Veröffentlichung in Chrome abgewiesen. |
| Metronom | Acht Klicks in Chrome, WebKit hier nur visuell. Berechnete Zeitabweichung bei 44,1 und 48 kHz über 30 Minuten maximal ein Sample. |

## Für die nächste Probe

1. Vor dem Update auf jedem Gerät das persönliche Backup in einem privaten Ordner sichern. Bisherige App-Adresse und Startart beibehalten.
2. Auf aktuellem iPad den vollständigen Hauptordner in Dateien laden und in EasyJam abgleichen. Nach einer kleinen Änderung eine Importdatei sichern und auf iCloud warten.
3. Auf dem ältesten Gerät eine markante Notiz und ein eigenes Live-Tempo setzen. Die neue Datei laden, BPM abwählen, anschließend Song, Notiz, Tempo und Tabs vergleichen. Zweiten Durchlauf mit mehreren ausgewählten Exporten prüfen.
4. Handschrift, PDF-Seiten, Tab-Sonderzeichen und den Zeilenumbruch von Cordula Grün am echten Gerät prüfen. Getrennte Arrangements als eigene Kopie führen.
5. „Offline bereit“ abwarten. Im Flugmodus App schließen und neu starten. Einen Song aus Sonstiges, einen Tab und ein PDF öffnen. Scrollgeschwindigkeit und Pegel am Mischpult bei der Probe gesondert beurteilen.

**Grenzen** Die iOS-Teilen-Funktion, iCloud-Dateiauswahl, Verhalten auf älteren iPadOS-Versionen, iPhone, Apple Pencil und Audioausgabe am Mischpult sind vor Ort zu testen. Optisch ähnliche, anders gerenderte Tabs werden vorsichtshalber behalten. Die freie Notizseite gilt je Songvorkommen. Der Vorlauf ersetzt eine zusätzliche Startverzögerung in Sekunden.

## Tests wiederholen

Node.js, Playwright, Chrome und WebKit werden benötigt. Die Testdaten befinden sich außerhalb des veröffentlichten Projekts. Nach **node build.cjs** die Skripte **node tests/upgrade.cjs**, **node tests/timing.cjs**, **node tests/levels.cjs** und **node tests/browser.cjs** ausführen. Für zusätzliche Browserdurchläufe jeweils eine Variable auf 1 setzen und danach entfernen. STAGE_BAND testet den Datenaustausch, STAGE_PRACTICE die Bedienung, STAGE_ROUNDTRIP den Vollbestand und STAGE_TEMPO die Live-Funktionen. STAGE_CSV und STAGE_FIXTURE nehmen absolute Pfade zur BPM-Liste bzw. zur alten Banddatei an.
