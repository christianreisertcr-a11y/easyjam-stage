# EasyJam Sync auf dem iPad

**Pro Bandmitglied einmal einrichten.** Ein Mac, ein Server und ein weiteres Benutzerkonto sind dafür nicht vorgesehen. Die Anleitung steht auch in der App unter **iCloud-Abgleich → Einmalig auf dem iPad einrichten**.

## Vorbereitung

1. EasyJam Stage 0.3.9 öffnen und ein persönliches Backup exportieren.
2. In „Dateien“ kontrollieren, dass der geteilte iCloud-Hauptordner mit den aktuellen Sets vollständig verfügbar ist. Wenn möglich den Ordner lokal geladen halten. Nicht den übergeordneten iCloud-Ordner oder ein Verzeichnis mit privaten Dokumenten verwenden.
3. In der Apple-App **Kurzbefehle** auf **+** tippen und den neuen Kurzbefehl exakt **EasyJam Sync** nennen.

## Vier Aktionen in dieser Reihenfolge

| Aktion | Einstellung |
|---|---|
| 1. Ordner | Den gemeinsamen Hauptordner fest auswählen. Keine Auswahl bei jeder Ausführung. |
| 2. Archiv erstellen | Den **Ordner** der ersten Aktion als Eingabe, Format **ZIP**, kein Passwort. Die Unterordner müssen erhalten bleiben. |
| 3. Base64 codieren | Das **Archiv** aus Schritt 2 codieren. Wenn verfügbar, Zeilenumbrüche ausschalten. |
| 4. In Zwischenablage kopieren | Das Ergebnis aus Schritt 3 als Text übernehmen. **Nur lokal** aktivieren. Wenn verfügbar, eine kurze Ablaufzeit einstellen. |

Die Namen können je nach iPadOS-Version etwas abweichen. Bei der Suche helfen „Ordner“, „Archiv“, „Base64“ und „Zwischenablage“. Die Aktion „Ordner auswählen“ mit einer wiederkehrenden Auswahl wäre für diesen Zweck ungeeignet.

Es wird kein öffentlich geteilter Shortcut-Link benötigt. Wer die Einrichtung für die Band vereinfachen möchte, kann den fertig geprüften Kurzbefehl auf dem iPad duplizieren, in der Kopie die persönliche Ordnerauswahl entfernen und eine [Kopie über Apple Kurzbefehle teilen](https://support.apple.com/de-de/guide/shortcuts/apdf01f8c054/ios). Jedes Mitglied muss seine eigene Quelle setzen.

## Vor der Probe

1. In der gewohnten EasyJam-Installation **iCloud-Abgleich → EasyJam Sync starten** antippen. Falls das iPad die Verknüpfung nicht öffnet, den gleichnamigen Kurzbefehl direkt in Kurzbefehle starten.
2. Warten, bis der Kurzbefehl fertig ist. Zur selben EasyJam-Ansicht wechseln und **Paket einfügen und prüfen** wählen. Das Einfügen bei Bedarf erlauben.
3. Bei der Ersteinrichtung Ordner auswählen. Sonst neue Sets bei Bedarf anhaken und die Änderungen prüfen. Die bestehende Reihenfolge bleibt standardmäßig erhalten. Fehlende Songs werden nicht entfernt.
4. Übernehmen. Prüfen, ob ein bekannter geänderter Song und die eigenen Notizen stimmen. Vor dem Auftritt einmal offline öffnen. Das Paket nach dem Import durch Kopieren eines harmlosen kurzen Texts aus der Zwischenablage entfernen.

## Was wird übertragen?

Der Kurzbefehl kopiert den **gesamten gewählten Ordner** als Base64-kodiertes ZIP. Base64 ist keine Verschlüsselung. Die Zwischenablage wird ersetzt. EasyJam verarbeitet die Songdateien auf dem Gerät. Keine Songs werden an GitHub geschickt. Es gibt keinen Rückkanal in den geteilten Ordner. Eigene Notizen, Tabs, Stiftspuren und Favoriten bleiben im persönlichen Datenbestand.

Die Uhrzeit bezeichnet den letzten bestätigten Abgleich auf diesem Gerät. Sie bestätigt nicht, dass iCloud jede Änderung schon auf dieses iPad geladen hat. Vor jedem Abgleich ein frisches Paket erstellen.

## Wenn etwas hakt

- **Kein Zugriff auf die Zwischenablage** → In EasyJam „Manuell einsetzen“, dann im Feld gedrückt halten und „Einsetzen“ wählen.
- **Das Archiv lässt sich nicht erzeugen oder der Ordner ist nicht verfügbar** → In „Dateien“ den Hauptordner gedrückt halten, „Komprimieren“ und die erzeugte Datei über „ZIP auswählen“ öffnen. Alternativ direkt „Ordner auswählen“ verwenden.
- **Unterordner fehlen** → Als Eingabe des Archivs den Ordner selbst verwenden. Keine flache Liste von Songs. Für ein Archiv ohne umschließenden Ordner kann beim ersten Mal der Name des Hauptordners abgefragt werden.
- **Ordnername stimmt nicht überein** → Kontrollieren, ob auf dem iPad wirklich der ursprünglich importierte gemeinsame Hauptordner ausgewählt wurde.
- **Sehr große Bibliothek** → Bis 32 MiB ZIP, 64 MiB entpackte Songdaten und 4.096 Archiveinträge. Darüber den direkten Ordnerabgleich verwenden.
- **Nicht auf dem Gerät getestet** → Die App wurde mit ZIPs und simulierter Zwischenablage in Chrome und WebKit geprüft. Ob Apple den Ordner bei eurer Freigabe auf jedem iPad dauerhaft wiederverwenden kann, muss beim ersten und zweiten Lauf auf den Geräten geprüft werden.
