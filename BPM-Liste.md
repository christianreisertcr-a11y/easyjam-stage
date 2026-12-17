# Gemeinsame BPM-Liste · EasyJam Stage 0.3.9

## Erste Verwendung

1. Vor dem App-Update ein persönliches JSON-Backup sichern. Das Projekt wie bisher über GitHub Desktop mit der Pages-Quelle **/docs** verwalten. Die private Datei **EasyJam-BPM.csv** liegt neben dem neuen Projektordner. Sie gehört ausschließlich in euren gemeinsamen iCloud-Hauptordner, auf dieselbe Ebene wie die Setordner.
2. Nach dem Update auf jedem iPad **BPM-Verwaltung → BPM-Liste laden** wählen und die CSV aus der Dateien-App öffnen. Zusammenfassung prüfen und **Liste übernehmen** wählen. Das funktioniert auch vor dem ersten Songimport.
3. Alternativ den gesamten Songordner einschließlich der CSV importieren oder erneut abgleichen. Auch beim ZIP-Abgleich über Kurzbefehle wird die Datei erkannt, wenn sie im Archiv enthalten ist. Dann entfällt die separate Auswahl. Für diesen Weg muss die Datei genau **EasyJam-BPM.csv** heißen. Nur eine Kopie im Ordnerbaum ablegen. Ein reines CSV ohne Songordner immer direkt über **BPM-Liste laden** öffnen.
4. Unter **Noch zu prüfen** die Vorschläge ansehen. Ein eindeutiger Wert steht als automatisches Tempo zur Verfügung. Beim Proben mit TAP prüfen, bei Bedarf korrigieren und bestätigen. Abweichende persönliche Live-BPM bleiben unabhängig. Bei mehreren unterschiedlichen Hinweisen oder Mixen die passende Angabe selbst wählen.
5. Die übernommenen Werte und Zuordnungen liegen in IndexedDB und im persönlichen JSON-Backup. Die App öffnet keine Quellenlinks. Nach dem Import kann sie offline arbeiten. Sie beobachtet iCloud nicht im Hintergrund und schreibt nichts dorthin zurück.

## Liste ergänzen

CSV beispielsweise in Numbers öffnen und als UTF-8-CSV mit einer einzigen Tabelle exportieren. Semikolon und Komma werden unterstützt. Die erste Zeile enthält die Überschriften, ohne weitere Titelzeile. Bei Bedarf Text mit Trennzeichen in doppelte Anführungszeichen setzen. Beispiel mit fiktivem Song und Tempo:

~~~csv
Titel;Interpret;BPM;Hinweis;Quelle
Beispielsong;Beispielband;124;Bandtempo;Probe
~~~

- **Titel** orientiert sich am Dateinamen ohne Dateiendung und Setposition. Die vorhandenen Schreibweisen und Tippfehler sind für die Zuordnung absichtlich beibehalten. Bei Umbenennungen den Eintrag prüfen. Kopien mit gleicher Bezeichnung brauchen nur eine Zeile.
- **Interpret** beschreibt die angenommene Version. Bei einem eindeutigen Dateititel genügt auch ein leeres Feld. Bei mehreren gleichnamigen Titeln das passende Feld im Chordsheet ergänzen, etwa **Artist: Beispielband**. Ohne eindeutige Zuordnung bleibt der Vorschlag aus.
- **BPM** ist eine ganze Zahl von 30 bis 300 oder leer. Die Liste enthält Vorschläge aus öffentlich zugänglichen Tempoangaben, Noten, MIDI- und Playbackbeschreibungen. Die Quellen sind pro Zeile verlinkt. Werte sind auf ganze Schläge gerundet und beziehen sich auf die jeweilige Referenz. Auch bei eindeutigem Titel kann eure Fassung abweichen. Bei halber oder doppelter Zählzeit und Tempowechseln die für euch passende Pulsfolge prüfen. Die Tabelle ändert weder Taktart noch Abschnitte.
- **Hinweis** und **Quelle** sind nur für euch in der CSV. Die App speichert Titel, Interpret und BPM. Ersetzt bei selbst gemessenen Werten die externe Quelle z. B. durch das Probendatum.
- Nach Änderungen dieselbe vollständige Datei in iCloud ersetzen und auf jedem iPad erneut abgleichen. Die neue Tabelle ersetzt die alte Tabelle. Fehlende Zeilen können unbestätigte Vorschläge entfernen. Ist keine Datei im Abgleich enthalten, bleibt die lokale Tabelle bestehen. Bereits manuell bestätigte Tempi haben Vorrang. Eine geänderte Bandvorgabe kann im Song als Vorschlag übernommen werden. Bei fehlenden BPM in der gesamten Liste, unzulässigen Werten oder doppelten Titel-Interpret-Paaren bricht der Import ab.

## Prüfung

Build **aa97434e74d8c915**. Die private Startliste umfasst 164 Einträge, 152 Richtwerte und 12 offene Zeilen. Die 11 Mixe und das Cover von „Whistle“ benötigen eine eigene Messung. 216 Dateien in 22 Sets ergeben 200 Dateien mit Vorschlag. Die App benötigt zur Laufzeit keine KI und keinen API-Schlüssel.

Die zusätzlichen Browserprüfungen erwarten für den privaten Test die Umgebungsvariable **STAGE_CSV** mit dem absoluten Pfad zur Beispieldatei. Ohne diese Variable läuft die bisherige Testsuite. Der Test arbeitet mit einer lokalen Kopie des Ordners und einem im Speicher erzeugten ZIP. Auf echten iPads noch die Auswahl in der Dateien-App, den CSV-Export aus Numbers und euren Kurzbefehl einschließlich CSV prüfen. Die Audio-Einschränkungen des Windows-WebKit-Tests stehen in [BPM.md](BPM.md).
