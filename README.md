# EasyJam Stage 0.4.1

Unter Windows mit installiertem Node.js **EasyJam starten.cmd** doppelklicken. Alternativ im Projektordner **node start.cjs** ausführen und [EasyJam lokal öffnen](http://127.0.0.1:8041/). Der lokale Test hat eine eigene Bibliothek. Für die iPads die bestehende HTTPS-Adresse verwenden.

## So tauscht ihr Songs aus

1. In eurem gemeinsamen iCloud-Hauptordner einmal **Protokolle für WebApp → Importdateien** anlegen. EasyJam-BPM.csv bleibt eine Ebene darüber. Änderungen wie bisher in der Dateien-App vornehmen.
2. Ein Bandmitglied mit funktionierender Ordnerauswahl lädt über **Hauptordner laden** den aktuellen Hauptordner. Auf iPhones und iPads ist dafür Safari ab 18.4 vorgesehen. Neue Setordner bei „Weitere Ordner“ auswählen, Änderungen prüfen und speichern.
3. **Importdatei speichern** tippen. Über „In Dateien sichern“ oder aus Downloads die JSON-Datei nach **Importdateien** legen. Wer nur den Ordner nutzt, braucht keine Importdatei.
4. Auf den übrigen Geräten **Importdatei laden** wählen. Bei mehreren ausgewählten Dateien wird der jüngste datierte Export verwendet. Der Dateiname enthält die UTC-Zeit mit Z, die App zeigt Ortszeit. Alte Banddateien ohne Exportdatum werden nachrangig anhand des Dateidatums verglichen. EasyJam sieht nur ausgewählte Dateien. Ein neuer Export kann auf einem alten Songbestand beruhen.
5. **Songs aktualisieren** ist vorausgewählt. **BPM übernehmen** ist bei vorhandenen Songs aus und bei leerer Bibliothek an. Wer eigene Tempi spielt, lässt den Haken aus. Bei Übernahme können auch manuelle Werte, Live-Tempo, Takt, Songteile und die enthaltene BPM-Liste aktualisiert werden. Für reine Tempoübernahme den Song-Haken entfernen.

Der Export umfasst alle aktiven Sets, auch lokale, und ihre Originaldateien. In den Songdateien selbst enthaltene Kommentare werden mitgeteilt. Private Notizfelder, Stiftspuren, Tabs, Favoriten, Zoom, Scrolltempo und Metronomeinstellungen bleiben lokal. Nur im Bandordner weitergeben. Maximale Dateigröße 96 MB bei höchstens 5.000 Songvorkommen.

Bei der Zuordnung zählen Setpfad, Setname und Songname. Reine Umnummerierungen werden bei eindeutigen Treffern erkannt. Beim Dateiimport folgt die Reihenfolge dem Export. Lokal zusätzlich vorhandene Titel bleiben am Ende. Umbenannte oder verschobene Songs können als neue Einträge erscheinen. Die App löscht fehlende Songs nicht automatisch.

## Persönliche Sicherung

- **Einstellungen → Backup exportieren** sichert den gesamten lokalen Stand. **Backup laden** ersetzt ihn nach Bestätigung. Für die Weitergabe in der Band immer „Importdatei speichern“ verwenden.
- **Einstellungen → Notizen als PDF speichern** fasst Textnotizen und Handschrift nach Sets zusammen. Markierte Bilder werden mit ausgegeben. In einzelnen Sets enthält **Tabs & Notizen als PDF** auch die unmarkierten Tabs.
- **Vorherigen Stand laden** dient zur Rücksicherung nach einem Import. Eigene Backups zusätzlich aufbewahren.

## Tabs und Bühne

Beim Tab-Upload Vorschläge einzeln bestätigen oder mehrere Zeilen markieren, den Zielsong suchen und die Auswahl zuweisen. „Alle übrigen überspringen“ lässt bestätigte Zuordnungen bestehen. Exakte Treffer lassen sich im aufgeklappten Bereich prüfen, wenn es offene Treffer gibt.

Identischer Songinhalt und dieselbe Tempo-ID ermöglichen gemeinsame Tab-Bearbeitung über Sets hinweg. Bestehende getrennte Tab-Sammlungen und besonders gekennzeichnete Arrangements bleiben getrennt. „Eigene Kopie anlegen“ im Editor trennt ein Vorkommen. Direkt im rechten Notizfeld erfasster Text und die freie Stiftseite bleiben je Vorkommen lokal. Markierungen auf gemeinsamen Tab-Bildern gehören zum Tab. „Doppelte Tabs prüfen“ lässt beschriftete, markierte und mit Raster bearbeitete Blöcke stehen.

Im Live-Modus startet ▶ das Scrollen. Die Prozenttaste öffnet Geschwindigkeit und den Vorlauf oberhalb des Songs. „Aus“ entfernt ihn. Die Akkordtaste arbeitet unabhängig. Originaltexte bleiben unverändert.

[GitHub Desktop](GitHub.md) · [Prüfbericht](Praxistest.md) · [BPM-Liste](BPM-Liste.md) · [Metronom](BPM.md)

Nach Änderungen an ausgelieferten Dateien **node build.cjs** ausführen und den vollständigen Inhalt von docs gemeinsam veröffentlichen.
