# EasyJam Stage 0.4.2 · Prüfbericht

Die lokalen Tests laufen in isolierten Browserprofilen mit Playwright unter Windows. Die vorhandene Bibliothek der Band und iCloud wurden dabei nicht verändert.

## Tab-Upload

- Mit dem Songbestand aus 22 Sets und 216 Songvorkommen drei Set-1-PDFs gemeinsam geladen. Die Vergleichsansicht gruppierte vier Songs, darunter „Cordula Grün“ und „Er gehört zu mir“. Nach der Sammelauswahl blieb je Beispiel ein Bild. In Chrome und WebKit geprüft.
- Beim Test mit 24 PDFs einschließlich älterer Versionen fanden Chrome und WebKit jeweils 32 Gruppen mit möglichen Übereinstimmungen. Unklare Songzuordnungen wurden in diesem Durchlauf übersprungen. Doppelte Bilder können bei stark unterschiedlichen Ausschnitten, anderer Skalierung oder abweichender Songzuordnung unerkannt bleiben. Ähnliche Bilder müssen vor der Übernahme geprüft werden. Der erste Vorschlag kann musikalisch von den übrigen Fassungen abweichen.
- Auf der ersten Seite der Set-1-PDFs war die unterste Zeile des zweiten Abschnitts an der Schnittkante abgeschnitten. Die neue Erkennung nutzt den tatsächlichen Leerraum vor der Überschrift. Die nachgestellte eingeklammerte Liste ohne Tabs entfällt im Test. Bereits abgeschnittene Bilder können nur aus der Originaldatei vollständig neu eingelesen werden.
- „Cordula Grün“ ergibt zwei getrennte Dreiergruppen mit e, B und G. Zusätzlich wurden Ausschnitte mit einer, zwei, drei, vier und sechs Saiten künstlich erzeugt und die Beschriftungen geprüft. Bundnummern und Sonderzeichen können weiterhin falsch erkannt werden.

## Bedienung und Datensicherheit

- In Chrome und WebKit den Vorlauf auf 30 Prozent gesetzt, einen Songwechsel durchgeführt und die Speicherung geprüft. Play/Pause und Akkorde bleiben direkt erreichbar.
- Song aus der Bibliothek über die Suche einem lokalen Set hinzugefügt, daraus entfernt und erneut hinzugefügt. 216 Einträge, der zugehörige Tab und die persönliche Notiz blieben erhalten.
- Zurücksetzen abgebrochen, danach im Offline-Modus mit Backup ausgeführt. Die Testbibliothek und lokale Rücksicherung waren nach dem Neustart leer. Wiederherstellung des Backups mit 23 Sets einschließlich Testset geprüft.
- Migration von 0.4.1 mit Offline-Neustart, Austausch per Importdatei, BPM-Schutz und PDF-Export in Chrome und WebKit getestet.

## Vor der Probe

Auf dem echten iPad zuerst ein persönliches Backup sichern. Zur Prüfung der neuen Importlogik reicht ein separater Testbestand. Für einen Neuaufbau mit Werksreset unbedingt vorher Notizen sichern. Ein vollständiges Backup bringt beim Wiederherstellen auch die alten Tabs mit. Die Band-Importdatei enthält keine privaten Notizen.

Die Hardwaretests für iPadOS, iCloud-Dateiauswahl, Apple Pencil und große Uploads auf älteren Geräten stehen aus. Im WebKit-Test hat das Testprogramm die Ordnerpfade übergeben.

## Wiederholen

Mit Node.js, Playwright, Chrome und WebKit im Projektordner **node build.cjs**, **node tests/upgrade.cjs** und **node tests/browser.cjs** ausführen. Für weitere Browserläufe jeweils eine Umgebungsvariable auf 1 setzen und danach entfernen. STAGE_LIBRARY testet Saitengruppen, Variantenvergleich, Bibliothek und Zurücksetzen. Zusammen mit STAGE_FULL werden alle PDF-Sammlungen geprüft. STAGE_PRACTICE, STAGE_BAND und STAGE_TEMPO starten die übrigen Spezialtests. Die privaten Testdateien liegen außerhalb des Projektordners.
