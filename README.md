# EasyJam Stage 0.3.4

## Lokal starten

Unter Windows **EasyJam starten.cmd** doppelt anklicken. Das Fenster während des Tests geöffnet lassen. Zum Beenden das Fenster schließen.

In diesem Ordner mit Node.js `node start.cjs` ausführen und [EasyJam Stage öffnen](http://127.0.0.1:8034/). Strg+C beendet den Server. Er ist nur auf diesem Computer erreichbar. Ein Doppelklick auf index.html unterstützt die Offline-Installation nicht.

## Aus 0.3.3 umziehen

1. In der bisherigen App **Backup exportieren** und die JSON-Datei außerhalb der App aufbewahren. Sie enthält die Songdaten im Klartext.
2. In 0.3.4 **Backup laden** wählen. Set- und Songanzahl prüfen, dann bestätigen. Der Speicher von 0.3.3 bleibt getrennt.
3. Setreihenfolge, eigene Tabs, Notizen und Tonarten stichprobenartig prüfen. Ein erneuter Ordnerimport allein enthält keine persönlichen Bearbeitungen.
4. Vor einem Auftritt ein datiertes externes Backup sichern. Der lokale Rücksprung schützt nicht vor dem Löschen von Website-Daten.

Alle 0.3.4-Installationen unter derselben Origin im selben Browser-Speicherbereich verwenden dieselbe IndexedDB. Beim Wechsel von Hostname, Port oder Gerät die Daten per Backup übertragen.

## Im Alltag

- **Vorherigen Stand laden** holt einen lokalen Sicherungsstand zurück. Imports mit Änderungen, Wiederherstellungen und das Entfernen von Sets oder Seteinträgen sichern den bisherigen Zustand. Es gibt genau einen solchen Platz. Eine Rücksicherung macht wiederum den ersetzten Stand verfügbar.
- **Alle Sets aktualisieren** mit demselben Hauptordner starten. Fehlende Songs bleiben erhalten. Neue Einträge werden angehängt. Die zusätzliche Sortierung nach Dateinummern ist freiwillig. Bei einer Umbenennung des Hauptordners die gemeldeten nicht zugeordneten Quellen kontrollieren.
- Bei gleichzeitiger Bearbeitung in zwei Fenstern wird der veraltete Schreibvorgang blockiert. Den Entwurf bei Bedarf separat exportieren, neu laden und eigene Änderungen gezielt nachtragen. Ein Backup ersetzt den gesamten Bestand.
- **Offline bereit** bestätigt die Integrität der App-Dateien, den Datenbankzugriff und einen PDF-Test. Vor dem Auftritt die App zusätzlich im Flugmodus nach vollständigem Schließen öffnen. Die Anzeige ersetzt keine Kontrolle aller Songdateien.
- Bei **Update bereit** auf der Startseite andere Fenster schließen und den Neustart bestätigen. Nach dem Schließen aller App-Fenster kann der Browser ein vorbereitetes Update automatisch aktivieren.

## Auf dem iPad

Die Laufzeitdateien auf einer eigenen stabilen HTTPS-Adresse bereitstellen. Auf dem iPad in Safari öffnen, zum Home-Bildschirm hinzufügen und die Übernahme und Offline-Prüfung in der tatsächlich genutzten App durchführen. Eine separate Adresse für 0.3.4 vermeidet Überschneidungen mit dem alten Service Worker. Die lokale Vorschau auf dem PC ist kein iPad-Server.

Noch am Zielgerät prüfen: iCloud-Dateiauswahl, lokale Ordner, Flugmodus mit Geräteneustart, Rückkehr aus dem Hintergrund, Stift und Mehrfingerbedienung. Die automatische Tab-Erkennung erfordert weiterhin Sichtkontrolle. Handschrift ist im JSON-Backup enthalten, im PDF-Export weiterhin nicht.

## Veröffentlichung und Tests

Die fertige sw.js ist enthalten. Nach Änderungen an Laufzeitdateien **node build.cjs** ausführen. Der Build erzeugt sw.js aus worker.template.js und SHA-256-Prüfsummen. Kein nachträgliches Umschreiben von HTML, Zeilenenden oder Skripten auf dem Server. Die Dateien in der Freigabeliste von start.cjs gemeinsam bereitstellen, .mjs mit JavaScript-MIME-Typ und sw.js ohne dauerhaften HTTP-Cache. PDF.js 4.10.38 wird lokal mit Lizenz ausgeliefert. Node.js und Playwright werden auf dem Hosting-Server nicht benötigt.

Die Browserprüfung ist in tests/browser.cjs enthalten. Voraussetzungen sind Node.js, Playwright (getestet mit 1.66.0), Google Chrome, die Playwright-WebKit-Engine und der unveränderte Ordner Testmaterial neben dem Projekt. Aufruf mit `node tests/browser.cjs`. Der Test verwendet isolierte Profile und einen temporären Loopback-Port. In WebKit werden die Originalbytes mit relativen Pfaden als File-Objekte übergeben. Die native Ordnerauswahl wird dort nicht abgedeckt.

Der Test prüft den vollständigen Hauptimport, unveränderte und geänderte Quellen, Reihenfolge, Offline-Reload, sechs Tab-PDFs, Backup, Abbruch, Rücksicherung, konkurrierende Fenster sowie einen simulierten Speicherfehler. Der absichtlich unvollständige und der erfolgreiche Releasewechsel werden in Chrome geprüft.
