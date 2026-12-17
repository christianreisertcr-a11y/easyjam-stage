# EasyJam Stage 0.3.9

[BPM-Verwaltung, Metronom, Testbericht und iPad-Checkliste](BPM.md)

## Neu in 0.3.9

[Gemeinsame BPM-Liste in iCloud verwenden](BPM-Liste.md). Die CSV bleibt außerhalb des Projekts.

## Update für eure Band

Vor dem Wechsel auf jedem iPad das persönliche JSON-Backup exportieren. Bei derselben Adresse im selben Browser-Speicherbereich verwendet 0.3.9 die Datenbank von 0.3.8 weiter. Jede Person behält ihren eigenen Stand. Die App enthält keine Songdateien, Backups oder Zugangsdaten.

## GitHub Pages

Für das bestehende Repository die bisherige öffentliche Adresse beibehalten. Nur einen der beiden Wege verwenden.

1. **Bestehende Veröffentlichung ersetzen.** Das separate Pages-ZIP entpacken und alle enthaltenen Dateien gemeinsam dorthin hochladen, wo die bisherige index.html liegt. Keinen weiteren Versionsordner einfügen. Die ZIP-Datei selbst wird von GitHub Pages nicht entpackt.
2. **Ganzes Projekt verwalten.** Den Inhalt dieses Projektordners ins Repository übernehmen. Unter Settings → Pages → Deploy from a branch den verwendeten Branch und /docs wählen. Der Ordner docs liegt direkt im Repository. Anleitung unter [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

Nach der Veröffentlichung in EasyJam auf der Startseite „App-Update prüfen“ und danach „Update bereit · neu starten“ wählen. Vor dem Auftritt auf jedem iPad Version, Songs und Offline-Start prüfen.

## iCloud-Abgleich mit Apple Kurzbefehlen

[Einrichtung und Bedienung auf dem iPad](iPad-Kurzbefehl.md). Der Kurzbefehl wird einmalig auf dem Gerät angelegt. Über „iCloud-Abgleich“ lässt sich ein ZIP-Paket aus der Zwischenablage oder aus der Dateien-App importieren. Auch neue Setordner können separat übernommen werden. EasyJam schreibt keine Änderungen nach iCloud zurück. Die Zwischenablage wurde im Browser simuliert.

## Songordner und Tabs

- Beim ersten Hauptimport sind alle unterstützten Songordner vorausgewählt. Hauptsets und Sonstiges aufklappen, um einzelne Ordner abzuwählen. Listen-PDFs werden nur auf Wunsch übernommen.
- Für den manuellen Abgleich auf jedem iPad „Ordner abgleichen“ wählen und denselben vollständig geladenen iCloud-Hauptordner auswählen. Nur bereits verknüpfte Sets werden geprüft. Für neue Setordner „Hauptordner laden“ verwenden. Fehlende Titel bleiben erhalten. Die Zeitangabe dokumentiert die letzte bestätigte lokale Prüfung, keine Garantie für den Stand anderer Geräte. Es gibt weder Hintergrundabgleich noch ein Zurückschreiben nach iCloud.
- Für die Tab-Zuordnung unsichere Vorschläge mit „Passt“ bestätigen, ein anderes Ziel suchen oder überspringen. Unter „Alle Ausschnitte“ können auch automatisch erkannte Treffer korrigiert werden. Erst „Zuordnung übernehmen“ schließt die Auswahl ab. Bei bestehenden Tabs kann eine weitere Entscheidung nötig sein.

## Lokaler Betrieb und Entwicklung

Unter Windows mit installiertem Node.js „EasyJam starten.cmd“ doppelklicken. Alternativ im Projektordner `node start.cjs` ausführen und [lokal öffnen](http://127.0.0.1:8039/). Der lokale Test hat eine andere Adresse und deshalb einen eigenen Speicher.

Alle Dateien der Web-App stehen in docs. Nach jeder Änderung an der App im Projektordner `node build.cjs` ausführen und docs/sw.js gemeinsam mit den übrigen Dateien veröffentlichen. Keine nachträgliche Umwandlung der Zeilenenden. PDF.js liegt lokal mit Lizenz bei.

Tests mit Node.js, Playwright 1.66, Chrome und Playwright-WebKit durchführen. `node tests/browser.cjs` erwartet den Testmaterial-Ordner neben diesem Projekt. `node tests/upgrade.cjs` benötigt daneben die originale EasyJam_Stage_0.3.8 mit docs-Unterordner. Beide verwenden temporäre lokale Server und separate Browserprofile. WebKit erhält die Dateien mit simulierten relativen Dateipfaden. Die iPad-Dateiauswahl und iCloud sind am Gerät zu prüfen.

