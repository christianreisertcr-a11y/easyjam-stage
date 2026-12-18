# EasyJam Stage 0.4.0

## Schnellstart

Unter Windows mit installiertem Node.js **EasyJam starten.cmd** doppelklicken und das Fenster offen lassen. Alternativ im Projektordner `node start.cjs` ausführen und [EasyJam lokal öffnen](http://127.0.0.1:8040/). Die lokale Adresse hat einen eigenen Datenbestand. Für den Offline-Test „Offline bereit“ abwarten, dann Server beenden und neu laden. Auf dem iPad ist eine HTTPS-Adresse notwendig.

[Änderungen, Messwerte, Tests und Checkliste](Praxistest.md) · [BPM-Liste](BPM-Liste.md) · [Metronom](BPM.md) · [GitHub Desktop](GitHub.md)

## Songs aus iCloud laden

Der gemeinsame Ordner bleibt eure Quelle. **Hauptordner laden** dient sowohl zum Einrichten als auch zum Aktualisieren. Der Ordner **Protokolle für WebApp** darf direkt neben den Setordnern liegen. EasyJam liest dort **EasyJam-BPM.csv**. Andere Dateien dieses Unterordners werden beim Songimport ignoriert. Pro Ordnerbaum bitte nur eine BPM-Liste verwenden.

| Situation | Vorgehen |
| --- | --- |
| Safari ab 18.4 mit funktionierendem Ordnerdialog | In EasyJam **Hauptordner laden → Ordner auswählen**. Den gemeinsamen Ordner mit allen Sets wählen. |
| Der Dialog zeigt nur Dateien | In Split View den Hauptordner aus Dateien auf die gestrichelte Fläche in EasyJam ziehen. Das funktioniert nur, wenn das System einen lesbaren Verzeichnisbaum übergibt. |
| Altgerät ohne Ordnerzugriff | **Hauptordner laden → Banddatei laden**. In „Protokolle für WebApp“ die gemeinsame Banddatei auswählen. |
| Ein Song oder mehrere Dateien aus einem Set geändert | Set öffnen, **Songs hinzufügen / aktualisieren** antippen, nur diese Dateien auswählen. Kein neuer Gesamtexport erforderlich. |
| Noch kein Set und keine Banddatei | Unter **Hauptordner laden → Ein Set aus Dateien laden** alle Songdateien eines Sets markieren und den genauen Setnamen eintragen. Für weitere Sets wiederholen. |
| Nur die BPM-Liste geändert | **BPM-Verwaltung → BPM-Liste laden**. |
| Bereits vorhandenes ZIP | Nur als Notfalloption unter **Einstellungen**. Das Gerät muss ZIP-Kompression unterstützen. |

Für den ersten Import mit Ordnerzugriff die Ordner lokal in Dateien laden. Bei späteren Durchläufen denselben Hauptordner auswählen. Zusätzliche Sets können in der Prüfung angehakt werden. Neue Dateinummern erkennt EasyJam am Titel. Das optionale Sortierfeld übernimmt die Dateireihenfolge für die angezeigten Sets. Es bleibt zunächst aus, damit selbst sortierte Sets erhalten bleiben. Fehlende Songs werden nicht gelöscht. Beim Umbenennen des eigentlichen Titels kann eine neue Kopie entstehen. Persönliche Ergänzungen verbleiben dann am alten Eintrag.

### Ein gemeinsamer Stand für ältere iPads

Ein Bandmitglied mit Ordnerzugriff lädt die aktuellen Sets vollständig, prüft die Änderungen und wählt **Einstellungen → Banddatei sichern**. Die heruntergeladene Datei **EasyJam-Band.json** in iCloud unter **Protokolle für WebApp** ablegen. Bei großen Änderungen diese Datei erneut sichern und dort ersetzen. Beim Einlesen wird sie wie ein Songordner abgeglichen. Der Import funktioniert auch ohne Internet, wenn die Datei bereits lokal verfügbar ist.

Die Datei enthält die aktuell in EasyJam vorhandenen Songdateien der Sets aus dem gewählten Hauptordner sowie die importierte BPM-Tabelle. Dazu gehören auch Texte, die direkt in den Chordsheets stehen, lokale Ergänzungen als Songdateien und eventuell noch vorhandene ältere Songs. Vor dem Teilen den Bestand prüfen. Persönliche Notizen, Handschrift, Tab-Blöcke, manuelle BPM, Lautstärke und sonstige App-Einstellungen werden nicht exportiert. Die Dateinummern bestimmen die angebotene Reihenfolge. Individuell verschobene Songs und nur lokal angelegte Sets sind kein Bestandteil der gemeinsamen Sortierung. Nur eine aktuelle Banddatei verwenden. Das JSON ist kein Live-Zugriff auf iCloud. Das persönliche Backup separat und privat sichern.

**Technische Grenze.** [WebKit dokumentiert die Unterstützung von webkitdirectory ab Safari 18.4 auf iOS](https://webkit.org/blog/16574/). Die [Fehlermeldung zu früheren Versionen](https://bugs.webkit.org/show_bug.cgi?id=271705) beschreibt den Einzeldateidialog. EasyJam kann auf iPadOS 15.8 und 17.7 über diesen Dialog keinen vollständigen Ordner anfordern. Die installierte Web-App erhält keine zusätzlichen Dateirechte. Die Geräteerkennung ist ein Hinweis. Entscheidend sind die tatsächlich gelieferten Pfade. Auch ein geteiltes iCloud-Verzeichnis muss vom System lesbar übergeben werden. Ein einzelner Dateizugriff erteilt keine Erlaubnis für Geschwisterdateien. Es gibt keine Hintergrundsynchronisation und kein automatisches Zurückschreiben nach iCloud.

## Entwicklung

Die statische Website liegt unter **docs**. Nach jeder Änderung an ausgelieferten Dateien `node build.cjs` ausführen und alle Dateien inklusive **sw.js** gemeinsam übernehmen. Keine Zeilenendenkonvertierung in docs. PDF.js liegt lokal mit Lizenz bei. Der bisherige IndexedDB-Name und die Cache-Namensfamilie bleiben bestehen. Die App setzt keine Konten, externen Dienste oder Kurzbefehle voraus.

